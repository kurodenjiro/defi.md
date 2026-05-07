import { getDb } from '$lib/db/database';
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  const db = getDb();
  const body = await request.json();
  const { wallet, type, asset, amount, chain, txHash } = body;

  if (!wallet || !type || !asset || !amount || !chain) {
    return json({ error: 'Missing required fields' }, { status: 400 });
  }

  // Upsert user
  let user = db.prepare('SELECT * FROM users WHERE wallet = ?').get(wallet) as { id: string } | undefined;
  if (!user) {
    const userId = crypto.randomUUID();
    db.prepare('INSERT INTO users (id, wallet, chain) VALUES (?, ?, ?)').run(userId, wallet, chain);
    user = { id: userId };
  }

  // Record transaction
  const txId = crypto.randomUUID();
  db.prepare(`
    INSERT INTO transactions (id, user_id, type, asset, amount, shares, tx_hash, chain, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(txId, user.id, type, asset, amount, amount * 0.9998, txHash || null, chain);

  // Handle position update for deposits
  if (type === 'deposit') {
    const existing = db.prepare('SELECT * FROM positions WHERE user_id = ? AND chain = ? AND asset = ?')
      .get(user.id, chain, asset) as { id: string; shares: number; deposit_usd: number; tickets: number } | undefined;

    if (existing) {
      db.prepare(`
        UPDATE positions SET shares = ?, deposit_usd = ?, tickets = ?, updated_at = unixepoch()
        WHERE id = ?
      `).run(
        existing.shares + amount * 0.9998,
        existing.deposit_usd + amount,
        existing.tickets + Math.floor(amount),
        existing.id
      );
    } else {
      db.prepare(`
        INSERT INTO positions (id, user_id, chain, asset, shares, deposit_usd, tickets)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(crypto.randomUUID(), user.id, chain, asset, amount * 0.9998, amount, Math.floor(amount));
    }
  } else if (type === 'withdraw') {
    const position = db.prepare('SELECT * FROM positions WHERE user_id = ? AND chain = ? AND asset = ?')
      .get(user.id, chain, asset) as { id: string; shares: number; deposit_usd: number; tickets: number } | undefined;
    if (position) {
      const ratio = Math.min(1, amount / position.deposit_usd);
      const newShares = position.shares * (1 - ratio);
      const newDeposit = position.deposit_usd - amount;
      const newTickets = Math.floor(position.tickets * (1 - ratio));
      if (newDeposit <= 0) {
        db.prepare('DELETE FROM positions WHERE id = ?').run(position.id);
      } else {
        db.prepare('UPDATE positions SET shares=?, deposit_usd=?, tickets=?, updated_at=unixepoch() WHERE id=?')
          .run(newShares, newDeposit, newTickets, position.id);
      }
    }
  }

  // Mark confirmed
  db.prepare('UPDATE transactions SET status = ? WHERE id = ?').run('confirmed', txId);

  return json({ success: true, txId, userId: user.id });
};

export const GET: RequestHandler = async ({ url }) => {
  const db = getDb();
  const wallet = url.searchParams.get('wallet');

  if (!wallet) return json({ error: 'Missing wallet' }, { status: 400 });

  const user = db.prepare('SELECT * FROM users WHERE wallet = ?').get(wallet) as { id: string } | undefined;
  if (!user) return json({ positions: [], transactions: [] });

  const positions = db.prepare('SELECT * FROM positions WHERE user_id = ?').all(user.id);
  const txs = db.prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(user.id);

  return json({ positions, transactions: txs });
};
