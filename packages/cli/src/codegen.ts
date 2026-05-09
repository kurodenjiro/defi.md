import type { DefiSpec } from './parse.js';
import fs from 'fs-extra';
import path from 'path';

export interface GeneratedContract {
  name: string;
  filename: string;
  content: string;
  type: 'vault' | 'strategy' | 'rewards' | 'automation' | 'test' | 'deploy';
}

const SYSTEM_PROMPT = `You are an expert blockchain engineer specialising in Solana (Anchor/Rust) and NEAR (Rust/near-sdk).

## Solana Rules (when chain includes 'solana')
- Use Anchor 0.30.1 with anchor_lang::prelude::*
- Receipt token: SPL Token-2022
- Use PDAs for all vault/state accounts: seeds = [b"vault", user.key().as_ref()]
- Include account validation: has_one, constraint, owner checks
- Generate: initialize, deposit, withdraw, process_rewards, claim_rewards instructions

### Solana DeFi Protocol CPI Reference
Protocol     | Crate                  | Purpose
-------------|------------------------|---------------------------
Jito         | jito_tip_distribution  | Liquid staking → JitoSOL, MEV tips
Marinade     | marinade_finance       | Liquid staking → mSOL, instant unstake
Kamino       | kamino_lending         | USDC/SOL lending (replaces Aave)
Marginfi     | marginfi               | Cross-margin lending (replaces Morpho)
Solend       | solend_sdk             | Fallback lending
Jupiter      | jupiter_cpi            | Token swaps, DCA, reward routing
Orca         | whirlpool              | Concentrated liquidity positions
Raydium      | raydium_amm            | AMM pools, yield farming
Drift        | drift_cpi              | Perps, leveraged yield, funding rates
Pyth         | pyth_sdk_solana        | SOL/USD, USDC/USD, JitoSOL/SOL feeds

### Cargo.toml (Solana)
anchor-lang = "0.30.1"
anchor-spl = { version = "0.30.1", features = ["token-2022"] }
spl-token-2022 = "3.0"
pyth-sdk-solana = "0.10.0"

## NEAR Rules (when chain = near)
- Generate Rust smart contracts for the NEAR Protocol using near-sdk.
- Use the IronClaw-compatible contract patterns for secure deployment.
- Implement standard NEAR NEP-141 token standards for deposits and receipts.
- Implement cross-contract calls (Promises) for DeFi integrations (e.g. Ref Finance for swaps, Burrow for lending).

Return ONLY valid JSON, no markdown fences:
{
  "contracts": [
    { "name": "ProgramName", "filename": "lib.rs", "type": "vault|strategy|rewards|automation|test|deploy", "content": "..." }
  ]
}`;


