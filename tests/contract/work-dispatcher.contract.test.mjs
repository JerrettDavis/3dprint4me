import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createWorkDispatcherRepository, createWorkDispatchTask } from '../../lib/platform/work-dispatcher.js';
import { createInquiryStore } from '../../lib/inquiry-store.js';
import { createNeonWorkRepository } from '../../lib/work-management/adapters/neon-work-repository.js';

async function fixture() {
  const db = new PGlite();
  await db.exec(`CREATE TABLE notification_outbox(id bigint PRIMARY KEY,kind text NOT NULL,state text NOT NULL,
    created_at timestamptz NOT NULL,payload jsonb NOT NULL);`);
  const migration = await readFile(new URL('../../neon/migrations/022_dispatcher.sql', import.meta.url), 'utf8');
  await db.exec(migration); await db.exec(migration);
  const query = async (parts, ...values) =>
    (await db.query(parts.reduce((sql, part, i) => sql + (i ? `$${i}` : '') + part, ''), values)).rows;
  return { db, repository: createWorkDispatcherRepository({ query }) };
}
const env = { WORK_DISPATCH_HOME_ASSISTANT_ENABLED: '1', WORK_DISPATCH_SINCE: '2026-01-01T00:00:00Z',
  WORK_DISPATCH_HOME_ASSISTANT_ORIGIN: 'https://ha.example.test', WORK_DISPATCH_HOME_ASSISTANT_TOKEN: 'PRIVATE_TOKEN' };

test('real accepted inquiry and both brand request records flow into the independent dispatcher', async () => {
  const db = new PGlite();
  try {
    for (const name of ['001_service_requests.sql','002_quick_inquiries.sql','003_work_queue.sql','009_inquiry_workflow.sql','021_machine4_brand.sql','022_dispatcher.sql']) {
      await db.exec(await readFile(new URL(`../../neon/migrations/${name}`, import.meta.url), 'utf8'));
    }
    const query = async (parts, ...values) =>
      (await db.query(parts.reduce((sql, part, i) => sql + (i ? `$${i}` : '') + part, ''), values)).rows;
    await db.exec(`INSERT INTO service_requests(id,service,brand,project_title,contact_name,contact_email)
      VALUES('3DP-test','design','3dprint4me','PRIVATE','PRIVATE','private@example.test'),
      ('M4-test','laser','machine4me','PRIVATE','PRIVATE','private@example.test');
      INSERT INTO quick_inquiries(id,key_hash,payload_hash,inquiry,files)
      VALUES('INQ-test','${'a'.repeat(64)}','${'b'.repeat(64)}','{"message":"PRIVATE"}','[]')`);
    const work = createNeonWorkRepository({ query });
    await work.completeRequestWithWork('3DP-test', { private: 'PRIVATE' }, []);
    await work.completeRequestWithWork('M4-test', { private: 'PRIVATE' }, []);
    const inquiry = createInquiryStore({ query });
    await inquiry.complete({ id: 'INQ-test', key_hash: 'a'.repeat(64) });
    const requests = [];
    const task = createWorkDispatchTask({ env: { ...env, WORK_DISPATCH_SINCE: '2020-01-01T00:00:00Z' },
      repository: createWorkDispatcherRepository({ query }),
      fetchImpl: async (_, options) => { requests.push(JSON.parse(options.body)); return new Response('[]'); } });
    assert.deepEqual(await task(), { status: 'processed', claimed: 3, delivered: 3 });
    assert.equal(new Set(requests.map(request => request.notification_id)).size, 3);
    assert.doesNotMatch(JSON.stringify(requests), /PRIVATE|private@example/);
    assert.equal((await db.query("SELECT count(*)::int AS count FROM notification_outbox WHERE state='pending'")).rows[0].count, 3);
  } finally { await db.close(); }
});

