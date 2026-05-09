import { execSync } from 'child_process';
import chalk from 'chalk';
import ora from 'ora';
import type { DeployResult } from './deploy.js';

// Solana on-chain registry program IDs (Anchor PDA-based)
const SOLANA_REGISTRY_PROGRAM: Record<string, string> = {
  solana:         '11111111111111111111111111111111', // placeholder — deploy & update
  solana_devnet:  '11111111111111111111111111111111', // placeholder — deploy & update
};

// NEAR on-chain registry contract
const NEAR_REGISTRY_CONTRACT: Record<string, string> = {
  near:           'defimd-registry.near',     // placeholder — deploy & update
  near_testnet:   'defimd-registry.testnet',  // placeholder — deploy & update
};

/**
 * Registers a deployment in the on-chain DefiMdRegistry.
 * For Solana: Uses Anchor PDA registry program.
 * For NEAR: Uses near-cli-rs to call the registry contract.
 */
export async function registerDeployment(
  deployResults: DeployResult[],
  specHash: string,
  specUri: string,
  chain: string,
  privateKeyOrAccountId: string,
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

  // ── NEAR path ────────────────────────────────────────────────────────────
  if (chain.startsWith('near')) {
    const registryContract = NEAR_REGISTRY_CONTRACT[chain];
    if (!registryContract || registryContract.includes('placeholder')) {
      console.log(chalk.yellow('\n  ⚠  NEAR registry contract not deployed yet.'));
      console.log(chalk.gray('     Deployment info saved locally only.\n'));
      return;
    }
    const spinner = ora('Registering deployment in NEAR DefiMdRegistry...').start();
    try {
      const vaultAddr = deployResults[0]?.address ?? 'unknown';
      const network = chain.includes('testnet') ? 'testnet' : 'mainnet';
      const metaStr = JSON.stringify({ specHash, specUri, vault: vaultAddr, ...metadata });
      execSync(
        `near contract call-function as-transaction ${registryContract} register json-args '{"spec_hash":"${specHash}","vault":"${vaultAddr}","metadata":"${metaStr}"}' prepaid-gas '30 Tgas' attached-deposit '0 NEAR' sign-as ${privateKeyOrAccountId} network-config ${network}`,
        { stdio: 'pipe' }
      );
      spinner.succeed(chalk.green('Registered in NEAR DefiMdRegistry'));
    } catch (err) {
      spinner.fail(chalk.red(`NEAR registry call failed: ${(err as Error).message}`));
    }
    return;
  }

  console.log(chalk.yellow(`\n  ⚠  Unsupported chain for registry: ${chain}\n`));
}
