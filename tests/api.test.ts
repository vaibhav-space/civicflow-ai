import { beforeAll, afterAll, it, expect, describe } from 'vitest';
import EmbeddedPostgres from 'embedded-postgres';
import type { Express } from 'express';
import type { Pool } from 'pg';
import {
  CaseDetailSchema,
  LoginResponseSchema,
  AdvisorySchema,
  ReviewResponseSchema,
  type Role,
} from '../server/contracts';
import request from 'supertest';
import { readFileSync } from 'node:fs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
describe.skipIf(process.env.RUN_DB_TESTS !== '1')('PostgreSQL integration', () => {
  const testPort = 20000 + (process.pid % 30000);
  const dir = mkdtempSync(join(tmpdir(), 'varasat-pg-'));
  const pg = new EmbeddedPostgres({
    databaseDir: join(dir, 'db'),
    user: 'demo',
    password: 'demo',
    port: testPort,
    persistent: false,
    postgresFlags: ['-c', 'unix_socket_directories=', '-c', 'listen_addresses=127.0.0.1'],
    autoRehydrateSymlinks: true,
    onLog: () => {},
    onError: console.error,
  });
  let app: Express, pool: Pool;
  let intake: string, field: string, review: string;
  beforeAll(async () => {
    process.env.LLM_PROVIDER = 'mock';
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('varasat');
    process.env.DATABASE_URL = 'postgres://demo:demo@127.0.0.1:' + testPort + '/varasat';
    const mod = await import('../server/index');
    app = mod.app;
    pool = mod.pool;
    await pool.query(readFileSync('db/init.sql', 'utf8'));
    const { setupGraph } = await import('../server/graph');
    await setupGraph(process.env.DATABASE_URL);
    const login = async (role: Role) =>
      LoginResponseSchema.parse(
        (await request(app).post('/api/login').send({ role, password: 'demo-only' })).body,
      ).token;
    intake = await login('intake');
    field = await login('field');
    review = await login('review');
  }, 60000);
  afterAll(async () => {
    await (await import('../server/graph')).closeGraph();
    await pool?.end();
    await new Promise((r) => setTimeout(r, 750));
    await pg.stop();
    rmSync(dir, { recursive: true, force: true });
  }, 30000);
  const auth = (t: string) => ({ Authorization: 'Bearer ' + t });
  it('rejects unauthenticated queue and unauthorized stage', async () => {
    expect((await request(app).get('/api/cases')).status).toBe(401);
    expect(
      (
        await request(app)
          .post('/api/cases/VR-1053/decision')
          .set(auth(intake))
          .send({ action: 'approve', reason: 'review completed', version: 0 })
      ).status,
    ).toBe(409);
  });
  it('persists advisory interruption and human review; no official decision', async () => {
    const url = '/api/cases/VR-1042';
    const a = await request(app)
      .post(url + '/assist')
      .set(auth(intake))
      .send({ lang: 'en', version: 0 });
    expect(a.status).toBe(200);
    expect(AdvisorySchema.parse(a.body).mode).toBe('mock-rule-based');
    expect(AdvisorySchema.parse(a.body).review).toBeNull();
    const b = await request(app)
      .post(url + '/assist/review')
      .set(auth(intake))
      .send({ lang: 'en', version: 0, choice: 'acknowledge' });
    expect(b.status).toBe(200);
    expect(ReviewResponseSchema.parse(b.body).review).toBe('acknowledge');
    const detail = CaseDetailSchema.parse((await request(app).get(url).set(auth(intake))).body);
    expect(detail.case.stage).toBe('intake');
    expect(detail.events.some((e) => e.kind === 'assistant_review')).toBe(true);
  });
  it('enforces evidence stage and stale/concurrent decisions', async () => {
    const url = '/api/cases/VR-1042';
    const evidence = {
      death: true,
      relationship: true,
      record: true,
      fieldReport: false,
      notice: false,
    };
    expect(
      (
        await request(app)
          .patch(url)
          .set(auth(intake))
          .send({ version: 0, notes: 'field forged', evidence: { ...evidence, fieldReport: true } })
      ).status,
    ).toBe(409);
    expect(
      (
        await request(app)
          .patch(url)
          .set(auth(intake))
          .send({ version: 0, notes: 'verified intake', evidence })
      ).status,
    ).toBe(200);
    const attempts = await Promise.all(
      [1, 2].map(() =>
        request(app)
          .post(url + '/decision')
          .set(auth(intake))
          .send({ version: 1, action: 'advance', reason: 'documents checked' }),
      ),
    );
    expect(attempts.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(
      (
        await request(app)
          .post(url + '/assist')
          .set(auth(intake))
          .send({ version: 1, lang: 'en' })
      ).status,
    ).toBe(409);
    const d = CaseDetailSchema.parse((await request(app).get(url).set(auth(field))).body);
    expect(d.case.stage).toBe('field');
    expect(d.events.filter((e) => e.kind === 'decision')).toHaveLength(1);
  });
  it('approves only by review officer, final case cannot change', async () => {
    const url = '/api/cases/VR-1053';
    expect(
      (
        await request(app)
          .post(url + '/decision')
          .set(auth(review))
          .send({ version: 0, action: 'approve', reason: 'evidence and objections verified' })
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .post(url + '/decision')
          .set(auth(review))
          .send({ version: 1, action: 'reject', reason: 'attempted reversal' })
      ).status,
    ).toBe(409);
  });
});
