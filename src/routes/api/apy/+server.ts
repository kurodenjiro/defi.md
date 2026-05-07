import { getDb } from '$lib/db/database';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
  const db = getDb();
  const chain = url.searchParams.get('chain') || 'celo';

  const snapshot = db.prepare(`
    SELECT * FROM apy_snapshots WHERE chain = ? ORDER BY snapped_at DESC LIMIT 1
  `).get(chain) as Record<string, unknown> | undefined;

  if (!snapshot) {
    return json({ error: 'No data' }, { status: 404 });
  }

  return json({
    chain,
    lendingApy: snapshot.lending_apy,
    rewardApy: snapshot.reward_apy,
    lotteryApy: snapshot.lottery_apy,
    totalApy: snapshot.total_apy,
    tvl: snapshot.tvl,
    jackpotSize: snapshot.jackpot_size,
    activeUsers: snapshot.active_users,
    snappedAt: snapshot.snapped_at
  });
};
