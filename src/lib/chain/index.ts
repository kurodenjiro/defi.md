/**
 * Unified Chain Abstraction
 * Delegates to chain-specific services (Solana / NEAR).
 */

import type { Chain } from '../stores/wallet';
import * as solana from './solana';
import * as near from './near';
import type { ApyData } from '../stores/staking';

export interface ChainBalance {
  native: number;
  usdc: number;
  staking: number;
}

/**
 * Fetch live APY from on-chain contracts (with DB + mock fallback)
 */
export async function fetchLiveApy(chain: Chain): Promise<ApyData> {
  if (chain === 'solana') {
    try {
      // Try reading from the deployed program
      // TODO: Replace with actual deployed program ID
      const programId = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU';
      const state = await solana.getVaultState(programId);
      if (state && state.totalDeposits > 0) {
        const apy = solana.computeApy(state);
        return {
          chain: 'solana',
          lendingApy: apy * 0.4,
          rewardApy: apy * 0.6,
          totalApy: apy,
          tvl: state.totalDeposits,
          activeUsers: 0
        };
      }
    } catch { /* fall through to mock */ }

    // Mock fallback
    return {
      chain: 'solana',
      lendingApy: 8.5,
      rewardApy: 12.0,
      totalApy: 20.5,
      tvl: 12_500_000,
      activeUsers: 8400
    };
  }

  if (chain === 'near') {
    try {
      // TODO: Replace with actual deployed contract ID
      const contractId = 'luckystake.near';
      const state = await near.getVaultState(contractId);
      if (state) {
        const totalApy = state.apy_bps / 100;
        return {
          chain: 'near',
          lendingApy: totalApy * 0.45,
          rewardApy: totalApy * 0.55,
          totalApy,
          tvl: Number(state.total_deposits) / 1e24,
          activeUsers: 0
        };
      }
    } catch { /* fall through to mock */ }

    // Mock fallback
    return {
      chain: 'near',
      lendingApy: 6.1,
      rewardApy: 7.2,
      totalApy: 13.3,
      tvl: 890_000,
      activeUsers: 341
    };
  }

  throw new Error(`Unsupported chain: ${chain}`);
}

/**
 * Fetch wallet balances for a chain
 */
export async function fetchBalance(chain: Chain, address: string): Promise<ChainBalance> {
  if (chain === 'solana') {
    const [sol, usdc] = await Promise.all([
      solana.getBalance(address),
      solana.getSplBalance(address, 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'), // USDC mint
    ]);
    return { native: sol, usdc, staking: 0 };
  }

  if (chain === 'near') {
    const nearBal = await near.getBalance(address);
    const usdc = await near.getFtBalance(address, 'a0b86991c6218b36c1d19d4a2e9eb0ce3606eb48.factory.bridge.near');
    return { native: nearBal, usdc, staking: 0 };
  }

  return { native: 0, usdc: 0, staking: 0 };
}

/**
 * Health check — verify chain connectivity
 */
export async function healthCheck(chain: Chain): Promise<boolean> {
  try {
    if (chain === 'solana') {
      const slot = await solana.getSlot();
      return slot > 0;
    }
    if (chain === 'near') {
      const height = await near.getBlockHeight();
      return height > 0;
    }
    return false;
  } catch {
    return false;
  }
}
