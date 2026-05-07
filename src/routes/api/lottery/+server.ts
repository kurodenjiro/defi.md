import { getDb } from '$lib/db/database';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
  const db = getDb();
  const draws = db.prepare('SELECT * FROM lottery_draws ORDER BY draw_at DESC LIMIT 10').all();
  return json(draws);
};

export const POST: RequestHandler = async ({ request }) => {
  const db = getDb();
  const { chain } = await request.json();

  // Get all positions for chain and pick random winner
  const positions = db.prepare(`
    SELECT p.*, u.wallet FROM positions p JOIN users u ON p.user_id = u.id WHERE p.chain = ?
  `).all(chain) as Array<{ user_id: string; tickets: number }>;

  const totalTickets = positions.reduce((s, p) => s + p.tickets, 0);
  let winner: { user_id: string; tickets: number } | null = null;

  if (positions.length > 0 && totalTickets > 0) {
    let rand = Math.floor(Math.random() * totalTickets);
    for (const p of positions) {
      rand -= p.tickets;
      if (rand <= 0) { winner = p; break; }
    }
  }

  const apy = db.prepare('SELECT jackpot_size FROM apy_snapshots WHERE chain = ? ORDER BY snapped_at DESC LIMIT 1').get(chain) as { jackpot_size: number } | undefined;
  const jackpot = apy?.jackpot_size ?? 0;

  const drawId = db.prepare(`
    INSERT INTO lottery_draws (chain, winner_id, jackpot_usd, tickets_total, vrf_hash, status)
    VALUES (?, ?, ?, ?, ?, 'drawn')
  `).run(chain, winner?.user_id ?? null, jackpot, totalTickets, '0x' + Math.random().toString(16).slice(2));

  return json({ drawId: drawId.lastInsertRowid, jackpot, winner: winner?.user_id ?? null });
};
