import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import EmbeddedPostgres from 'embedded-postgres';
import request from 'supertest';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { CaseSchema, type Case } from '../server/domain';
import type { Express } from 'express';
import type { Pool } from 'pg';
import {
  CaseDetailSchema,
  LoginResponseSchema,
  AdvisorySchema,
  type Role,
} from '../server/contracts';
const auth = (token: string) => ({ Authorization: 'Bearer ' + token });
const complete = { death: true, relationship: true, record: true, fieldReport: true, notice: true };
const intakeOnly = { ...complete, fieldReport: false, notice: false };
async function freePort(): Promise<number> {
  const s = createServer();
  return await new Promise((resolve, reject) => {
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const a = s.address();
      if (!a || typeof a === 'string') {
        s.close();
        return reject(Error('Port allocation failed'));
      }
      s.close((e) => (e ? reject(e) : resolve(a.port)));
    });
  });
}
describe.skipIf(process.env.RUN_DB_TESTS !== '1')('HTTP workflow regressions', () => {
  let app: Express, pool: Pool, pg: EmbeddedPostgres, dir: string;
  const roles: Record<Role, string> = { intake: '', field: '', review: '' };
  let closeGraph: () => Promise<void>;
  beforeAll(async () => {
    process.env.LLM_PROVIDER = 'mock';
    dir = mkdtempSync(join(tmpdir(), 'varasat-regression-'));
    const port = await freePort();
    pg = new EmbeddedPostgres({
      databaseDir: join(dir, 'db'),
      user: 'demo',
      password: 'demo',
      port,
      persistent: false,
      postgresFlags: ['-c', 'unix_socket_directories=', '-c', 'listen_addresses=127.0.0.1'],
      autoRehydrateSymlinks: true,
      onLog: () => {},
      onError: console.error,
    });
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('varasat');
    process.env.DATABASE_URL = 'postgres://demo:demo@127.0.0.1:' + port + '/varasat';
    const m = await import('../server/index');
    app = m.app;
    pool = m.pool;
    await pool.query(readFileSync('db/init.sql', 'utf8'));
    const graph = await import('../server/graph');
    closeGraph = graph.closeGraph;
    await graph.setupGraph(process.env.DATABASE_URL);
    for (const role of ['intake', 'field', 'review'] as const) {
      const r = await request(app).post('/api/login').send({ role, password: 'demo-only' });
      expect(r.status).toBe(200);
      roles[role] = LoginResponseSchema.parse(r.body).token;
    }
  }, 60000);
  afterAll(async () => {
    try {
      await closeGraph?.();
      await pool?.end();
      await new Promise((r) => setTimeout(r, 800));
      await pg?.stop();
    } finally {
      if (dir) rmSync(dir, { recursive: true, force: true });
    }
  }, 30000);
  const get = async (id: string, role: Role = 'intake') => {
    const r = await request(app)
      .get('/api/cases/' + id)
      .set(auth(roles[role]));
    expect(r.status).toBe(200);
    return CaseDetailSchema.parse(r.body);
  };
  const decision = (id: string, role: Role, action: string, version = 0) =>
    request(app)
      .post('/api/cases/' + id + '/decision')
      .set(auth(roles[role]))
      .send({ action, version, reason: 'Synthetic test reason' });
  const patch = (
    id: string,
    role: Role,
    version: number,
    evidence = complete,
    notes = 'Synthetic checked',
  ) =>
    request(app)
      .patch('/api/cases/' + id)
      .set(auth(roles[role]))
      .send({ version, evidence, notes });
  const seed = async (id: string, stage: Case['stage'], evidence = complete) => {
    await pool.query(
      'INSERT INTO cases(id,name,village,gata,khata,stage,evidence,notes,objection) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [
        id,
        'Synthetic applicant',
        'Synthetic village',
        '1',
        '2',
        stage,
        JSON.stringify(evidence),
        'Original test note',
        evidence.notice ? 'none' : 'unchecked',
      ],
    );
  };
  it('denies malformed login, wrong password and fabricated bearer tokens', async () => {
    expect(
      (await request(app).post('/api/login').send({ role: 'admin', password: 'demo-only' })).status,
    ).toBe(400);
    expect(
      (await request(app).post('/api/login').send({ role: 'review', password: 'wrong' })).status,
    ).toBe(401);
    expect((await request(app).get('/api/cases').set(auth('fabricated'))).status).toBe(401);
  });
  it('rejects malformed evidence and invalid action before changing state or audit', async () => {
    await seed('RG-BAD', 'intake', intakeOnly);
    expect(
      (
        await request(app)
          .patch('/api/cases/RG-BAD')
          .set(auth(roles.intake))
          .send({ version: 0, evidence: { death: true }, notes: 'ok' })
      ).status,
    ).toBe(400);
    expect((await patch('RG-BAD', 'intake', 0, intakeOnly, 'x'.repeat(1001))).status).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/cases/RG-BAD/decision')
          .set(auth(roles.intake))
          .send({ version: 0, action: 'approve', reason: '    ' })
      ).status,
    ).toBe(400);
    const d = await get('RG-BAD');
    expect(d.case.version).toBe(0);
    expect(d.events).toHaveLength(0);
  });
  it('rejects stale and wrong-role evidence writes, leaves originals unchanged', async () => {
    await seed('RG-WRITE', 'intake', intakeOnly);
    expect((await patch('RG-WRITE', 'field', 0, intakeOnly)).status).toBe(409);
    expect((await patch('RG-WRITE', 'intake', 9, intakeOnly)).status).toBe(409);
    const d = await get('RG-WRITE');
    expect(d.case.notes).toBe('Original test note');
    expect(d.events).toHaveLength(0);
  });
  it('cannot advance with missing required intake evidence', async () => {
    await seed('RG-MISSING', 'intake', { ...intakeOnly, death: false });
    expect((await decision('RG-MISSING', 'intake', 'advance')).status).toBe(409);
    const d = await get('RG-MISSING');
    expect(d.case.stage).toBe('intake');
    expect(d.case.version).toBe(0);
    expect(d.events).toHaveLength(0);
  });
  it('review may reject and terminal case rejects evidence, assistance and later decisions', async () => {
    await seed('RG-REJECT', 'review');
    expect((await decision('RG-REJECT', 'field', 'reject')).status).toBe(409);
    expect((await decision('RG-REJECT', 'review', 'reject')).status).toBe(200);
    expect((await patch('RG-REJECT', 'review', 1)).status).toBe(409);
    expect(
      (
        await request(app)
          .post('/api/cases/RG-REJECT/assist')
          .set(auth(roles.review))
          .send({ version: 1, lang: 'en' })
      ).status,
    ).toBe(409);
    expect((await decision('RG-REJECT', 'review', 'return', 1)).status).toBe(409);
    const d = await get('RG-REJECT', 'review');
    expect(d.case.stage).toBe('rejected');
    expect(d.case.version).toBe(1);
    expect(d.events).toHaveLength(1);
    expect(d.events[0]).toMatchObject({
      kind: 'decision',
      actor: 'demo-review',
      detail: { from: 'review', to: 'rejected', reason: 'Synthetic test reason' },
    });
  });
  it('return reopens the previous officer stage and only that role may edit afterward', async () => {
    await seed('RG-RETURN', 'field', intakeOnly);
    const r = await decision('RG-RETURN', 'field', 'return');
    expect(r.status).toBe(200);
    expect(CaseSchema.parse(r.body).stage).toBe('intake');
    expect((await patch('RG-RETURN', 'field', 1, intakeOnly)).status).toBe(409);
    expect((await patch('RG-RETURN', 'intake', 1, intakeOnly)).status).toBe(200);
    const d = await get('RG-RETURN');
    expect(d.case.version).toBe(2);
    expect(d.events.map((e) => e.kind)).toEqual(['evidence', 'decision']);
    expect(d.events[0].actor).toBe('demo-intake');
    expect(d.events[1].actor).toBe('demo-field');
  });
  it('language-specific AI checkpoints do not share the acknowledgment', async () => {
    await seed('RG-LANG', 'intake', intakeOnly);
    const u = '/api/cases/RG-LANG/assist';
    const hi = await request(app).post(u).set(auth(roles.intake)).send({ lang: 'hi', version: 0 });
    const en = await request(app).post(u).set(auth(roles.intake)).send({ lang: 'en', version: 0 });
    expect(hi.status).toBe(200);
    expect(en.status).toBe(200);
    expect(AdvisorySchema.parse(hi.body).suggestion.summary).toMatch(/[\u0900-\u097F]/);
    expect(AdvisorySchema.parse(en.body).suggestion.summary).toContain('Rule-based');
    expect(
      (
        await request(app)
          .post(u + '/review')
          .set(auth(roles.intake))
          .send({ lang: 'hi', version: 0, choice: 'dismiss' })
      ).status,
    ).toBe(200);
    expect(
      AdvisorySchema.parse(
        (await request(app).post(u).set(auth(roles.intake)).send({ lang: 'en', version: 0 })).body,
      ).review,
    ).toBeNull();
  });
  it('creates a valid intake case exactly once and prevents non-intake creation', async () => {
    const payload = {
      id: 'VR-9876',
      name: 'Synthetic applicant',
      village: 'Synthetic village',
      gata: '123',
      khata: '0012',
    };
    expect(
      (await request(app).post('/api/cases').set(auth(roles.review)).send(payload)).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .post('/api/cases')
          .set(auth(roles.intake))
          .send({ ...payload, id: 'INVALID' })
      ).status,
    ).toBe(400);
    const first = await request(app).post('/api/cases').set(auth(roles.intake)).send(payload);
    expect(first.status).toBe(201);
    const created = CaseSchema.parse(first.body);
    expect(created.stage).toBe('intake');
    expect(created.objection).toBe('unchecked');
    expect(created.evidence).toEqual({
      death: false,
      relationship: false,
      record: false,
      fieldReport: false,
      notice: false,
    });
    expect(
      (await request(app).post('/api/cases').set(auth(roles.intake)).send(payload)).status,
    ).toBe(409);
    const d = await get(payload.id);
    expect(d.events.filter((e) => e.kind === 'created')).toHaveLength(1);
  });
  it('unresolved or unchecked objections prevent approval, reviewed none permits officer decision', async () => {
    const id = 'RG-OBJECT';
    await seed(id, 'review');
    const setObjection = (objection: string, version: number) =>
      request(app)
        .patch('/api/cases/' + id)
        .set(auth(roles.review))
        .send({ version, evidence: complete, notes: 'Synthetic notice checked', objection });
    expect((await setObjection('unresolved', 0)).status).toBe(200);
    expect((await decision(id, 'review', 'approve', 1)).status).toBe(409);
    expect((await setObjection('unchecked', 1)).status).toBe(200);
    expect((await decision(id, 'review', 'approve', 2)).status).toBe(409);
    expect((await setObjection('none', 2)).status).toBe(200);
    expect((await decision(id, 'review', 'approve', 3)).status).toBe(200);
  });
  it('return from review clears downstream field evidence and objection, requiring new verification', async () => {
    const id = 'RG-RETURN-2';
    await seed(id, 'review');
    expect((await decision(id, 'review', 'return')).status).toBe(200);
    const d = await get(id, 'field');
    expect(d.case.stage).toBe('field');
    expect(d.case.evidence.fieldReport).toBe(false);
    expect(d.case.evidence.notice).toBe(false);
    expect(d.case.objection).toBe('unchecked');
    expect((await decision(id, 'field', 'advance', 1)).status).toBe(409);
  });
  it('stale AI review after evidence save cannot modify the current revision', async () => {
    const id = 'RG-OLD';
    await seed(id, 'intake', intakeOnly);
    const u = '/api/cases/' + id + '/assist';
    expect(
      (await request(app).post(u).set(auth(roles.intake)).send({ lang: 'en', version: 0 })).status,
    ).toBe(200);
    expect((await patch(id, 'intake', 0, intakeOnly, 'Synthetic updated note')).status).toBe(200);
    expect(
      (
        await request(app)
          .post(u + '/review')
          .set(auth(roles.intake))
          .send({ lang: 'en', version: 0, choice: 'acknowledge' })
      ).status,
    ).toBe(409);
    const d = await get(id);
    expect(d.case.version).toBe(1);
    expect(d.events.filter((e) => e.kind === 'assistant_review')).toHaveLength(0);
  });
  it('same advisory and review retried concurrently produce one audit event each, conflicting review is rejected', async () => {
    await seed('RG-RETRY', 'intake', intakeOnly);
    const u = '/api/cases/RG-RETRY/assist';
    const run = () => request(app).post(u).set(auth(roles.intake)).send({ lang: 'en', version: 0 });
    const ack = (choice: string) =>
      request(app)
        .post(u + '/review')
        .set(auth(roles.intake))
        .send({ lang: 'en', version: 0, choice });
    expect((await Promise.all([run(), run()])).map((r) => r.status)).toEqual([200, 200]);
    expect(
      (await Promise.all([ack('acknowledge'), ack('acknowledge')])).map((r) => r.status),
    ).toEqual([200, 200]);
    expect((await ack('dismiss')).status).toBe(409);
    const d = await get('RG-RETRY');
    expect(d.case.stage).toBe('intake');
    expect(d.case.version).toBe(0);
    expect(d.events.filter((e) => e.kind === 'assist')).toHaveLength(1);
    expect(d.events.filter((e) => e.kind === 'assistant_review')).toHaveLength(1);
  });
});
