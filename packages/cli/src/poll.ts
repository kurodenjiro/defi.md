import { createPublicClient, http, formatEther, parseEther } from 'viem';
import { celo, celoAlfajores, base, baseSepolia } from 'viem/chains';
import chalk from 'chalk';
import ora from 'ora';

const CHAIN_MAP: Record<string, ReturnType<typeof celo.extend>> = {
  celo:         celo,
  alfajores:    celoAlfajores,
  base:         base,
  base_sepolia: baseSepolia,
};

/**
 * Polls the chain every 5 seconds until the address has sufficient balance.
 * Shows a live spinner with current balance.
 */
export async function pollForDeposit(
  address: `0x${string}`,
  chain: string,
  requiredEth: string,
  timeoutMs = 10 * 60 * 1000  // 10 minute timeout
): Promise<boolean> {
  const viemChain = CHAIN_MAP[chain];
  if (!viemChain) {
    throw new Error(`Unsupported chain for polling: ${chain}. Supported: ${Object.keys(CHAIN_MAP).join(', ')}`);
  }

  const client = createPublicClient({
    chain: viemChain,
    transport: http(),
  });

  const required = parseEther(requiredEth);
  const spinner = ora({
    text: chalk.cyan('Waiting for deposit...'),
    color: 'cyan',
  }).start();

  const startTime = Date.now();

  return new Promise((resolve) => {
    const interval = setInterval(async () => {
      try {
        const balance = await client.getBalance({ address });
        const balanceEth = parseFloat(formatEther(balance)).toFixed(4);
        spinner.text = chalk.cyan(`Waiting for deposit... Balance: ${balanceEth} (need ${requiredEth})`);

        if (balance >= required) {
          clearInterval(interval);
          spinner.succeed(chalk.green(`✓ Deposit received! Balance: ${balanceEth}`));
          resolve(true);
          return;
        }
      } catch {
        spinner.text = chalk.yellow('Checking balance... (RPC connection issue, retrying)');
      }

      if (Date.now() - startTime > timeoutMs) {
        clearInterval(interval);
        spinner.fail(chalk.red('Timeout: No deposit received within 10 minutes.'));
        resolve(false);
      }
    }, 5000);
  });
}

/**
 * Gets the current native token balance of an address on a given chain.
 */
export async function getBalance(
  address: `0x${string}`,
  chain: string
): Promise<bigint> {
  const viemChain = CHAIN_MAP[chain];
  if (!viemChain) return 0n;

  const client = createPublicClient({
    chain: viemChain,
    transport: http(),
  });

  return client.getBalance({ address });
}