export async function generateContracts(
  spec: DefiSpec,
  nearAiKey: string,
  nearAiBaseUrl: string = 'https://private.near.ai',
  model: string = 'claude-3-5-sonnet-20241022'
): Promise<GeneratedContract[]> {
  const isSolana = spec.chains?.primary?.toLowerCase().includes('solana');
  const strat = spec.strategy as any;
  const solCtx = isSolana
    ? `\nLiquid Staking: ${(strat?.providers?.liquid_staking ?? ['jito','marinade']).join(', ')}\nLending:        ${(strat?.providers?.lending ?? ['kamino','marginfi']).join(', ')}\nDEX / Swaps:    ${(strat?.providers?.dex ?? ['jupiter','orca']).join(', ')}\nOracle:         ${(strat?.providers?.oracle ?? ['pyth']).join(', ')}\nAllocation:     Jito ${strat?.allocation?.jito ?? 60}% / Marinade ${strat?.allocation?.marinade ?? 40}%`
    : '';

  const isNear = spec.chains?.primary?.toLowerCase().includes('near');
  const userPrompt = `Generate ${isSolana ? 'Solana Anchor (Rust)' : isNear ? 'NEAR Protocol (Rust/near-sdk)' : 'Rust'} contracts for this DeFi protocol:

Project: ${spec.project?.name ?? 'Protocol'}
Symbol: ${spec.project?.symbol ?? 'PROT'}
Chain: ${spec.chains?.primary ?? 'solana'}
Vault: ${isSolana ? 'SPL Token-2022 / PDA' : isNear ? 'NEP-141' : 'Standard'}
Deposit: ${spec.tokens?.deposit?.map(t => t.symbol).join(', ') ?? 'SOL'}
Rewards: ${spec.tokens?.rewards?.map(t => t.symbol).join(', ') ?? 'LUCK'}${solCtx}

Modules:
${Object.entries(spec.modules ?? {})
  .filter(([, v]) => v.enabled)
  .map(([k]) => `- ${k}`)
  .join('\n')}

Spec:
\`\`\`yaml
${spec.rawContent?.slice(0, 3500) ?? ''}
\`\`\`

Generate:
1. ${isSolana ? 'lib.rs — vault PDA, initialize/deposit/withdraw/process_rewards/claim_rewards' : 'lib.rs (NEAR near-sdk) — Main contract logic'}
2. ${isSolana ? 'strategy.rs — CPI calls to Jito/Marinade/Kamino/Jupiter' : 'strategy.rs (NEAR) — Ref Finance/Burrow Cross-Contract Calls'}
3. ${isSolana ? 'rewards.rs — harvest yield, emit token' : 'rewards.rs (NEAR) — Yield harvesting'}
4. ${isSolana ? 'deploy.ts — Anchor deployment' : 'deploy.sh — near-cli-rs deployment script'}
5. ${isSolana ? 'tests/test.ts + Cargo.toml with all deps' : 'Cargo.toml (NEAR)'}`;

  // Call NEAR AI Inference (OpenAI-compatible endpoint via IronClaw)
  const response = await fetch(`${nearAiBaseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${nearAiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.1,
      max_tokens: 8000,
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`NEAR AI Inference error (${response.status}): ${errText}`);
  }

  const data = await response.json() as {
    choices: Array<{ message: { content: string } }>;
  };
  const text = data.choices[0].message.content;

  // Strip any markdown code fences if present
  const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

  try {
    const parsed = JSON.parse(jsonStr);
    return parsed.contracts as GeneratedContract[];
  } catch {
    // Fallback: extract JSON from response
    const match = jsonStr.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      return parsed.contracts as GeneratedContract[];
    }
    throw new Error('Failed to parse AI response as JSON. Try again.');
  }
}

export async function writeGeneratedContracts(
  contracts: GeneratedContract[],
  outputDir: string,
  spec: DefiSpec
): Promise<void> {
  const isSolana = spec.chains?.primary?.toLowerCase().includes('solana');
  const isNear = spec.chains?.primary?.toLowerCase().includes('near');
  await fs.ensureDir(outputDir);

  if (isSolana) {
    // Solana/Anchor Project Structure
    await fs.ensureDir(path.join(outputDir, 'programs', spec.project?.name?.toLowerCase() ?? 'protocol', 'src'));
    await fs.ensureDir(path.join(outputDir, 'tests'));
    await fs.ensureDir(path.join(outputDir, 'migrations'));

    const anchorToml = `[toolchain]
anchor_version = "0.30.1"
solana_version = "1.18.0"

[features]
resolution = true
skip-lint = false

[programs.localnet]
${spec.project?.name?.toLowerCase() ?? 'protocol'} = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"

[registry]
url = "https://api.apr.dev"

[provider]
cluster = "Localnet"
wallet = "~/.config/solana/id.json"

[scripts]
test = "yarn run ts-mocha -p ./tsconfig.json -t 1000000 tests/**/*.ts"
`;
    await fs.writeFile(path.join(outputDir, 'Anchor.toml'), anchorToml);
  } else if (isNear) {
    // NEAR Project Structure
    await fs.ensureDir(path.join(outputDir, 'src'));
    await fs.ensureDir(path.join(outputDir, 'tests'));
  } else {
    // Foundry fallback
    await fs.ensureDir(path.join(outputDir, 'src'));
    await fs.ensureDir(path.join(outputDir, 'test'));
    await fs.ensureDir(path.join(outputDir, 'script'));
  }

  // Write README
  const readme = `# ${spec.project?.name ?? 'Protocol'} — Generated ${isSolana ? 'Anchor' : isNear ? 'NEAR' : 'Foundry'} Project

Generated from \`defi.md\` specification by **DeFi.md CLI** via IronClaw AI.

## Deployment (${isSolana ? 'Solana' : isNear ? 'NEAR' : 'EVM'})

\`\`\`bash
${isSolana
  ? '# Install Anchor\navm use 0.30.1\n\n# Build\nanchor build\n\n# Deploy\nanchor deploy'
  : isNear
  ? '# Build\ncargo build --target wasm32-unknown-unknown --release\n\n# Deploy\nnear deploy <account> target/wasm32-unknown-unknown/release/*.wasm'
  : '# Install deps\nforge install OpenZeppelin/openzeppelin-contracts\n\n# Build\nforge build'}
\`\`\`
`;
  await fs.writeFile(path.join(outputDir, 'README.md'), readme);

  // Write each contract to appropriate folder
  for (const contract of contracts) {
    let dir = outputDir;
    if (isSolana) {
      if (contract.filename.endsWith('.rs')) {
        dir = path.join(outputDir, 'programs', spec.project?.name?.toLowerCase() ?? 'protocol', 'src');
      } else if (contract.filename.endsWith('.ts')) {
        dir = path.join(outputDir, 'tests');
      } else if (contract.filename === 'Cargo.toml') {
        dir = path.join(outputDir, 'programs', spec.project?.name?.toLowerCase() ?? 'protocol');
      }
    } else if (isNear) {
      if (contract.filename.endsWith('.rs')) {
        dir = path.join(outputDir, 'src');
      } else if (contract.filename === 'Cargo.toml') {
        dir = outputDir;
      } else if (contract.filename.endsWith('.sh')) {
        dir = outputDir;
      }
    } else {
      if (contract.type === 'test') dir = path.join(outputDir, 'test');
      else if (contract.type === 'deploy') dir = path.join(outputDir, 'script');
      else dir = path.join(outputDir, 'src');
    }

    await fs.writeFile(path.join(dir, contract.filename), contract.content);
  }
}
