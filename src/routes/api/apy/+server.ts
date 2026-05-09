import { getDb } from '$lib/db/database';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
  const sql = await getDb();
  const chain = url.searchParams.get('chain') || 'solana';

  // Try DB first
  const snapshots = await sql`
    SELECT * FROM apy_snapshots WHERE chain = ${chain} ORDER BY snapped_at DESC LIMIT 1
  `;
  const snapshot = snapshots[0] as Record<string, unknown> | undefined;

  if (snapshot) {
    return json({
      chain,
      lendingApy: snapshot.lending_apy,
      rewardApy: snapshot.reward_apy,
      totalApy: snapshot.total_apy,
      tvl: snapshot.tvl,
      activeUsers: snapshot.active_users,
      snappedAt: snapshot.snapped_at
    });
  }

  // Fallback mock data per chain
  const mockData: Record<string, object> = {
    solana: {
      chain: 'solana',
      lendingApy: 8.5,
      rewardApy: 12.0,
      totalApy: 20.5,
      tvl: 12500000,
      activeUsers: 8400,
      snappedAt: new Date().toISOString(),
      source: 'mock'
    },
    near: {
      chain: 'near',
      lendingApy: 6.1,
      rewardApy: 7.2,
      totalApy: 13.3,
      tvl: 890000,
      activeUsers: 341,
      snappedAt: new Date().toISOString(),
      source: 'mock'
    }
  };

  return json(mockData[chain] ?? mockData['solana']);
};
