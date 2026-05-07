import { writable, derived, get } from 'svelte/store';
import type { Chain } from './wallet';

export interface ApyData {
  chain: Chain;
  lendingApy: number;
  rewardApy: number;
  lotteryApy: number;
  totalApy: number;
  tvl: number;
  jackpotSize: number;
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
  lotteryCountdown: number; // seconds
  nextDrawDate: Date;
}

const CHAINS: Chain[] = ['celo', 'base', 'near'];

function nextWeeklyDraw(): Date {
  const now = new Date();
  const next = new Date(now);
  next.setDate(now.getDate() + (7 - now.getDay()));
  next.setHours(20, 0, 0, 0);
  return next;
}

function initialApy(): Record<Chain, ApyData> {
  return {
    celo: { chain: 'celo', lendingApy: 5.2, rewardApy: 8.4, lotteryApy: 2.1, totalApy: 15.7, tvl: 4280000, jackpotSize: 12450, activeUsers: 1823 },
    base: { chain: 'base', lendingApy: 4.8, rewardApy: 6.9, lotteryApy: 1.8, totalApy: 13.5, tvl: 1920000, jackpotSize: 7200, activeUsers: 892 },
    near: { chain: 'near', lendingApy: 6.1, rewardApy: 7.2, lotteryApy: 2.4, totalApy: 15.7, tvl: 890000, jackpotSize: 4100, activeUsers: 341 }
  };
}

function createStakingStore() {
  const nextDraw = nextWeeklyDraw();
  const { subscribe, set, update } = writable<StakingState>({
    positions: [],
    apyData: initialApy(),
    loading: false,
    error: null,
    lotteryCountdown: Math.floor((nextDraw.getTime() - Date.now()) / 1000),
    nextDrawDate: nextDraw
  });

  let countdownInterval: ReturnType<typeof setInterval> | null = null;

  function startCountdown() {
    if (countdownInterval) return;
    countdownInterval = setInterval(() => {
      update(s => {
        const remaining = Math.max(0, Math.floor((s.nextDrawDate.getTime() - Date.now()) / 1000));
        return { ...s, lotteryCountdown: remaining };
      });
    }, 1000);
  }

  function simulateApyFluctuation() {
    setInterval(() => {
      update(s => {
        const updated = { ...s.apyData };
        for (const chain of CHAINS) {
          const base = updated[chain];
          updated[chain] = {
            ...base,
            lendingApy: +(base.lendingApy + (Math.random() - 0.5) * 0.1).toFixed(2),
            rewardApy: +(base.rewardApy + (Math.random() - 0.5) * 0.15).toFixed(2),
            lotteryApy: +(base.lotteryApy + (Math.random() - 0.5) * 0.05).toFixed(2),
            totalApy: +(base.totalApy + (Math.random() - 0.5) * 0.2).toFixed(2),
            tvl: +(base.tvl + (Math.random() - 0.45) * 10000).toFixed(0),
            jackpotSize: +(base.jackpotSize + (Math.random() - 0.4) * 50).toFixed(2)
          };
        }
        return { ...s, apyData: updated };
      });
    }, 5000);
  }

  return {
    subscribe,
    init: () => {
      startCountdown();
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
          const apy = s.apyData[p.chain].totalApy / 100;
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
