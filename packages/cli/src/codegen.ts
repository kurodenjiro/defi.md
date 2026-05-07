import { GoogleGenerativeAI } from '@google/generative-ai';
import type { DefiSpec } from './parse.js';
import fs from 'fs-extra';
import path from 'path';

export interface GeneratedContract {
  name: string;
  filename: string;
  content: string;
  type: 'vault' | 'strategy' | 'rewards' | 'automation' | 'test' | 'deploy';
}

const SYSTEM_PROMPT = `You are an expert blockchain engineer.
If the target chain is Solana, you must generate production-quality Rust code using the Anchor framework.
If the target chain is EVM (Celo, Base, etc.), generate Solidity ^0.8.24 using OpenZeppelin 5.x.

Solana/Anchor Rules:
- Use Anchor 0.30.1
- Implement a Program with instructions for: initialize, deposit, withdraw, and process_rewards.
- Use PDAs for vault accounts.
- Include appropriate account validation and security checks.
- Return ONLY valid JSON in the format below, no markdown fences.

Return JSON:
{
  "contracts": [
    { "name": "ProgramName", "filename": "lib.rs", "type": "vault|strategy|rewards|automation|test|deploy", "content": "use anchor_lang::prelude..." }
  ]
}`;

export async function generateContracts(
  spec: DefiSpec,
  apiKey: string
): Promise<GeneratedContract[]> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const isSolana = spec.chains?.primary?.toLowerCase().includes('solana');

  const userPrompt = `Generate ${isSolana ? 'Solana Anchor (Rust)' : 'Solidity'} contracts for this DeFi protocol specification:

Project: ${spec.project?.name ?? 'Protocol'}
Symbol: ${spec.project?.symbol ?? 'PROT'}
Primary Chain: ${spec.chains?.primary ?? 'solana'}
Vault Standard: ${isSolana ? 'Token-2022 / PDA' : (spec.standards?.vault ?? 'ERC4626')}
Deposit Tokens: ${spec.tokens?.deposit?.map(t => t.symbol).join(', ') ?? 'USDC'}
Reward Tokens: ${spec.tokens?.rewards?.map(t => t.symbol).join(', ') ?? 'WLD'}

Modules to generate:
${Object.entries(spec.modules ?? {})
  .filter(([, v]) => v.enabled)
  .map(([k]) => `- ${k}`)
  .join('\n')}

Full spec:
\`\`\`yaml
${spec.rawContent?.slice(0, 4000) ?? ''}
\`\`\`

Generate:
1. ${isSolana ? 'Main Anchor program (lib.rs)' : 'Main ERC4626 Vault contract'}
2. ${isSolana ? 'Anchor state/account structs' : 'Strategy contract (lending via Aave/Morpho)'}
3. ${isSolana ? 'Anchor instructions for yield processing' : 'Rewards distributor contract'}
4. ${isSolana ? 'Anchor test script (Typescript)' : 'Foundry deploy script (Deploy.s.sol)'}
5. ${isSolana ? 'Anchor Cargo.toml' : 'Basic Foundry test file'}`;

  const result = await model.generateContent([
    { text: SYSTEM_PROMPT },
    { text: userPrompt }
  ]);

  const text = result.response.text();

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
  await fs.ensureDir(outputDir);

  if (isSolana) {
    // Solana/Anchor Project Structure
    await fs.ensureDir(path.join(outputDir, 'programs', spec.project?.name?.toLowerCase() ?? 'protocol', 'src'));
    await fs.ensureDir(path.join(outputDir, 'tests'));
    await fs.ensureDir(path.join(outputDir, 'migrations'));

    // Write Anchor.toml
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
  } else {
    // Foundry Project Structure
    await fs.ensureDir(path.join(outputDir, 'src'));
    await fs.ensureDir(path.join(outputDir, 'test'));
    await fs.ensureDir(path.join(outputDir, 'script'));

    const foundryToml = `[profile.default]
src = "src"
out = "out"
libs = ["lib"]
solc = "0.8.24"
`;
    await fs.writeFile(path.join(outputDir, 'foundry.toml'), foundryToml);
  }

  // Write README
  const readme = `# ${spec.project?.name ?? 'Protocol'} — Generated ${isSolana ? 'Anchor' : 'Foundry'} Project

Generated from \`defi.md\` specification by **DeFi.md CLI**.

## Deployment (${isSolana ? 'Solana' : 'EVM'})

\`\`\`bash
${isSolana 
  ? '# Install Anchor\navm use 0.30.1\n\n# Build\nanchor build\n\n# Deploy\nanchor deploy' 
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
    } else {
      if (contract.type === 'test') dir = path.join(outputDir, 'test');
      else if (contract.type === 'deploy') dir = path.join(outputDir, 'script');
      else dir = path.join(outputDir, 'src');
    }

    await fs.writeFile(path.join(dir, contract.filename), contract.content);
  }
}
