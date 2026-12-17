import { randomUUID } from 'node:crypto';
import { queryDatabase } from '../database.js';
import { createPersistentNotificationDelivery } from '../home-assistant-delivery.js';

export function createWorkDispatcherRepository({ query = queryDatabase } = {}) {
  return {
    async configure(since) {
      await query`INSERT INTO dispatcher_settings(channel,since) VALUES('home_assistant',${since}::timestamptz) ON CONFLICT DO NOTHING`;
      const [row] = await query`SELECT since=${since}::timestamptz AS matches FROM dispatcher_settings WHERE channel='home_assistant'`;
      if (row?.matches !== true) throw new Error('Work dispatcher start time does not match the recorded setting.');
    },
    async discover(since) {
      return query`INSERT INTO dispatcher_deliveries(outbox_id,channel)
        SELECT n.id,'home_assistant' FROM notification_outbox n
        WHERE n.kind='new_work' AND n.created_at >= ${since}::timestamptz
          AND NOT EXISTS (SELECT 1 FROM dispatcher_deliveries d WHERE d.outbox_id=n.id AND d.channel='home_assistant')
        ORDER BY n.created_at,n.id LIMIT 50 ON CONFLICT DO NOTHING RETURNING outbox_id`;
    },
    async claim(token) {
      return query`WITH selected AS (
        SELECT outbox_id,channel FROM dispatcher_deliveries
        WHERE channel='home_assistant' AND
          (state='pending' AND available_at<=now() OR state='leased' AND lease_until<now())
        ORDER BY available_at,outbox_id FOR UPDATE SKIP LOCKED LIMIT 10
      )
      UPDATE dispatcher_deliveries d SET state='leased',lease_token=${token},
        lease_until=now()+interval '3 minutes',attempts=d.attempts+1
      FROM selected s WHERE d.outbox_id=s.outbox_id AND d.channel=s.channel
      RETURNING d.outbox_id,d.attempts`;
    },
    async finish(id, token, delivered, retrySeconds) {
      const rows = await query`UPDATE dispatcher_deliveries SET
        state=CASE WHEN ${delivered}::boolean THEN 'delivered' ELSE 'pending' END,
        delivered_at=CASE WHEN ${delivered}::boolean THEN now() ELSE NULL END,
        available_at=CASE WHEN ${delivered}::boolean THEN available_at ELSE now()+${retrySeconds}::integer*interval '1 second' END,
        lease_token=NULL,lease_until=NULL
        WHERE outbox_id=${id}::bigint AND channel='home_assistant' AND state='leased' AND lease_token=${token}
        RETURNING outbox_id`;
      return rows.length === 1;
    }
  };
}

export function createWorkDispatchTask({ env = process.env, repository = createWorkDispatcherRepository(), fetchImpl = fetch, now = () => Date.now() } = {}) {
  return async () => {
    if (env.WORK_DISPATCH_HOME_ASSISTANT_ENABLED !== '1') return { status: 'disabled' };
    const since = env.WORK_DISPATCH_SINCE;
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(since ?? '') ||
        !Number.isFinite(Date.parse(since)) || Date.parse(since) > now()) throw new Error('Work dispatcher start time is invalid.');
    const delivery = createPersistentNotificationDelivery({
      origin: env.WORK_DISPATCH_HOME_ASSISTANT_ORIGIN, token: env.WORK_DISPATCH_HOME_ASSISTANT_TOKEN, fetchImpl
    });
    if (!delivery.configured) throw new Error('Work dispatcher delivery is not configured.');
    await repository.configure(since);
    await repository.discover(since);
    const token = randomUUID();
    const events = await repository.claim(token);
    let delivered = 0, retrying = 0;
    for (const event of events) {
      const id = String(event.outbox_id);
      if (!/^[1-9]\d*$/.test(id)) throw new Error('Work dispatcher event is invalid.');
      let success = false;
      try {
        await delivery.send({ notification_id: `jdhpro_work_${id}`, title: 'JDH Productions: new fabrication inquiry',
          message: 'A new inquiry or project is ready for review in the [private work inbox](https://work.3dprint4.me/).' });
        success = true;
      } catch { /* Store only delivery state, never provider errors. */ }
      const retrySeconds = Math.min(3600, 15 * 2 ** Math.min(Number(event.attempts) - 1, 8));
      const saved = await repository.finish(id, token, success, retrySeconds);
      if (!saved) throw new Error('Work dispatcher delivery lease expired.');
      if (success) delivered++; else retrying++;
    }
    if (retrying) throw new Error('Work dispatcher delivery is retrying.');
    return { status: 'processed', claimed: events.length, delivered };
  };
}
