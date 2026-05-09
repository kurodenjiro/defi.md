import { execSync } from 'child_process';
import chalk from 'chalk';
import ora from 'ora';
import fs from 'fs-extra';
import path from 'path';
import type { GeneratedContract } from './codegen.js';

// Solana RPC endpoints (Helius for enhanced RPC)
const SOLANA_RPC: Record<string, string> = {
  solana:         process.env.HELIUS_RPC ?? 'https://api.mainnet-beta.solana.com',
  solana_devnet:  process.env.HELIUS_DEVNET_RPC ?? 'https://api.devnet.solana.com',
  solana_testnet: 'https://api.testnet.solana.com',
};

// NEAR RPC endpoints
const NEAR_RPC: Record<string, string> = {
  near:         'https://rpc.mainnet.near.org',
  near_testnet: 'https://rpc.testnet.near.org',
};

export interface DeployResult {
  contractName: string;
  address: string;
  txHash: string;
  chain: string;
  explorerUrl: string;
}

const EXPLORER_MAP: Record<string, string> = {
  // Solana
  solana:         'https://solscan.io/account',
  solana_devnet:  'https://solscan.io/account',
  solana_testnet: 'https://solscan.io/account',
  // NEAR
  near:           'https://nearblocks.io/address',
  near_testnet:   'https://testnet.nearblocks.io/address',
};

/**
 * Compiles contracts using Anchor (Solana) or cargo (NEAR).
 */
export async function compileContracts(contractsDir: string, chain: string): Promise<boolean> {
  const isSolana = chain.includes('solana');
  const isNear = chain.includes('near');
  const tool = isSolana ? 'Anchor' : isNear ? 'cargo (NEAR)' : 'Unknown';
  const spinner = ora(`Compiling ${tool} project...`).start();

  try {
    if (isSolana) {
      execSync('anchor build', { cwd: contractsDir, stdio: 'pipe' });
    } else if (isNear) {
      execSync('cargo build --target wasm32-unknown-unknown --release', { cwd: contractsDir, stdio: 'pipe' });
    }
    spinner.succeed(chalk.green(`${tool} project compiled successfully`));
    return true;
  } catch {
    const link = isSolana ? 'https://www.anchor-lang.com/' : 'https://doc.rust-lang.org/cargo/getting-started/installation.html';
    spinner.warn(chalk.yellow(`${tool} not found or build failed. Install: ${link}`));
    return false;
  }
}

/**
 * Deploys a Solana program using the funded keypair.
 */
async function deploySolanaProgram(
  contractsDir: string,
  privateKey: string,
  chain: string
): Promise<DeployResult[]> {
  const spinner = ora('Deploying Solana program via Anchor...').start();
  try {
    const keypairPath = path.join(contractsDir, 'deploy-key.json');
    const secret = Uint8Array.from(Buffer.from(privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey, 'hex'));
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
                        output.match(/Deploying program "[^"]+"\.\.\.Program Id: (\w+)/);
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
      address: progId,
      txHash: '',
      chain,
      explorerUrl: solscanUrl,
    }];
  } catch (err) {
    spinner.fail(chalk.red(`Solana deployment failed: ${(err as Error).message}`));
    return [];
  }
}

/**
 * Deploys a NEAR smart contract via near-cli-rs.
 */
async function deployNearContract(
  contractsDir: string,
  accountId: string,
  chain: string
): Promise<DeployResult[]> {
  const spinner = ora(`Deploying NEAR contract to ${accountId}...`).start();
  try {
    const network = chain.includes('testnet') ? 'testnet' : 'mainnet';

    // Build WASM
    execSync('cargo build --target wasm32-unknown-unknown --release', {
      cwd: contractsDir,
      stdio: 'pipe'
    });

    // Find the wasm file
    const targetDir = path.join(contractsDir, 'target', 'wasm32-unknown-unknown', 'release');
    const wasmFiles = (await fs.readdir(targetDir)).filter(f => f.endsWith('.wasm'));
    if (wasmFiles.length === 0) {
      throw new Error('No .wasm file found after build');
    }
    const wasmPath = path.join(targetDir, wasmFiles[0]);

    // Deploy via near-cli-rs
    execSync(
      `near contract deploy ${accountId} use-file ${wasmPath} without-init-call network-config ${network}`,
      { cwd: contractsDir, stdio: 'pipe' }
    );

    const explorerBase = EXPLORER_MAP[chain] ?? EXPLORER_MAP['near'];
    const explorerUrl = `${explorerBase}/${accountId}`;

    spinner.succeed(chalk.green(`NEAR contract deployed to ${accountId}`));
    console.log(chalk.gray(`  Explorer: ${explorerUrl}`));

    return [{
      contractName: 'NEAR Contract',
      address: accountId,
      txHash: '',
      chain,
      explorerUrl,
    }];
  } catch (err) {
    spinner.fail(chalk.red(`NEAR deployment failed: ${(err as Error).message}`));
    return [];
  }
}

/**
 * Main deployment entrypoint.
 */
export async function deployContracts(
  contracts: GeneratedContract[],
  contractsDir: string,
  privateKeyOrAccountId: string,
  chain: string
): Promise<DeployResult[]> {
  if (chain.includes('solana')) {
    return deploySolanaProgram(contractsDir, privateKeyOrAccountId, chain);
  }

  if (chain.includes('near')) {
    return deployNearContract(contractsDir, privateKeyOrAccountId, chain);
  }

  throw new Error(`Unsupported chain: ${chain}. Only 'solana' and 'near' are supported.`);
}
