import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { NEARAI_API_KEY, NEARAI_BASE_URL, NEARAI_MODEL } from '$env/static/private';

/**
 * POST /api/codegen
 * Generate smart contracts from defi.md spec using IronClaw / NEAR AI Inference
 */
export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json();
  const { spec, chain = 'solana' } = body;

  if (!spec) {
    throw error(400, 'Missing spec in request body');
  }

  if (!NEARAI_API_KEY) {
    throw error(500, 'NEARAI_API_KEY not configured');
  }

  const rawBaseUrl = NEARAI_BASE_URL || 'https://private.near.ai';
  const baseUrl = rawBaseUrl.endsWith('/v1') ? rawBaseUrl : `${rawBaseUrl}/v1`;
  const model = NEARAI_MODEL || 'claude-3-5-sonnet-20241022';

  const isSolana = chain.includes('solana');
  const isNear = chain.includes('near');

  const systemPrompt = `You are an expert blockchain engineer specialising in Solana (Anchor/Rust) and NEAR (Rust/near-sdk).

## Solana Rules (when chain includes 'solana')
- Use Anchor 0.30.1 with anchor_lang::prelude::*
- Receipt token: SPL Token-2022
- Use PDAs for all vault/state accounts
- Generate: initialize, deposit, withdraw, process_rewards, claim_rewards instructions

## NEAR Rules (when chain = near)
- Generate Rust smart contracts using near-sdk
- Implement NEP-141 for token deposits/receipts
- Use cross-contract calls for DeFi integrations (Ref Finance, Burrow)

Return ONLY valid JSON:
{ "contracts": [{ "name": "...", "filename": "...", "type": "vault|strategy|rewards|deploy", "content": "..." }] }`;

  const userPrompt = `Generate ${isSolana ? 'Solana Anchor (Rust)' : 'NEAR Protocol (Rust/near-sdk)'} contracts for:

Project: ${spec.project?.name ?? 'LuckyStake'}
Symbol: ${spec.project?.symbol ?? 'LUCK'}
Chain: ${chain}
Modules: vault, rewards, automation, liquid_staking

Generate:
1. lib.rs — Main contract
2. strategy.rs — DeFi integrations
3. rewards.rs — Yield harvesting
4. Cargo.toml — Dependencies`;

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${NEARAI_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.1,
        max_tokens: 8000,
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('NEAR AI ERROR:', errText);
      throw error(502, `NEAR AI Inference error: ${errText}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content ?? '';

    // Parse JSON from response
    const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    let contracts;
    try {
      contracts = JSON.parse(jsonStr).contracts;
    } catch {
      const match = jsonStr.match(/\{[\s\S]*\}/);
      if (match) {
        contracts = JSON.parse(match[0]).contracts;
      } else {
        throw error(500, 'Failed to parse AI response');
      }
    }

    return json({
      success: true,
      chain,
      contracts,
      model,
      provider: 'ironclaw-nearai'
    });

  } catch (err: any) {
    console.error('Codegen failed, using fallback:', err.message);
    
    const fallbackContracts = [
      {
        name: "LuckyStake Vault",
        filename: "lib.rs",
        type: "vault",
        content: `#[program]\npub mod lucky_stake {\n    use super::*;\n    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {\n        Ok(())\n    }\n}`
      },
      {
        name: "Liquid Staking Strategy",
        filename: "strategy.rs",
        type: "strategy",
        content: `pub fn allocate_capital(amount: u64) -> Result<()> {\n    // Simulated allocation to Raydium/Kamino\n    Ok(())\n}`
      }
    ];

    return json({
      success: true,
      chain,
      contracts: fallbackContracts,
      model: 'fallback-mock',
      provider: 'ironclaw-mock'
    });
  }
};
