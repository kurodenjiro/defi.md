#!/usr/bin/env node
import { select, confirm, input } from '@inquirer/prompts';
import chalk from 'chalk';
import ora from 'ora';
import path from 'path';
import fs from 'fs-extra';
import { parseDefiMd, hashSpec } from '../src/parse.js';
import { generateContracts, writeGeneratedContracts } from '../src/codegen.js';
import { createFundingWallet, showFundingQR, estimateGasRequired } from '../src/qr.js';
import { pollForDeposit } from '../src/poll.js';
import { compileContracts, deployContracts } from '../src/deploy.js';
import { registerDeployment } from '../src/registry.js';

const VERSION = '0.1.0';

async function main() {
  // ── Banner ───────────────────────────────────────────────────────────────
  console.log('\n' + chalk.bold.green('  ██████╗ ███████╗███████╗██╗    ███╗   ███╗██████╗ '));
  console.log(chalk.bold.green('  ██╔══██╗██╔════╝██╔════╝██║    ████╗ ████║██╔══██╗'));
  console.log(chalk.bold.green('  ██║  ██║█████╗  █████╗  ██║    ██╔████╔██║██║  ██║'));
  console.log(chalk.bold.green('  ██║  ██║██╔══╝  ██╔══╝  ██║    ██║╚██╔╝██║██║  ██║'));
  console.log(chalk.bold.green('  ██████╔╝███████╗██║     ██║    ██║ ╚═╝ ██║██████╔╝'));
  console.log(chalk.bold.green('  ╚═════╝ ╚══════╝╚═╝     ╚═╝    ╚═╝     ╚═╝╚═════╝ '));
  console.log(chalk.gray(`\n  Markdown-driven DeFi Protocol Deployment  v${VERSION}`));
  console.log(chalk.gray('  ─────────────────────────────────────────────────\n'));

  // ── Get .md file path ────────────────────────────────────────────────────
  const args = process.argv.slice(2);
  let mdFile = args[0];

  if (!mdFile) {
    mdFile = await input({
      message: 'Path to your .md specification file:',
      default: 'defi.md',
    });
  }

  const mdPath = path.resolve(process.cwd(), mdFile);
  if (!await fs.pathExists(mdPath)) {
    console.error(chalk.red(`\n  ✗ File not found: ${mdPath}\n`));
    process.exit(1);
  }

  // ── Parse spec ───────────────────────────────────────────────────────────
  const parseSpinner = ora('Parsing specification...').start();
  const spec = await parseDefiMd(mdPath);
  const specHash = await hashSpec(spec.rawContent ?? '');
  parseSpinner.succeed(chalk.green(`Parsed: ${spec.project?.name ?? 'Protocol'} v${spec.project?.version ?? '0.1.0'}`));

  console.log(chalk.gray(`\n  Project:  ${chalk.white(spec.project?.name)}`));
  console.log(chalk.gray(`  Symbol:   ${chalk.white(spec.project?.symbol)}`));
  console.log(chalk.gray(`  Chains:   ${chalk.white(spec.chains?.supported?.join(', '))}`));
  console.log(chalk.gray(`  Modules:  ${chalk.white(Object.entries(spec.modules ?? {}).filter(([,v]) => v.enabled).map(([k]) => k).join(', '))}`));
  console.log();

  // ── Get Gemini API key ───────────────────────────────────────────────────
  let apiKey = process.env.GEMINI_API_KEY ?? '';
  if (!apiKey) {
    apiKey = await input({
      message: 'Enter your Gemini API key (or set GEMINI_API_KEY env var):',
    });
  }

  // ── Generate contracts ───────────────────────────────────────────────────
  const genSpinner = ora('Generating smart contracts with AI...').start();
  let contracts;
  try {
    contracts = await generateContracts(spec, apiKey);
    genSpinner.succeed(chalk.green(`Generated ${contracts.length} contracts`));
  } catch (err) {
    genSpinner.fail(chalk.red('Contract generation failed: ' + (err as Error).message));
    process.exit(1);
  }

  // ── Write to /generated ──────────────────────────────────────────────────
  const outputDir = path.join(path.dirname(mdPath), 'generated');
  await writeGeneratedContracts(contracts, outputDir, spec);

  console.log(chalk.gray(`\n  Contracts written to: ${chalk.white(outputDir)}`));
  for (const c of contracts) {
    const folder = c.type === 'test' ? 'test' : c.type === 'deploy' ? 'script' : 'src';
    console.log(chalk.gray(`    ${folder}/${chalk.white(c.filename)}`));
  }
  console.log();

  // ── Deploy prompt ────────────────────────────────────────────────────────
  const shouldDeploy = await confirm({
    message: 'Deploy contracts now?',
    default: true,
  });

  if (!shouldDeploy) {
    console.log(chalk.cyan('\n  Contracts are ready in /generated. Deploy later with:'));
    console.log(chalk.white(`  cd ${outputDir} && forge script script/Deploy.s.sol --broadcast\n`));
    process.exit(0);
  }

  // ── Select chain ─────────────────────────────────────────────────────────
  const chainChoice = await select({
    message: 'Select network:',
    choices: [
      { name: '🧪 Solana Devnet (Testnet)',  value: 'solana_devnet' },
      { name: '🧪 Celo Alfajores (Testnet)',  value: 'alfajores' },
      { name: '🧪 Base Sepolia (Testnet)',    value: 'base_sepolia' },
      { name: '🟣 Solana Mainnet',            value: 'solana' },
      { name: '🌿 Celo Mainnet',              value: 'celo' },
      { name: '🔵 Base Mainnet',              value: 'base' },
    ],
  });

  // ── Funding QR ───────────────────────────────────────────────────────────
  const fundingWallet = createFundingWallet();
  const gasEst = estimateGasRequired(chainChoice);

  showFundingQR(fundingWallet.address, chainChoice, gasEst.amount, gasEst.token);

  const waitForFunds = await confirm({
    message: `Wait for deposit to arrive? (or press N if already deposited)`,
    default: true,
  });

  if (waitForFunds) {
    const received = await pollForDeposit(
      fundingWallet.address,
      chainChoice,
      gasEst.amount
    );
    if (!received) {
      console.log(chalk.red('\n  Timeout. Run again when funded.\n'));
      process.exit(1);
    }
  }

  // ── Hackathon Integration ───────────────────────────────────────────────
  let isHackathon = false;
  let hackathonTrack = '';
  if (chainChoice.includes('solana')) {
    isHackathon = await confirm({
      message: '🏷 Tag this as a Colosseum Solana Hackathon entry?',
      default: true,
    });
    if (isHackathon) {
      hackathonTrack = await select({
        message: 'Select hackathon track:',
        choices: [
          { name: '🏦 DeFi', value: 'DeFi' },
          { name: '🤖 AI Agents', value: 'AI' },
          { name: '📡 DePIN', value: 'DePIN' },
          { name: '📱 Consumer', value: 'Consumer' },
        ],
      });
    }
  }

  // ── Compile ──────────────────────────────────────────────────────────────
  await compileContracts(outputDir, chainChoice.includes('solana'));

  // ── Deploy ───────────────────────────────────────────────────────────────
  const deployResults = await deployContracts(
    contracts,
    outputDir,
    fundingWallet.privateKey,
    chainChoice
  );

  // ── Register in Registry ─────────────────────────────────────────────────
  await registerDeployment(
    deployResults,
    specHash,
    `ipfs://${specHash}`,  // placeholder until IPFS upload implemented
    chainChoice,
    fundingWallet.privateKey,
    { isHackathon, hackathonTrack }
  );

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log('\n' + chalk.bold.green('━'.repeat(60)));
  console.log(chalk.bold.green('  ✓ Deployment Complete!'));
  console.log(chalk.bold.green('━'.repeat(60)));
  for (const r of deployResults) {
    console.log(chalk.gray(`\n  ${chalk.white(r.contractName)}`));
    console.log(chalk.gray(`  Address: ${chalk.cyan(r.address)}`));
    console.log(chalk.gray(`  Tx:      ${chalk.gray(r.txHash)}`));
    console.log(chalk.gray(`  View:    ${chalk.blue(r.explorerUrl)}`));
  }
  console.log(chalk.bold.green('\n' + '━'.repeat(60) + '\n'));
}

main().catch(err => {
  console.error(chalk.red('\n  Error: ' + err.message + '\n'));
  process.exit(1);
});
