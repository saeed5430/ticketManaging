import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';

import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD, TEST_DATABASE_URL } from './test-env.js';

const here =
  typeof import.meta.url === 'string'
    ? path.dirname(fileURLToPath(import.meta.url))
    : __dirname;
const repoRoot = path.resolve(here, '..');
const serverDir = path.join(repoRoot, 'server');
const serverRequire = createRequire(path.join(serverDir, 'package.json'));
const TEST_DB_NAME = 'helpdesk_test';

function maintenanceDatabaseUrl(): string {
  return TEST_DATABASE_URL.replace(
    /\/([^/?]+)(\?.*)?$/,
    (_match, _dbName: string, query?: string) => `/postgres${query ?? ''}`
  );
}

async function ensureTestDatabaseExists(): Promise<void> {
  const pool = new Pool({ connectionString: maintenanceDatabaseUrl() });
  try {
    const existing = await pool.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      TEST_DB_NAME,
    ]);
    if ((existing.rowCount ?? 0) === 0) {
      await pool.query(`CREATE DATABASE "${TEST_DB_NAME}"`);
      console.log(`Created database ${TEST_DB_NAME}`);
    } else {
      console.log(`Database ${TEST_DB_NAME} already exists`);
    }
  } finally {
    await pool.end();
  }
}

function findHoistedModuleBinary(moduleName: string, relativeBinPath: string): string {
  let dir = serverDir;
  for (;;) {
    const candidate = path.join(dir, 'node_modules', moduleName, relativeBinPath);
    if (existsSync(candidate)) {
      return candidate;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      throw new Error(`Could not locate ${moduleName} at ${candidate} from ${serverDir}`);
    }
    dir = parent;
  }
}

function runNodeCli(cliPath: string, args: string[], env: NodeJS.ProcessEnv): void {
  const result = spawnSync(process.execPath, [cliPath, ...args], {
    cwd: serverDir,
    env,
    stdio: 'inherit'
  });
  if (result.status !== 0) {
    throw new Error(`Command failed (exit ${result.status ?? 'signal'}): node ${cliPath} ${args.join(' ')}`);
  }
}

function pushPrismaSchema(): void {
  runNodeCli(serverRequire.resolve('prisma/build/index.js'), ['db', 'push'], {
    ...process.env,
    DATABASE_URL: TEST_DATABASE_URL
  });
}

function seedTestAdmin(): void {
  runNodeCli(findHoistedModuleBinary('tsx', 'dist/cli.mjs'), ['prisma/seed.ts'], {
    ...process.env,
    DATABASE_URL: TEST_DATABASE_URL,
    ADMIN_EMAIL: E2E_ADMIN_EMAIL,
    ADMIN_PASSWORD: E2E_ADMIN_PASSWORD,
    SEED_RESET_PASSWORD: 'true'
  });
}

export default async function globalSetup(): Promise<void> {
  await ensureTestDatabaseExists();
  pushPrismaSchema();
  seedTestAdmin();
}
