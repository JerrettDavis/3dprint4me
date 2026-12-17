import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { closeDatabase, getDatabase, queryDatabase as sql } from '../lib/database.js';
import { generateWeeklyStatements } from '../lib/partner-outreach/statements.js';
import { purgeExpiredPartnerExports } from '../lib/partner-outreach/export-retention.js';
import { createPlatformJobs } from '../lib/platform/jobs.js';
import { createNeonWorkStore } from '../lib/work-store.js';
import { createWebPushTransport, drainPushOutbox } from '../lib/push-delivery.js';
import { runMaintenance } from './print-estimate-maintenance.mjs';
import { observeJob } from '../lib/platform/job-health.js';
import { createSpoolmanScheduledTask } from '../lib/spoolman/runtime.js';
import { createBookkeepingScheduledTask } from '../lib/bookkeeping/runtime.js';
import { createInvoiceTrackingTasks } from '../lib/invoicing/tracking-runtime.js';
import { createNeonPrintRepository } from '../lib/print-estimation/adapters/neon-print-repository.js';
import { createWorkDispatchTask } from '../lib/platform/work-dispatcher.js';

async function main() {
  if(process.env.DATABASE_DRIVER!=='postgres'||process.env.PLATFORM_JOBS_ENABLED!=='1')throw new Error('Local jobs require an explicit native database writer handover.');
  const workerId=randomUUID(),store=createNeonWorkStore(),transport=createWebPushTransport();
  const syncSpools=createSpoolmanScheduledTask({repository:createNeonPrintRepository()});
  const bookkeep=createBookkeepingScheduledTask({query:sql});
  const billing=createInvoiceTrackingTasks();
  const workDispatch=createWorkDispatchTask();
  async function leased(name,operation) {
    const claim=await sql`INSERT INTO platform_job_leases(name,worker_id,expires_at) VALUES(${name},${workerId},now()+interval '30 minutes')
      ON CONFLICT(name) DO UPDATE SET worker_id=EXCLUDED.worker_id,expires_at=EXCLUDED.expires_at
      WHERE platform_job_leases.expires_at<now() RETURNING name`;
    if(!claim.length)return;
    try{await operation();}finally{await sql`DELETE FROM platform_job_leases WHERE name=${name} AND worker_id=${workerId}`;}
  }
  const jobs=createPlatformJobs({
    billing:()=>observeJob('billing',billing.reconcile),
    billingTax:()=>observeJob('billingTax',billing.advanceTax),
    billingDelivery:()=>observeJob('billingDelivery',billing.deliver),
    workDispatch:()=>process.env.WORK_DISPATCH_HOME_ASSISTANT_ENABLED!=='1'?workDispatch():observeJob('workDispatch',workDispatch,{verifyRecovery:async()=>{
      const [row]=await sql`SELECT NOT EXISTS(SELECT 1 FROM dispatcher_deliveries WHERE channel='home_assistant' AND state<>'delivered')
        AND NOT EXISTS(SELECT 1 FROM notification_outbox n WHERE n.kind='new_work'
          AND n.created_at>=${process.env.WORK_DISPATCH_SINCE}::timestamptz
          AND NOT EXISTS(SELECT 1 FROM dispatcher_deliveries d WHERE d.outbox_id=n.id AND d.channel='home_assistant')) AS healthy`;
      return row?.healthy===true;
    }}),
    spoolman:()=>observeJob('spoolman',syncSpools),
    statements:()=>observeJob('statements',()=>generateWeeklyStatements({database:getDatabase()}),{verifyRecovery:async result=>result.reconciled===true}),
    bookkeeping:()=>observeJob('bookkeeping',bookkeep),
    drain:()=>observeJob('push',()=>drainPushOutbox({store,transport,workerId,batchSize:20}),{verifyRecovery:async()=>{
      const [row]=await sql`SELECT NOT EXISTS(SELECT 1 FROM notification_outbox WHERE state IN ('failed','pending','processing')) AS healthy`;
      return row?.healthy===true;
    }}),
    cleanup:()=>leased('model-retention',()=>observeJob('cleanup',()=>runMaintenance([]))),
    expire:()=>leased('auth-expiry',()=>observeJob('expiry',async()=>{
      await sql`DELETE FROM platform_proxy_nonces WHERE expires_at<now()`;
      await sql`DELETE FROM operator_login_flows WHERE expires_at<now()`;
      await sql`DELETE FROM operator_sessions WHERE expires_at<now()`;
      const [partner]=await sql`SELECT to_regclass('public.partner_export_payloads') IS NOT NULL AS ready`;
      if(partner.ready)await purgeExpiredPartnerExports(getDatabase());
    })),
    onError:name=>console.error(`Scheduled ${name} operation unavailable.`)
  });
  const controller=new AbortController();
  for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>controller.abort());
  const pending=new Set();
  function tick(){const task=jobs.tick();pending.add(task);task.finally(()=>pending.delete(task));}
  const interval=setInterval(tick,1000);tick();
  try{await sleep(2**31-1,undefined,{signal:controller.signal}).catch(()=>{});}
  finally{clearInterval(interval);await Promise.allSettled([...pending]);await closeDatabase();}

}
main().catch(()=>{console.error('Scheduled worker startup failed.');process.exit(1);});
