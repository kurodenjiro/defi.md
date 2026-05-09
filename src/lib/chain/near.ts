/**
 * NEAR RPC Service
 * Provides balance reads, contract state, and function calls for NEAR Protocol.
 */

const NEAR_RPC_MAINNET = 'https://rpc.mainnet.near.org';
const NEAR_RPC_TESTNET = 'https://rpc.testnet.near.org';

export interface NearVaultState {
  total_deposits: string;
  total_shares: string;
  apy_bps: number;        // APY in basis points
  total_rewards: string;
}

export interface NearBalance {
  near: number;
  tokens: Record<string, number>;
}

/**
 * Get NEAR RPC URL
 */
export function getRpcUrl(network: 'mainnet' | 'testnet' = 'mainnet'): string {
  return network === 'testnet' ? NEAR_RPC_TESTNET : NEAR_RPC_MAINNET;
}

/**
 * Make a JSON-RPC call to the NEAR cluster
 */
async function rpcCall(method: string, params: Record<string, unknown>, network: 'mainnet' | 'testnet' = 'mainnet') {
  const url = getRpcUrl(network);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 'dontcare',
      method,
      params
    })
  });
  const data = await res.json();
  if (data.error) throw new Error(`NEAR RPC error: ${data.error.message ?? JSON.stringify(data.error)}`);
  return data.result;
}

/**
 * Get native NEAR balance for an account
 */
export async function getBalance(accountId: string, network: 'mainnet' | 'testnet' = 'mainnet'): Promise<number> {
  try {
    const result = await rpcCall('query', {
      request_type: 'view_account',
      finality: 'final',
      account_id: accountId
    }, network);
    // NEAR balance is in yoctoNEAR (1e24)
    const yocto = BigInt(result?.amount ?? '0');
    return Number(yocto / BigInt(1e18)) / 1e6; // approximate conversion
  } catch {
    return 0;
  }
}

/**
 * Get NEP-141 fungible token balance
 */
export async function getFtBalance(
  accountId: string,
  tokenContractId: string,
  network: 'mainnet' | 'testnet' = 'mainnet'
): Promise<number> {
  try {
    const result = await viewMethod(tokenContractId, 'ft_balance_of', { account_id: accountId }, network);
    return Number(result) / 1e18; // Assumes 18 decimals, adjust per token
  } catch {
    return 0;
  }
}

/**
 * Call a view method on a NEAR contract (no gas, no signing)
 */
export async function viewMethod(
  contractId: string,
  methodName: string,
  args: Record<string, unknown> = {},
  network: 'mainnet' | 'testnet' = 'mainnet'
): Promise<unknown> {
  const argsBase64 = btoa(JSON.stringify(args));
  const result = await rpcCall('query', {
    request_type: 'call_function',
    finality: 'final',
    account_id: contractId,
    method_name: methodName,
    args_base64: argsBase64
  }, network);

  // Decode result bytes to string
  const bytes = result?.result ?? [];
  const decoded = new TextDecoder().decode(new Uint8Array(bytes));
  try {
    return JSON.parse(decoded);
  } catch {
    return decoded;
  }
}

/**
 * Read vault state from a deployed NEAR DeFi contract
 */
export async function getVaultState(
  contractId: string,
  network: 'mainnet' | 'testnet' = 'mainnet'
): Promise<NearVaultState | null> {
  try {
    const state = await viewMethod(contractId, 'get_vault_state', {}, network) as NearVaultState;
    return state;
  } catch {
    return null;
  }
}

/**
 * Get staking APY from a NEAR DeFi contract
 */
export async function getStakingApy(
  contractId: string,
  network: 'mainnet' | 'testnet' = 'mainnet'
): Promise<number> {
  try {
    const state = await getVaultState(contractId, network);
    if (!state) return 0;
    return state.apy_bps / 100; // Convert basis points to percentage
  } catch {
    return 0;
  }
}

/**
 * Get block height for health checks
 */
export async function getBlockHeight(network: 'mainnet' | 'testnet' = 'mainnet'): Promise<number> {
  const result = await rpcCall('status', {}, network);
  return result?.sync_info?.latest_block_height ?? 0;
}
