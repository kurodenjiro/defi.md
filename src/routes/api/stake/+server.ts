import { getDb } from '$lib/db/database';
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  const sql = await getDb();
  const body = await request.json();
  const { wallet, type, asset, amount, chain, txHash } = body;

  if (!wallet || !type || !asset || !amount || !chain) {
    return json({ error: 'Missing required fields' }, { status: 400 });
  }

  // Upsert user
  let users = await sql`SELECT * FROM users WHERE wallet = ${wallet}`;
  let user = users[0] as { id: string } | undefined;
  
  if (!user) {
    const userId = crypto.randomUUID();
    await sql`INSERT INTO users (id, wallet, chain) VALUES (${userId}, ${wallet}, ${chain})`;
    user = { id: userId };
  }

  // Record transaction
  const txId = crypto.randomUUID();
  await sql`
    INSERT INTO transactions (id, user_id, type, asset, amount, shares, tx_hash, chain, status)
    VALUES (${txId}, ${user.id}, ${type}, ${asset}, ${amount}, ${amount * 0.9998}, ${txHash || null}, ${chain}, 'pending')
  `;

  // Handle position update for deposits
  if (type === 'deposit') {
    const positions = await sql`SELECT * FROM positions WHERE user_id = ${user.id} AND chain = ${chain} AND asset = ${asset}`;
    const existing = positions[0] as { id: string; shares: number; deposit_usd: number } | undefined;

    if (existing) {
      await sql`
        UPDATE positions SET shares = ${existing.shares + amount * 0.9998}, deposit_usd = ${existing.deposit_usd + amount}, updated_at = EXTRACT(EPOCH FROM NOW())
        WHERE id = ${existing.id}
      `;
    } else {
      await sql`
        INSERT INTO positions (id, user_id, chain, asset, shares, deposit_usd)
        VALUES (${crypto.randomUUID()}, ${user.id}, ${chain}, ${asset}, ${amount * 0.9998}, ${amount})
      `;
    }
  } else if (type === 'withdraw') {
    const positions = await sql`SELECT * FROM positions WHERE user_id = ${user.id} AND chain = ${chain} AND asset = ${asset}`;
    const position = positions[0] as { id: string; shares: number; deposit_usd: number } | undefined;
    
    if (position) {
      const ratio = Math.min(1, amount / position.deposit_usd);
      const newShares = position.shares * (1 - ratio);
      const newDeposit = position.deposit_usd - amount;
      if (newDeposit <= 0) {
        await sql`DELETE FROM positions WHERE id = ${position.id}`;
      } else {
        await sql`UPDATE positions SET shares=${newShares}, deposit_usd=${newDeposit}, updated_at=EXTRACT(EPOCH FROM NOW()) WHERE id=${position.id}`;
      }
    }
  }

  // Mark confirmed
  await sql`UPDATE transactions SET status = 'confirmed' WHERE id = ${txId}`;

  return json({ success: true, txId, userId: user.id });
};

export const GET: RequestHandler = async ({ url }) => {
  const sql = await getDb();
  const wallet = url.searchParams.get('wallet');

  if (!wallet) return json({ error: 'Missing wallet' }, { status: 400 });

  const users = await sql`SELECT * FROM users WHERE wallet = ${wallet}`;
  const user = users[0] as { id: string } | undefined;
  
  if (!user) return json({ positions: [], transactions: [] });

  const positions = await sql`SELECT * FROM positions WHERE user_id = ${user.id}`;
  const txs = await sql`SELECT * FROM transactions WHERE user_id = ${user.id} ORDER BY created_at DESC LIMIT 50`;

  return json({ positions, transactions: txs });
};
