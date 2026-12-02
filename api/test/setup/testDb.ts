import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { Miniflare } from 'miniflare'

// Copied from fire-calculator's approach. `miniflare`, the library wrangler
// itself uses for `wrangler dev` and `--local` d1 commands, hands back a real
// D1Database (in-memory SQLite inside a workerd instance) reachable from plain
// Node code. That is the real engine with real constraint enforcement
// (foreign keys, CHECKs), without moving the suite into vitest-pool-workers.
// Each test gets its own fresh instance so tests cannot see each other's rows.
const MIGRATIONS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../migrations')

// D1Database#exec only accepts one statement per line, so multi-line
// statements need real splitting. Line comments are stripped first so a
// comment-only chunk is never prepared. Migrations must not contain ';'
// inside comments or string literals, nor '--' inside string literals
// (0001_init.sql says so at the top).
function splitStatements(sql: string): string[] {
  const code = sql
    .split('\n')
    .map((line) => line.replace(/--.*$/, ''))
    .join('\n')
  return code
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
}

async function readMigrationStatements(select: (file: string) => boolean = () => true): Promise<string[]> {
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql') && select(f)).sort()
  const statements: string[] = []
  for (const file of files) statements.push(...splitStatements(await readFile(path.join(MIGRATIONS_DIR, file), 'utf-8')))
  return statements
}

export async function applySqlFile(db: D1Database, file: string): Promise<void> {
  for (const stmt of splitStatements(await readFile(file, 'utf-8'))) {
    await db.prepare(stmt).run()
  }
}

export interface TestDb {
  db: D1Database
  // The PHOTOS R2 bucket, when asked for with { photos: true }.
  photos?: R2Bucket
  dispose(): Promise<void>
}

export async function applyMigration(db: D1Database, prefix: string): Promise<void> {
  for (const stmt of await readMigrationStatements((f) => f.startsWith(prefix))) {
    await db.prepare(stmt).run()
  }
}

// `through` stops after the migration with that four-digit prefix, so a test
// can seed rows under an older schema and then apply a later migration itself.
export async function createTestDb(opts: { photos?: boolean; through?: string } = {}): Promise<TestDb> {
  // The `miniflare` devDependency is pinned to the build fire-calculator
  // uses, separately from the newer one wrangler bundles: later 5.x betas
  // replaced this single-worker options shape with a different config model.
  // Tests only need a D1 binding, which is unaffected by the compat date.
  const mf = new Miniflare({
    modules: true,
    script: "export default { fetch() { return new Response('unused') } }",
    d1Databases: { DB: 'test-db' },
    ...(opts.photos ? { r2Buckets: { PHOTOS: 'test-photos' } } : {}),
  })

  const db = await mf.getD1Database('DB')
  const { through } = opts
  for (const stmt of await readMigrationStatements((f) => through === undefined || f.slice(0, 4) <= through)) {
    await db.prepare(stmt).run()
  }

  const photos = opts.photos ? ((await mf.getR2Bucket('PHOTOS')) as unknown as R2Bucket) : undefined
  return { db, photos, dispose: () => mf.dispose() }
}
