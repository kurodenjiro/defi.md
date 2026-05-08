import { getDb } from '$lib/db/database';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
  const sql = await getDb();
  const chain = url.searchParams.get('chain') || 'celo';

  const snapshots = await sql`
    SELECT * FROM apy_snapshots WHERE chain = ${chain} ORDER BY snapped_at DESC LIMIT 1
  `;
  const snapshot = snapshots[0] as Record<string, unknown> | undefined;

  if (!snapshot) {
    return json({ error: 'No data' }, { status: 404 });
  }

  return json({
    chain,
    lendingApy: snapshot.lending_apy,
    rewardApy: snapshot.reward_apy,
    totalApy: snapshot.total_apy,
    tvl: snapshot.tvl,
    activeUsers: snapshot.active_users,
    snappedAt: snapshot.snapped_at
  });
};
