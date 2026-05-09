/**
 * Solana RPC Service
 * Provides balance reads, vault state, and transaction building for Solana.
 */

import type { Chain } from '../stores/wallet';

const HELIUS_RPC = import.meta.env?.VITE_HELIUS_RPC
  ?? 'https://api.mainnet-beta.solana.com';
const HELIUS_DEVNET_RPC = import.meta.env?.VITE_HELIUS_DEVNET_RPC
  ?? 'https://api.devnet.solana.com';

export interface VaultState {
  totalDeposits: number;
  totalShares: number;
  currentApy: number;
  rewardsPerSecond: number;
}

export interface SolanaBalance {
  sol: number;
  usdc: number;
  stLuck: number;
}

/**
 * Get Solana RPC URL for the given cluster
 */
export function getRpcUrl(cluster: 'mainnet' | 'devnet' = 'mainnet'): string {
  return cluster === 'devnet' ? HELIUS_DEVNET_RPC : HELIUS_RPC;
}

/**
 * Make a JSON-RPC call to the Solana cluster
 */
async function rpcCall(method: string, params: unknown[], cluster: 'mainnet' | 'devnet' = 'mainnet') {
  const url = getRpcUrl(cluster);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method,
      params
    })
  });
  const data = await res.json();
  if (data.error) throw new Error(`Solana RPC error: ${data.error.message}`);
  return data.result;
}

/**
 * Get native SOL balance for a public key
 */
export async function getBalance(pubkey: string, cluster: 'mainnet' | 'devnet' = 'mainnet'): Promise<number> {
  const result = await rpcCall('getBalance', [pubkey], cluster);
  return (result?.value ?? 0) / 1e9; // Convert lamports to SOL
}

/**
 * Get SPL token balance for a given mint
 */
export async function getSplBalance(
  pubkey: string,
  mintAddress: string,
  cluster: 'mainnet' | 'devnet' = 'mainnet'
): Promise<number> {
  try {
    const result = await rpcCall('getTokenAccountsByOwner', [
      pubkey,
      { mint: mintAddress },
      { encoding: 'jsonParsed' }
    ], cluster);

    const accounts = result?.value ?? [];
    if (accounts.length === 0) return 0;

    const info = accounts[0]?.account?.data?.parsed?.info;
    return info?.tokenAmount?.uiAmount ?? 0;
  } catch {
    return 0;
  }
}

/**
 * Read vault PDA account data to get vault state
 * This reads the on-chain account for a deployed Anchor program
 */
export async function getVaultState(
  programId: string,
  cluster: 'mainnet' | 'devnet' = 'mainnet'
): Promise<VaultState | null> {
  try {
    // Read the vault state PDA account
    const result = await rpcCall('getAccountInfo', [
      programId,
      { encoding: 'base64' }
    ], cluster);

    if (!result?.value) return null;

    // Parse account data — structure depends on the Anchor program IDL
    // For now, return a placeholder that will be replaced once contract is deployed
    return {
      totalDeposits: 0,
      totalShares: 0,
      currentApy: 0,
      rewardsPerSecond: 0
    };
  } catch {
    return null;
  }
}

/**
 * Compute staking APY from on-chain vault state
 * APY = (rewardsPerSecond * 31536000) / totalDeposits * 100
 */
export function computeApy(state: VaultState): number {
  if (state.totalDeposits === 0) return 0;
  const annualRewards = state.rewardsPerSecond * 31_536_000;
  return (annualRewards / state.totalDeposits) * 100;
}

/**
 * Get the health/slot of the Solana cluster
 */
export async function getSlot(cluster: 'mainnet' | 'devnet' = 'mainnet'): Promise<number> {
  const result = await rpcCall('getSlot', [], cluster);
  return result as number;
}

/**
 * Get recent blockhash for transaction building
 */
export async function getRecentBlockhash(cluster: 'mainnet' | 'devnet' = 'mainnet'): Promise<string> {
  const result = await rpcCall('getLatestBlockhash', [{ commitment: 'finalized' }], cluster);
  return result?.value?.blockhash ?? '';
}
