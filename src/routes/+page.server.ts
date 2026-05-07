import type { PageServerLoad } from './$types';
import { getDb } from '$lib/db/database';

export const load: PageServerLoad = async () => {
  const db = getDb();

  // Fetch latest APY per chain from SQLite
  const chains = ['celo', 'base', 'near'] as const;
  const apyRows: Record<string, object> = {};

  for (const chain of chains) {
    const row = db.prepare(
      'SELECT * FROM apy_snapshots WHERE chain = ? ORDER BY snapped_at DESC LIMIT 1'
    ).get(chain) as {
      chain: string;
      lending_apy: number;
      reward_apy: number;
      lottery_apy: number;
      total_apy: number;
      tvl: number;
      jackpot_size: number;
      active_users: number;
    } | undefined;

    if (row) {
      apyRows[chain] = {
        chain: row.chain,
        lendingApy: row.lending_apy,
        rewardApy: row.reward_apy,
        lotteryApy: row.lottery_apy,
        totalApy: row.total_apy,
        tvl: row.tvl,
        jackpotSize: row.jackpot_size,
        activeUsers: row.active_users
      };
    }
  }

  // Latest lottery draws
  const draws = db.prepare(
    'SELECT * FROM lottery_draws ORDER BY draw_at DESC LIMIT 5'
  ).all();

  return { apyRows, draws };
};
