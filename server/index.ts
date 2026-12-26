import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import pg from 'pg';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { resolve } from 'node:path';
import { z } from 'zod';
import {
  CaseSchema,
  Change,
  Evidence,
  transition,
  priority,
  CreateCase,
  Objection,
  emptyEvidence,
  editEvidence,
  decisionEvidence,
} from './domain';
import { assist, review, setupGraph } from './graph';
import { resolveDatabaseConfig } from './config';
import {
  DbCaseSchema,
  CaseListSchema,
  CaseDetailSchema,
  HistoryEventSchema,
  LoginRequestSchema,
  LoginResponseSchema,
  AssistRequestSchema,
  ReviewRequestSchema,
  EvidenceUpdateSchema,
  RoleSchema,
  type Role,
} from './contracts';
const databaseConfig = resolveDatabaseConfig();
const DATABASE_URL = databaseConfig.connectionString;
const pool = new pg.Pool({ connectionString: DATABASE_URL });
const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '32kb' }));
// A minimal readiness endpoint for container health checks; never expose DB details.
app.get('/healthz', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});
const sessions = new Map<string, { expires: number; role: Role }>();
const token = () => randomUUID() + randomUUID();
const parseCase = (r: unknown) => DbCaseSchema.parse(r);
const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Request failed');
app.post('/api/login', (req, res) => {
  const result = LoginRequestSchema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ error: 'Invalid login input' });
  const { role, password } = result.data;
  const provided = Buffer.from(password);
  const expected = Buffer.from(process.env.DEMO_PASSWORD || 'demo-only');
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected))
    return res.status(401).json({ error: 'Invalid demo login' });
  const t = token();
  sessions.set(t, { expires: Date.now() + 3600000, role });
  res.json(LoginResponseSchema.parse({ token: t, role }));
});
app.use('/api', (req, res, next) => {
  const t = req.headers.authorization?.replace(/^Bearer /, '') || '';
  const session = sessions.get(t);
  if (!session || session.expires < Date.now())
    return res.status(401).json({ error: 'Login required' });
  res.locals.role = session.role;
  next();
});
app.get('/api/cases', async (_, res) => {
  const { rows } = await pool.query('SELECT * FROM cases');
  res.json(CaseListSchema.parse(rows.map(parseCase).sort((a, b) => priority(b) - priority(a))));
});
app.post('/api/cases', async (req, res) => {
  if (RoleSchema.parse(res.locals.role) !== 'intake')
    return res.status(403).json({ error: 'Only intake can create a training case' });
  const input = CreateCase.parse(req.body);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO cases(id,name,village,gata,khata,stage,evidence,objection) VALUES($1,$2,$3,$4,$5,'intake',$6,'unchecked') ON CONFLICT(id) DO NOTHING RETURNING *`,
      [
        input.id,
        'काल्पनिक आवेदक ' + input.name,
        input.village + ' (काल्पनिक)',
        input.gata,
        input.khata,
        JSON.stringify(emptyEvidence()),
      ],
    );
    if (!rows[0]) throw Error('Application ID already exists');
    await client.query('INSERT INTO events(case_id,kind,actor,detail) VALUES($1,$2,$3,$4)', [
      input.id,
      'created',
      'demo-intake',
      JSON.stringify({ note: 'Synthetic demo case' }),
    ]);
    await client.query('COMMIT');
    res.status(201).json(parseCase(rows[0]));
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(409).json({ error: errorMessage(e) });
  } finally {
    client.release();
  }
});
app.get('/api/cases/:id', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM cases WHERE id=$1', [req.params.id]);
  if (!rows[0]) return res.sendStatus(404);
  const events = await pool.query('SELECT * FROM events WHERE case_id=$1 ORDER BY id DESC', [
    req.params.id,
  ]);
  res.json(
    CaseDetailSchema.parse({
      case: parseCase(rows[0]),
      events: events.rows.map((r: unknown) => HistoryEventSchema.parse(r)),
    }),
  );
});
app.post('/api/cases/:id/assist', async (req, res) => {
  const { lang, version } = AssistRequestSchema.parse(req.body);
  const cl = await pool.connect();
  try {
    await cl.query('BEGIN');
    const { rows } = await cl.query('SELECT * FROM cases WHERE id=$1 FOR UPDATE', [req.params.id]);
    if (!rows[0]) throw Error('Case not found');
    const c = parseCase(rows[0]);
    if (c.version !== version || c.stage !== RoleSchema.parse(res.locals.role))
      throw Error('Stale or unauthorized stage');
    const result = await assist(c, lang);
    await cl.query(
      `INSERT INTO events(case_id,kind,actor,detail) SELECT $1,$2,$3,$4 WHERE NOT EXISTS (SELECT 1 FROM events WHERE case_id=$1 AND kind=$2 AND detail->>'advisoryId'=$5)`,
      [
        c.id,
        'assist',
        'assistant',
        JSON.stringify({ ...result, version: c.version, lang }),
        result.advisoryId,
      ],
    );
    await cl.query('COMMIT');
    res.json(result);
  } catch (e) {
    await cl.query('ROLLBACK');
    res.status(409).json({ error: errorMessage(e) });
  } finally {
    cl.release();
  }
});
app.post('/api/cases/:id/assist/review', async (req, res) => {
  const input = ReviewRequestSchema.parse(req.body);
  const cl = await pool.connect();
  try {
    await cl.query('BEGIN');
    const { rows } = await cl.query('SELECT * FROM cases WHERE id=$1 FOR UPDATE', [req.params.id]);
    if (!rows[0]) throw Error('Case not found');
    const c = parseCase(rows[0]);
    if (c.version !== input.version || c.stage !== RoleSchema.parse(res.locals.role))
      throw Error('Stale or unauthorized stage');
    const r = await review(c, input.lang, input.choice);
    await cl.query(
      `INSERT INTO events(case_id,kind,actor,detail) SELECT $1,$2,$3,$4 WHERE NOT EXISTS (SELECT 1 FROM events WHERE case_id=$1 AND kind=$2 AND detail->>'advisoryId'=$5)`,
      [
        c.id,
        'assistant_review',
        'demo-' + RoleSchema.parse(res.locals.role),
        JSON.stringify({ version: c.version, lang: input.lang, ...r }),
        r.advisoryId,
      ],
    );
    await cl.query('COMMIT');
    res.json(r);
  } catch (e) {
    await cl.query('ROLLBACK');
    res.status(409).json({ error: errorMessage(e) });
  } finally {
    cl.release();
  }
});
app.patch('/api/cases/:id', async (req, res) => {
  const input = EvidenceUpdateSchema.parse(req.body);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT * FROM cases WHERE id=$1 FOR UPDATE', [
      req.params.id,
    ]);
    if (!rows[0]) throw Error('Case not found');
    const c = parseCase(rows[0]);
    if (c.version !== input.version) throw Error('Stale version: refresh case');
    if (c.stage !== RoleSchema.parse(res.locals.role)) throw Error('Unauthorized stage');
    if (['approved', 'rejected'].includes(c.stage)) throw Error('Final cases are read-only');
    const next = editEvidence(c, input.evidence, input.objection);
    const updated = await client.query(
      'UPDATE cases SET evidence=$1,notes=$2,objection=$3,version=version+1 WHERE id=$4 RETURNING *',
      [JSON.stringify(next.evidence), input.notes, next.objection, c.id],
    );
    await client.query('INSERT INTO events(case_id,kind,actor,detail) VALUES($1,$2,$3,$4)', [
      c.id,
      'evidence',
      'demo-' + RoleSchema.parse(res.locals.role),
      JSON.stringify({
        before: c.evidence,
        after: next.evidence,
        objectionBefore: c.objection,
        objectionAfter: next.objection,
        previousNotes: c.notes,
        notes: input.notes,
      }),
    ]);
    await client.query('COMMIT');
    res.json(parseCase(updated.rows[0]));
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(409).json({ error: errorMessage(e) });
  } finally {
    client.release();
  }
});
app.post('/api/cases/:id/decision', async (req, res) => {
  const input = Change.parse(req.body);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT * FROM cases WHERE id=$1 FOR UPDATE', [
      req.params.id,
    ]);
    if (!rows[0]) throw Error('Case not found');
    const c = parseCase(rows[0]);
    if (c.version !== input.version) throw Error('Stale version: refresh case');
    if (c.stage !== RoleSchema.parse(res.locals.role)) throw Error('Unauthorized stage');
    const stage = transition(c, input.action);
    const next = decisionEvidence(c, input.action);
    const updated = await client.query(
      'UPDATE cases SET stage=$1,evidence=$2,objection=$3,version=version+1 WHERE id=$4 RETURNING *',
      [stage, JSON.stringify(next.evidence), next.objection, c.id],
    );
    await client.query('INSERT INTO events(case_id,kind,actor,detail) VALUES($1,$2,$3,$4)', [
      c.id,
      'decision',
      'demo-' + RoleSchema.parse(res.locals.role),
      JSON.stringify({
        from: c.stage,
        to: stage,
        reason: input.reason,
        evidenceBefore: c.evidence,
        evidenceAfter: next.evidence,
        objectionBefore: c.objection,
        objectionAfter: next.objection,
      }),
    ]);
    await client.query('COMMIT');
    res.json(parseCase(updated.rows[0]));
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(409).json({ error: errorMessage(e) });
  } finally {
    client.release();
  }
});
app.use('/api', (_, res) => res.sendStatus(404));
app.use(express.static(resolve('dist')));
app.get('/{*splat}', (_, res) => res.sendFile(resolve('dist/index.html')));
app.use((e: unknown, _: express.Request, res: express.Response, _next: express.NextFunction) =>
  res
    .status(e instanceof z.ZodError ? 400 : 500)
    .json({ error: e instanceof z.ZodError ? 'Invalid input' : 'Request failed' }),
);
export { app, pool };
export async function start() {
  if (
    process.env.REQUIRE_STRONG_DEMO_PASSWORD === 'true' &&
    (process.env.DEMO_PASSWORD || '').length < 16
  ) {
    throw Error('Set a unique demo passphrase of at least 16 characters before hosting.');
  }
  console.log(
    `Database endpoint: ${databaseConfig.host}:${databaseConfig.port}/${databaseConfig.database}`,
  );
  await pool.query(
    `ALTER TABLE cases ADD COLUMN IF NOT EXISTS objection text NOT NULL DEFAULT 'unchecked' CHECK(objection IN ('unchecked','none','unresolved'))`,
  );
  await setupGraph(DATABASE_URL);
  return app.listen(Number(process.env.PORT || 3001), process.env.HOST || '127.0.0.1', () =>
    console.log('Varasat demo server'),
  );
}
if (process.env.NODE_ENV !== 'test') await start();
