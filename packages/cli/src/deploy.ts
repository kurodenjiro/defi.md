import {
  createWalletClient,
  createPublicClient,
  http,
  encodeDeployData,
  parseAbi,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { celo, celoAlfajores, base, baseSepolia } from 'viem/chains';
import { execSync } from 'child_process';
import chalk from 'chalk';
import ora from 'ora';
import fs from 'fs-extra';
import path from 'path';
import type { GeneratedContract } from './codegen.js';

const CHAIN_MAP: Record<string, ReturnType<typeof celo.extend>> = {
  celo:         celo,
  alfajores:    celoAlfajores,
  base:         base,
  base_sepolia: baseSepolia,
};

// Solana RPC endpoints (override with HELIUS_API_KEY for enhanced RPC)
const SOLANA_RPC: Record<string, string> = {
  solana:         process.env.HELIUS_RPC ?? 'https://api.mainnet-beta.solana.com',
  solana_devnet:  process.env.HELIUS_DEVNET_RPC ?? 'https://api.devnet.solana.com',
  solana_testnet: 'https://api.testnet.solana.com',
};

export interface DeployResult {
  contractName: string;
  address: `0x${string}`;
  txHash: `0x${string}`;
  chain: string;
  explorerUrl: string;
}

const EXPLORER_MAP: Record<string, string> = {
  // EVM
  celo:           'https://celoscan.io/address',
  alfajores:      'https://alfajores.celoscan.io/address',
  base:           'https://basescan.org/address',
  base_sepolia:   'https://sepolia.basescan.org/address',
  // Solana
  solana:         'https://solscan.io/account',
  solana_devnet:  'https://solscan.io/account',
  solana_testnet: 'https://solscan.io/account',
};

/**
 * Compiles contracts using Foundry (EVM) or Anchor (Solana).
 */
export async function compileContracts(contractsDir: string, isSolana: boolean): Promise<boolean> {
  const spinner = ora(`Compiling ${isSolana ? 'Anchor' : 'Foundry'} project...`).start();
  try {
    const cmd = isSolana ? 'anchor build' : 'forge build';
    execSync(cmd, { cwd: contractsDir, stdio: 'pipe' });
    spinner.succeed(chalk.green('Project compiled successfully'));
    return true;
  } catch {
    const tool = isSolana ? 'Anchor' : 'Foundry';
    const link = isSolana ? 'https://www.anchor-lang.com/' : 'https://getfoundry.sh';
    spinner.warn(chalk.yellow(`${tool} not found or build failed. Install: ${link}`));
    return false;
  }
}

/**
 * Deploys a Solana program using the funded keypair.
 */
async function deploySolanaProgram(
  contractsDir: string,
  privateKey: `0x${string}`,
  chain: string
): Promise<DeployResult[]> {
  const spinner = ora('Deploying Solana program...').start();
  try {
    const keypairPath = path.join(contractsDir, 'deploy-key.json');
    const secret = Uint8Array.from(Buffer.from(privateKey.slice(2), 'hex'));
    await fs.writeJson(keypairPath, Array.from(secret));

    const rpcUrl = SOLANA_RPC[chain] ?? SOLANA_RPC['solana_devnet'];
    const cluster = chain.includes('devnet') ? 'devnet'
      : chain.includes('testnet') ? 'testnet'
      : 'mainnet-beta';

    execSync('anchor build', { cwd: contractsDir, stdio: 'pipe' });
    const output = execSync(
      `anchor deploy --provider.cluster ${rpcUrl} --provider.wallet ${keypairPath}`,
      { cwd: contractsDir, stdio: 'pipe' }
    ).toString();

    // Extract Program ID
    const progIdMatch = output.match(/Program Id:\s*(\w+)/) ||
                        output.match(/Deploying program "[^"]+"\.\.\. Program Id: (\w+)/);
    const progId = progIdMatch ? progIdMatch[1] : 'unknown';

    const clusterParam = cluster !== 'mainnet-beta' ? `?cluster=${cluster}` : '';
    const solscanUrl   = `https://solscan.io/account/${progId}${clusterParam}`;
    const solanafmUrl  = `https://solana.fm/address/${progId}${cluster !== 'mainnet-beta' ? `?cluster=${cluster}-solana` : ''}`;

    // Clean up keypair
    await fs.remove(keypairPath);

    spinner.succeed(chalk.green(`Solana program deployed: ${progId}`));
    console.log(chalk.gray(`  Solscan:  ${solscanUrl}`));
    console.log(chalk.gray(`  SolanaFM: ${solanafmUrl}`));

    return [{
      contractName: 'Main Program',
      address: progId as `0x${string}`,
      txHash: '0x',
      chain,
      explorerUrl: solscanUrl,
    }];
  } catch (err) {
    spinner.fail(chalk.red(`Solana deployment failed: ${(err as Error).message}`));
    return [];
  }
}

/**
 * Main deployment entrypoint.
 */
export async function deployContracts(
  contracts: GeneratedContract[],
  contractsDir: string,
  privateKey: `0x${string}`,
  chain: string
): Promise<DeployResult[]> {
  const isSolana = chain.includes('solana');
  
  if (isSolana) {
    return deploySolanaProgram(contractsDir, privateKey, chain);
  }

  const viemChain = CHAIN_MAP[chain];
  if (!viemChain) throw new Error(`Unsupported chain: ${chain}`);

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

  const results: DeployResult[] = [];
  const explorerBase = EXPLORER_MAP[chain] ?? '';

  // Try forge script first...
  const deployScript = contracts.find(c => c.type === 'deploy');
  if (deployScript) {
    const spinner = ora('Deploying via forge script...').start();
    try {
      const rpcUrl = (viemChain as { rpcUrls?: { default?: { http?: string[] } } })
        .rpcUrls?.default?.http?.[0] ?? '';
      execSync(
        `forge script script/${deployScript.filename} --rpc-url ${rpcUrl} --private-key ${privateKey} --broadcast`,
        { cwd: contractsDir, stdio: 'pipe' }
      );
      spinner.succeed(chalk.green('Deployed via forge script'));

      // Parse broadcast outputs
      const broadcastDir = path.join(contractsDir, 'broadcast');
      if (await fs.pathExists(broadcastDir)) {
        const runFiles = await fs.readdir(broadcastDir).catch(() => []);
        for (const file of runFiles) {
          if (file.endsWith('.json')) {
            const data = await fs.readJson(path.join(broadcastDir, file)).catch(() => null);
            if (data?.transactions) {
              for (const tx of data.transactions) {
                if (tx.contractAddress) {
                  results.push({
                    contractName: tx.contractName ?? file,
                    address: tx.contractAddress,
                    txHash: tx.hash ?? '0x',
                    chain,
                    explorerUrl: `${explorerBase}/${tx.contractAddress}`,
                  });
                }
              }
            }
          }
        }
      }
      return results;
    } catch {
      spinner.warn('forge script failed, attempting manual deployment...');
    }
  }

  // Manual deploy fallback: look for compiled artifacts
  const outDir = path.join(contractsDir, 'out');
  const vaultContracts = contracts.filter(c => c.type === 'vault' || c.type === 'strategy');

  for (const contract of vaultContracts) {
    const contractName = contract.filename.replace('.sol', '');
    const artifactPath = path.join(outDir, contract.filename, `${contractName}.json`);
    const spinner = ora(`Deploying ${contractName}...`).start();

    try {
      const artifact = await fs.readJson(artifactPath);
      const bytecode: `0x${string}` = artifact.bytecode?.object ?? '0x';
      const abi = artifact.abi ?? [];

      if (bytecode === '0x' || bytecode.length < 4) {
        spinner.warn(`No bytecode found for ${contractName}, skipping`);
        continue;
      }

      const hash = await walletClient.deployContract({
        abi: parseAbi(abi),
        bytecode,
        args: [],
      });

      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      const address = receipt.contractAddress ?? '0x0';

      spinner.succeed(chalk.green(`${contractName} deployed at ${address}`));
      results.push({
        contractName,
        address: address as `0x${string}`,
        txHash: hash,
        chain,
        explorerUrl: `${explorerBase}/${address}`,
      });
    } catch (err) {
      spinner.fail(chalk.red(`Failed to deploy ${contractName}: ${(err as Error).message}`));
    }
  }

  return results;
}
