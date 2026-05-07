import Database from 'better-sqlite3';
import { join } from 'path';

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(join(process.cwd(), 'defi_md.db'));
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      wallet      TEXT UNIQUE NOT NULL,
      chain       TEXT NOT NULL DEFAULT 'celo',
      created_at  INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS positions (
      id            TEXT PRIMARY KEY,
      user_id       TEXT NOT NULL REFERENCES users(id),
      chain         TEXT NOT NULL,
      asset         TEXT NOT NULL,
      shares        REAL NOT NULL DEFAULT 0,
      deposit_usd   REAL NOT NULL DEFAULT 0,
      tickets       INTEGER NOT NULL DEFAULT 0,
      created_at    INTEGER NOT NULL DEFAULT (unixepoch()),
      updated_at    INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id),
      type        TEXT NOT NULL CHECK(type IN ('deposit','withdraw','claim','lottery_win')),
      asset       TEXT NOT NULL,
      amount      REAL NOT NULL,
      shares      REAL,
      tx_hash     TEXT,
      chain       TEXT NOT NULL,
      status      TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','failed')),
      created_at  INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS apy_snapshots (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      chain           TEXT NOT NULL,
      lending_apy     REAL NOT NULL DEFAULT 0,
      reward_apy      REAL NOT NULL DEFAULT 0,
      lottery_apy     REAL NOT NULL DEFAULT 0,
      total_apy       REAL NOT NULL DEFAULT 0,
      tvl             REAL NOT NULL DEFAULT 0,
      jackpot_size    REAL NOT NULL DEFAULT 0,
      active_users    INTEGER NOT NULL DEFAULT 0,
      snapped_at      INTEGER NOT NULL DEFAULT (unixepoch())
    );

    CREATE TABLE IF NOT EXISTS lottery_draws (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      chain         TEXT NOT NULL,
      winner_id     TEXT REFERENCES users(id),
      jackpot_usd   REAL NOT NULL DEFAULT 0,
      tickets_total INTEGER NOT NULL DEFAULT 0,
      draw_at       INTEGER NOT NULL DEFAULT (unixepoch()),
      vrf_hash      TEXT,
      status        TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','drawn','paid'))
    );

    -- Seed initial APY data if empty
    INSERT OR IGNORE INTO apy_snapshots (chain, lending_apy, reward_apy, lottery_apy, total_apy, tvl, jackpot_size, active_users)
    VALUES
      ('celo',  5.2, 8.4, 2.1, 15.7, 4280000, 12450, 1823),
      ('base',  4.8, 6.9, 1.8, 13.5, 1920000, 7200,  892),
      ('near',  6.1, 7.2, 2.4, 15.7, 890000,  4100,  341);
  `);
}
