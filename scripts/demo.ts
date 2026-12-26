import EmbeddedPostgres from 'embedded-postgres';
import { mkdtempSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import pg from 'pg';
const dir = mkdtempSync(join(tmpdir(), 'varasat-demo-'));
const db = new EmbeddedPostgres({
  databaseDir: join(dir, 'db'),
  user: 'demo',
  password: 'demo',
  port: Number(process.env.DEMO_DB_PORT || 55445),
  persistent: false,
  postgresFlags: ['-c', 'unix_socket_directories=', '-c', 'listen_addresses=127.0.0.1'],
  autoRehydrateSymlinks: true,
  onLog: console.log,
  onError: console.error,
});
await db.initialise();
await db.start();
await db.createDatabase('varasat');
process.env.DATABASE_URL =
  'postgres://demo:demo@127.0.0.1:' + Number(process.env.DEMO_DB_PORT || 55445) + '/varasat';
process.env.PORT = process.env.PORT || '3001';
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
await client.query(readFileSync('db/init.sql', 'utf8'));
await client.end();
process.env.NODE_ENV = 'test';
const mod = await import('../server/index');
const server = await mod.start();
let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  await new Promise<void>((r) => server.close(() => r()));
  await (await import('../server/graph')).closeGraph();
  await mod.pool.end();
  await new Promise((r) => setTimeout(r, 750));
  await db.stop();
  process.exit(0);
}
process.stdin.setEncoding('utf8');
process.stdin.on('data', (data) => {
  if (String(data).includes('stop')) void shutdown();
});
