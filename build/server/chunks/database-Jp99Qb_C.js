import { D as DATABASE_URL } from './private-B6WYqN7R.js';
import postgres from 'postgres';

//#region src/lib/db/database.ts
var sql = null;
var initPromise = null;
async function getDb() {
	if (!sql) {
		sql = postgres(DATABASE_URL, { ssl: "require" });
		initPromise = initSchema(sql).catch((err) => {
			console.error("DB Init Error:", err);
			throw err;
		});
	}
	if (initPromise) await initPromise;
	return sql;
}
async function initSchema(sql) {
	await sql`
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      wallet      TEXT UNIQUE NOT NULL,
      chain       TEXT NOT NULL DEFAULT 'celo',
      created_at  INTEGER NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())
    );
  `;
	await sql`
    CREATE TABLE IF NOT EXISTS positions (
      id            TEXT PRIMARY KEY,
      user_id       TEXT NOT NULL REFERENCES users(id),
      chain         TEXT NOT NULL,
      asset         TEXT NOT NULL,
      shares        REAL NOT NULL DEFAULT 0,
      deposit_usd   REAL NOT NULL DEFAULT 0,
      created_at    INTEGER NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()),
      updated_at    INTEGER NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())
    );
  `;
	await sql`
    CREATE TABLE IF NOT EXISTS transactions (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id),
      type        TEXT NOT NULL CHECK(type IN ('deposit','withdraw','claim')),
      asset       TEXT NOT NULL,
      amount      REAL NOT NULL,
      shares      REAL,
      tx_hash     TEXT,
      chain       TEXT NOT NULL,
      status      TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','failed')),
      created_at  INTEGER NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())
    );
  `;
	await sql`
    CREATE TABLE IF NOT EXISTS apy_snapshots (
      id              SERIAL PRIMARY KEY,
      chain           TEXT NOT NULL,
      lending_apy     REAL NOT NULL DEFAULT 0,
      reward_apy      REAL NOT NULL DEFAULT 0,
      total_apy       REAL NOT NULL DEFAULT 0,
      tvl             REAL NOT NULL DEFAULT 0,
      active_users    INTEGER NOT NULL DEFAULT 0,
      snapped_at      INTEGER NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())
    );
  `;
	await sql`
    CREATE TABLE IF NOT EXISTS deployments (
      spec_hash     TEXT PRIMARY KEY,
      user_id       TEXT NOT NULL REFERENCES users(id),
      project_name  TEXT NOT NULL,
      chain         TEXT NOT NULL,
      vault_address TEXT NOT NULL,
      spec_content  TEXT NOT NULL,
      spec_uri      TEXT,
      registry_tx   TEXT,
      deployed_at   INTEGER NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()),
      active        BOOLEAN NOT NULL DEFAULT true
    );
  `;
	if ((await sql`SELECT COUNT(*) FROM apy_snapshots`)[0].count === "0") await sql`
      INSERT INTO apy_snapshots (chain, lending_apy, reward_apy, total_apy, tvl, active_users)
      VALUES
        ('solana', 6.2, 8.4, 14.6, 4280000, 1823),
        ('near',   6.1, 7.2, 13.3, 890000, 341)
    `;
}

export { getDb as g };
//# sourceMappingURL=database-Jp99Qb_C.js.map
