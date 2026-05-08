import { writable, derived, get } from 'svelte/store';
import type { Chain } from './wallet';

export interface ApyData {
  chain: Chain;
  lendingApy: number;
  rewardApy: number;
  totalApy: number;
  tvl: number;
  activeUsers: number;
}

export interface Position {
  id: string;
  chain: Chain;
  asset: string;
  shares: number;
  depositUsd: number;
  tickets: number;
  currentValue: number;
  earnings: number;
  updatedAt: number;
}

export interface StakingState {
  positions: Position[];
  apyData: Record<Chain, ApyData>;
  loading: boolean;
  error: string | null;
}

const CHAINS: Chain[] = ['near', 'solana'];

// Mock smart contract APY fetching
function initialApy(): Record<Chain, ApyData> {
  return {
    near: { chain: 'near', lendingApy: 6.1, rewardApy: 7.2, totalApy: 13.3, tvl: 890000, activeUsers: 341 },
    solana: { chain: 'solana', lendingApy: 8.5, rewardApy: 12.0, totalApy: 20.5, tvl: 12500000, activeUsers: 8400 }
  };
}

function createStakingStore() {
  const { subscribe, set, update } = writable<StakingState>({
    positions: [],
    apyData: initialApy(),
    loading: false,
    error: null,
  });

  function simulateApyFluctuation() {
    setInterval(() => {
      update(s => {
        const updated = { ...s.apyData };
        for (const chain of CHAINS) {
          const base = updated[chain];
          if (base) {
            updated[chain] = {
              ...base,
              lendingApy: +(base.lendingApy + (Math.random() - 0.5) * 0.1).toFixed(2),
              rewardApy: +(base.rewardApy + (Math.random() - 0.5) * 0.15).toFixed(2),
              totalApy: +(base.totalApy + (Math.random() - 0.5) * 0.2).toFixed(2),
              tvl: +(base.tvl + (Math.random() - 0.45) * 10000).toFixed(0),
            };
          }
        }
        return { ...s, apyData: updated };
      });
    }, 5000);
  }

  return {
    subscribe,
    init: () => {
      simulateApyFluctuation();
    },
    addPosition: (pos: Omit<Position, 'id' | 'currentValue' | 'earnings' | 'updatedAt'>) => {
      update(s => {
        const newPos: Position = {
          ...pos,
          id: crypto.randomUUID(),
          currentValue: pos.depositUsd,
          earnings: 0,
          updatedAt: Date.now()
        };
        return { ...s, positions: [...s.positions, newPos] };
      });
    },
    removePosition: (id: string, amount: number) => {
      update(s => {
        return {
          ...s,
          positions: s.positions
            .map(p => {
              if (p.id !== id) return p;
              const remaining = p.depositUsd - amount;
              if (remaining <= 0) return null;
              const ratio = remaining / p.depositUsd;
              return { ...p, depositUsd: remaining, shares: p.shares * ratio, tickets: Math.floor(p.tickets * ratio), currentValue: remaining };
            })
            .filter((p): p is Position => p !== null)
        };
      });
    },
    simulateEarnings: () => {
      update(s => ({
        ...s,
        positions: s.positions.map(p => {
          const apy = s.apyData[p.chain]?.totalApy ?? 0 / 100;
          const dailyRate = apy / 365;
          const newEarnings = p.earnings + p.depositUsd * dailyRate / 24;
          return { ...p, earnings: +newEarnings.toFixed(4), currentValue: +(p.depositUsd + newEarnings).toFixed(4) };
        })
      }));
    }
  };
}

export const staking = createStakingStore();
export const totalTvl = derived(staking, $s => Object.values($s.apyData).reduce((sum, a) => sum + a.tvl, 0));
export const totalPositionValue = derived(staking, $s => $s.positions.reduce((sum, p) => sum + p.currentValue, 0));
export const totalTickets = derived(staking, $s => $s.positions.reduce((sum, p) => sum + p.tickets, 0));
