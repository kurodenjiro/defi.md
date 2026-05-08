import {
  createWalletClient,
  createPublicClient,
  http,
  parseAbi,
  getContract,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { celo, celoAlfajores, base, baseSepolia } from 'viem/chains';
import chalk from 'chalk';
import ora from 'ora';
import { execSync } from 'child_process';
import type { DeployResult } from './deploy.js';

// EVM Registry contract addresses
const REGISTRY_ADDRESSES: Record<string, `0x${string}`> = {
  alfajores:    '0x0000000000000000000000000000000000000000',
  celo:         '0x0000000000000000000000000000000000000000',
  base_sepolia: '0x0000000000000000000000000000000000000000',
  base:         '0x0000000000000000000000000000000000000000',
};

// Solana on-chain registry program IDs (Anchor PDA-based)
const SOLANA_REGISTRY_PROGRAM: Record<string, string> = {
  solana:         '11111111111111111111111111111111', // placeholder — deploy & update
  solana_devnet:  '11111111111111111111111111111111', // placeholder — deploy & update
};

const REGISTRY_ABI = parseAbi([
  'function register(string specHash, string specUri, address vaultAddress, string chain, string metadata) external',
  'function getDeployments(address user) external view returns (bytes32[])',
  'event Registered(address indexed deployer, address indexed vault, string specHash, string chain)',
]);

const CHAIN_MAP: Record<string, ReturnType<typeof celo.extend>> = {
  celo:         celo,
  alfajores:    celoAlfajores,
  base:         base,
  base_sepolia: baseSepolia,
};

/**
 * Registers a deployment in the on-chain DefiMdRegistry.
 * For Solana chains, uses the Anchor PDA registry program.
 * For EVM chains, uses the viem-based registry contract.
 */
export async function registerDeployment(
  deployResults: DeployResult[],
  specHash: string,
  specUri: string,
  chain: string,
  privateKey: `0x${string}`,
  metadata: any = {}
): Promise<void> {
  // ── Solana path ──────────────────────────────────────────────────────────
  if (chain.startsWith('solana')) {
    const programId = SOLANA_REGISTRY_PROGRAM[chain];
    if (!programId || programId === '11111111111111111111111111111111') {
      console.log(chalk.yellow('\n  ⚠  Solana registry program not deployed yet.'));
      console.log(chalk.gray('     Deployment info saved locally only.'));
      console.log(chalk.gray(`     Deploy the Anchor registry program and update SOLANA_REGISTRY_PROGRAM['${chain}'].\n`));
      return;
    }
    const spinner = ora('Registering deployment in Solana DefiMdRegistry...').start();
    try {
      const vaultAddr = deployResults[0]?.address ?? 'unknown';
      const metaStr = JSON.stringify({ specHash, specUri, vault: vaultAddr, ...metadata });
      // Uses `defimd-registry` CLI helper (Anchor CPI wrapper — must be installed separately)
      execSync(
        `defimd-registry register --program ${programId} --chain ${chain} --meta '${metaStr}'`,
        { stdio: 'pipe' }
      );
      spinner.succeed(chalk.green('Registered in Solana DefiMdRegistry'));
    } catch (err) {
      spinner.fail(chalk.red(`Solana registry call failed: ${(err as Error).message}`));
    }
    return;
  }

  // ── EVM path ─────────────────────────────────────────────────────────────
  const registryAddress = REGISTRY_ADDRESSES[chain];
  if (!registryAddress || registryAddress === '0x0000000000000000000000000000000000000000') {
    console.log(chalk.yellow('\n  ⚠  Registry not deployed on this chain yet.'));

    console.log(chalk.gray('     Deployment info saved locally only.\n'));
    return;
  }

  const viemChain = CHAIN_MAP[chain];
  if (!viemChain) return;

  const account = privateKeyToAccount(privateKey);
  const walletClient = createWalletClient({
    account,
    chain: viemChain,
    transport: http(),
  });
  const publicClient = createPublicClient({
    chain: viemChain,
    transport: http(),
  });

  // Register the primary vault contract
  const vaultDeploy = deployResults[0];
  if (!vaultDeploy) return;

  const spinner = ora('Registering deployment in DefiMdRegistry...').start();

  try {
    const registry = getContract({
      address: registryAddress,
      abi: REGISTRY_ABI,
      client: walletClient,
    });

    const hash = await registry.write.register([
      specHash,
      specUri,
      vaultDeploy.address,
      chain,
      JSON.stringify(metadata),
    ]);

    await publicClient.waitForTransactionReceipt({ hash });
    spinner.succeed(chalk.green('Registered in DefiMdRegistry'));
    console.log(chalk.gray(`  TX: ${hash}`));
  } catch (err) {
    spinner.fail(chalk.red(`Registry call failed: ${(err as Error).message}`));
  }
}
