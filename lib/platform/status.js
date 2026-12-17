import { queryDatabase } from '../database.js';
import { readJobHealth } from './job-health.js';

export async function collectPlatformStatus({query=queryDatabase,env=process.env,health=readJobHealth}={}) {
  let database=false;
  try{await query`SELECT id FROM operators LIMIT 1`;database=true;}catch{/* No database diagnostics in evidence. */}
  let queueHealthy=false;
  if(database)try {
    const [queue]=await query`SELECT NOT (
      EXISTS(SELECT 1 FROM notification_outbox WHERE state='failed' OR state='pending' AND next_attempt_at<now()-interval '5 minutes' OR state='processing' AND lease_expires_at<now()-interval '5 minutes')
      OR EXISTS(SELECT 1 FROM print_analysis_jobs j LEFT JOIN print_assets a ON a.id=j.asset_id WHERE
        j.state='failed' AND NOT (j.last_error_category='unsupported' AND a.state='ready') IS TRUE
        OR j.state='pending' AND j.next_attempt_at<now()-interval '15 minutes'
        OR j.state='processing' AND j.lease_expires_at<now()-interval '15 minutes')
    ) AS healthy`;
    queueHealthy=queue?.healthy===true;
  }catch{/* Unknown queue progress remains unhealthy. */}
  let inquiryNotifications;
  if(env.INQUIRY_NOTIFICATION_MONITOR_ENABLED==='1') {
    inquiryNotifications=false;
    if(database && env.RESEND_API_KEY && env.REQUEST_TO_EMAIL && env.REQUEST_FROM_EMAIL)try {
      const [inquiries]=await query`SELECT NOT EXISTS(
        SELECT 1 FROM quick_inquiries WHERE status='submitted' AND (
          notification_status='failed'
          OR notification_status='pending' AND (submitted_at IS NULL OR submitted_at < now()-interval '5 minutes')
          OR notification_status='sending' AND (COALESCE(notification_last_at,submitted_at) IS NULL OR COALESCE(notification_last_at,submitted_at) < now()-interval '5 minutes')
        )
      ) AS healthy`;
      inquiryNotifications=inquiries?.healthy===true;
    }catch{/* An unavailable inquiry queue cannot establish notification health. */}
  } else if(env.INQUIRY_NOTIFICATION_MONITOR_ENABLED==='off') {
    inquiryNotifications=null;
  }
  let workDispatch;
  if(env.WORK_DISPATCH_MONITOR_ENABLED==='1') {
    workDispatch=false;
    if(database)try {
      const state=await health('workDispatch',{directory:'/run/platform-health/jobs',maxAge:120000});
      const [queue]=await query`SELECT EXISTS(SELECT 1 FROM dispatcher_settings WHERE channel='home_assistant') AND NOT (
        EXISTS(SELECT 1 FROM dispatcher_deliveries WHERE channel='home_assistant' AND
          (state='pending' AND created_at<now()-interval '5 minutes' OR state='leased' AND lease_until<now()))
        OR EXISTS(SELECT 1 FROM notification_outbox n JOIN dispatcher_settings s ON s.channel='home_assistant'
          WHERE n.kind='new_work' AND n.created_at>=s.since AND n.created_at<now()-interval '5 minutes'
          AND NOT EXISTS(SELECT 1 FROM dispatcher_deliveries d WHERE d.outbox_id=n.id AND d.channel='home_assistant'))
      ) AS healthy`;
      workDispatch=state.ok===true && queue?.healthy===true;
    }catch{/* Missing worker or queue evidence is not healthy. */}
  } else if(env.WORK_DISPATCH_MONITOR_ENABLED==='off') {
    workDispatch=null;
  }
  const states=await Promise.all([['push',120000],['expiry',180000],['cleanup',7*3600000],['slicer',720000],['statements',180000]].map(([name,maxAge])=>health(name,{directory:'/run/platform-health/'+(name==='slicer'?'slicer':'jobs'),maxAge})));
  const files=Boolean(env.BLOB_READ_WRITE_TOKEN||env.SUPABASE_URL&&env.SUPABASE_SERVICE_ROLE_KEY);
  return {database,provider:env.DATABASE_DRIVER==='postgres'?'postgres':env.DATABASE_DRIVER==='neon'||!env.DATABASE_DRIVER?'neon':'unknown',
    // Configuration proves availability prerequisites, never provider health.
    // Keep capabilities unknown until an independent functional check exists.
    files:files?null:false,email:env.RESEND_API_KEY&&env.REQUEST_TO_EMAIL&&env.REQUEST_FROM_EMAIL?null:false,
    estimates:database&&files&&env.SLICER_PROVIDER&&states[3].ok?null:false,jobs:queueHealthy&&states.every(x=>x.ok),
    ...(inquiryNotifications===undefined?{}:{inquiryNotifications}),
    ...(workDispatch===undefined?{}:{workDispatch})};
}
