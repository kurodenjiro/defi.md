import type { PageServerLoad } from './$types';
import { getDb } from '$lib/db/database';

export const load: PageServerLoad = async () => {
  const sql = await getDb();

  // Fetch latest APY per chain from Postgres
  const chains = ['solana', 'celo', 'base', 'near'] as const;
  const apyRows: Record<string, object> = {};

  for (const chain of chains) {
    const rows = await sql`
      SELECT * FROM apy_snapshots 
      WHERE chain = ${chain} 
      ORDER BY snapped_at DESC LIMIT 1
    `;
    const row = rows[0];

    if (row) {
      apyRows[chain] = {
        chain: row.chain,
        lendingApy: row.lending_apy,
        rewardApy: row.reward_apy,
        totalApy: row.total_apy,
        tvl: row.tvl,
        activeUsers: row.active_users
      };
    } else {
      // Temporary mock if not seeded yet
      apyRows[chain] = {
        chain,
        lendingApy: chain === 'solana' ? 8.5 : 6.5,
        rewardApy: chain === 'solana' ? 12.0 : 8.0,
        totalApy: chain === 'solana' ? 20.5 : 14.5,
        tvl: chain === 'solana' ? 12500000 : 4200000,
        activeUsers: chain === 'solana' ? 8400 : 1200
      };
    }
  }

  return { apyRows };
};