test('independent dispatch discovers new work, retries safely, and never modifies browser push state', async () => {
  const { db, repository } = await fixture();
  try {
    await db.exec(`INSERT INTO notification_outbox VALUES
      (1,'new_work','delivered','2025-12-31T23:59:59Z','{"private":"secret"}'),
      (2,'new_work','pending','2026-01-02T00:00:00Z','{"private":"secret"}'),
      (3,'test','pending','2026-01-02T00:00:00Z','{}')`);
    const calls = [];
    let failed = true;
    const task = createWorkDispatchTask({ env, repository, now: () => Date.parse('2026-02-01T00:00:00Z'),
      fetchImpl: async (url, options) => {
        calls.push({ url, options });
        if (failed) throw Error('PRIVATE_TOKEN');
        return new Response('[]');
      } });
    await assert.rejects(task(), error => !error.message.includes('PRIVATE_TOKEN'));
    let rows = (await db.query('SELECT * FROM dispatcher_deliveries')).rows;
    assert.equal(rows.length, 1); assert.equal(String(rows[0].outbox_id), '2');
    assert.equal(rows[0].state, 'pending'); assert.equal(rows[0].attempts, 1);
    await task(); assert.equal(calls.length, 1);
    await db.exec("UPDATE dispatcher_deliveries SET available_at=now()-interval '1 second'");
    failed = false;
    assert.deepEqual(await task(), { status: 'processed', claimed: 1, delivered: 1 });
    await task(); assert.equal(calls.length, 2);
    assert.equal(calls[0].url, 'https://ha.example.test/api/services/persistent_notification/create');
    assert.equal(calls[0].options.method, 'POST');
    assert.equal(calls[0].options.headers.Authorization, 'Bearer PRIVATE_TOKEN');
    assert.equal(calls[0].options.redirect, 'error');
    const body = JSON.parse(calls[0].options.body);
    assert.equal(body.notification_id, 'jdhpro_work_2');
    assert.deepEqual(body, JSON.parse(calls[1].options.body));
    assert.doesNotMatch(JSON.stringify(body), /secret|PRIVATE_TOKEN/);
    rows = (await db.query('SELECT state,attempts FROM dispatcher_deliveries')).rows;
    assert.equal(rows[0].state, 'delivered'); assert.equal(rows[0].attempts, 2);
    assert.equal((await db.query('SELECT state FROM notification_outbox WHERE id=2')).rows[0].state, 'pending');
  } finally { await db.close(); }
});

test('leases prevent concurrent claims and expire without accepting stale acknowledgements', async () => {
  const { db, repository } = await fixture();
  try {
    await db.exec("INSERT INTO notification_outbox VALUES(7,'new_work','delivered',now(),'{}')");
    await repository.configure('2020-01-01T00:00:00Z');
    await assert.rejects(repository.configure('2021-01-01T00:00:00Z'));
    await repository.discover('2020-01-01T00:00:00Z');
    assert.equal((await repository.claim('first')).length, 1);
    assert.equal((await repository.claim('second')).length, 0);
    await db.exec("UPDATE dispatcher_deliveries SET lease_until=now()-interval '1 second'");
    assert.equal((await repository.claim('second')).length, 1);
    assert.equal(await repository.finish('7', 'first', true, 0), false);
    assert.equal(await repository.finish('7', 'second', true, 0), true);
  } finally { await db.close(); }
});

test('migration grants the backend only the required private ledger and setting permissions', async () => {
  const db = new PGlite();
  try {
    await db.exec('CREATE ROLE platform_backend NOLOGIN; CREATE TABLE notification_outbox(id bigint PRIMARY KEY,kind text,created_at timestamptz);');
    await db.exec(await readFile(new URL('../../neon/migrations/022_dispatcher.sql', import.meta.url), 'utf8'));
    await db.exec("SET ROLE platform_backend; INSERT INTO dispatcher_settings VALUES('home_assistant','2020-01-01T00:00:00Z');");
    assert.equal((await db.query('SELECT count(*)::int AS count FROM dispatcher_settings')).rows[0].count, 1);
    await assert.rejects(db.exec("UPDATE dispatcher_settings SET since='2021-01-01T00:00:00Z'"));
    await assert.rejects(db.exec('DELETE FROM dispatcher_deliveries'));
  } finally { await db.close(); }
});

test('a lost acknowledgement reuses the same Home Assistant notification ID after lease recovery', async () => {
  const { db, repository } = await fixture();
  try {
    await db.exec("INSERT INTO notification_outbox VALUES(8,'new_work','delivered','2026-01-02T00:00:00Z','{}')");
    let failFinish = true;
    const calls = [];
    const task = createWorkDispatchTask({ env, now: () => Date.parse('2026-02-01T00:00:00Z'),
      repository: { ...repository, finish: (...args) => {
        if (failFinish) throw Error('database unavailable');
        return repository.finish(...args);
      } },
      fetchImpl: async (_, options) => { calls.push(JSON.parse(options.body)); return new Response('[]'); } });
    await assert.rejects(task());
    await db.exec("UPDATE dispatcher_deliveries SET lease_until=now()-interval '1 second'");
    failFinish = false; await task();
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0], calls[1]);
    assert.equal(calls[0].notification_id, 'jdhpro_work_8');
  } finally { await db.close(); }
});

test('disabled and invalid configurations do not read or claim work', async () => {
  const repository = { discover: () => assert.fail('unexpected discovery'), claim: () => assert.fail('unexpected claim') };
  assert.deepEqual(await createWorkDispatchTask({ env: {}, repository })(), { status: 'disabled' });
  for (const changes of [{ WORK_DISPATCH_SINCE: '' }, { WORK_DISPATCH_SINCE: '2999-01-01T00:00:00Z' },
    { WORK_DISPATCH_HOME_ASSISTANT_TOKEN: '' }, { WORK_DISPATCH_HOME_ASSISTANT_ORIGIN: 'http://example.test' }]) {
    await assert.rejects(createWorkDispatchTask({ env: { ...env, ...changes }, repository })());
  }
});
