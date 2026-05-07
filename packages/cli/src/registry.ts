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
import type { DeployResult } from './deploy.js';

// Registry contract addresses (deployed once per chain)
const REGISTRY_ADDRESSES: Record<string, `0x${string}`> = {
  alfajores:    '0x0000000000000000000000000000000000000000', // deploy & update
  celo:         '0x0000000000000000000000000000000000000000',
  base_sepolia: '0x0000000000000000000000000000000000000000',
  base:         '0x0000000000000000000000000000000000000000',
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
 */
export async function registerDeployment(
  deployResults: DeployResult[],
  specHash: string,
  specUri: string,
  chain: string,
  privateKey: `0x${string}`,
  metadata: any = {}
): Promise<void> {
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
