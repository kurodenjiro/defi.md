import { N as NEARAI_API_KEY } from './private-B6WYqN7R.js';
import { e as error, j as json } from './index-CLnuRv4X.js';
import './index-DBqjc0Yf.js';

//#region src/routes/api/codegen/+server.ts
/**
* POST /api/codegen
* Generate smart contracts from defi.md spec using IronClaw / NEAR AI Inference
*/
var POST = async ({ request }) => {
	const { spec, chain = "solana" } = await request.json();
	if (!spec) throw error(400, "Missing spec in request body");
	const rawBaseUrl = "https://private.near.ai/v1";
	const baseUrl = rawBaseUrl.endsWith("/v1") ? rawBaseUrl : `${rawBaseUrl}/v1`;
	const model = "auto";
	const isSolana = chain.includes("solana");
	chain.includes("near");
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
	const userPrompt = `Generate ${isSolana ? "Solana Anchor (Rust)" : "NEAR Protocol (Rust/near-sdk)"} contracts for:

Project: ${spec.project?.name ?? "LuckyStake"}
Symbol: ${spec.project?.symbol ?? "LUCK"}
Chain: ${chain}
Modules: vault, rewards, automation, liquid_staking

Generate:
1. lib.rs — Main contract
2. strategy.rs — DeFi integrations
3. rewards.rs — Yield harvesting
4. Cargo.toml — Dependencies`;
	try {
		const response = await fetch(`${baseUrl}/chat/completions`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"Authorization": `Bearer ${NEARAI_API_KEY}`
			},
			body: JSON.stringify({
				model,
				messages: [{
					role: "system",
					content: systemPrompt
				}, {
					role: "user",
					content: userPrompt
				}],
				temperature: .1,
				max_tokens: 8e3
			})
		});
		if (!response.ok) {
			const errText = await response.text();
			console.error("NEAR AI ERROR:", errText);
			throw error(502, `NEAR AI Inference error: ${errText}`);
		}
		const jsonStr = ((await response.json()).choices?.[0]?.message?.content ?? "").replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
		let contracts;
		try {
			contracts = JSON.parse(jsonStr).contracts;
		} catch {
			const match = jsonStr.match(/\{[\s\S]*\}/);
			if (match) contracts = JSON.parse(match[0]).contracts;
			else throw error(500, "Failed to parse AI response");
		}
		return json({
			success: true,
			chain,
			contracts,
			model,
			provider: "ironclaw-nearai"
		});
	} catch (err) {
		console.error("Codegen failed, using fallback:", err.message);
		return json({
			success: true,
			chain,
			contracts: [{
				name: "LuckyStake Vault",
				filename: "lib.rs",
				type: "vault",
				content: `#[program]\npub mod lucky_stake {\n    use super::*;\n    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {\n        Ok(())\n    }\n}`
			}, {
				name: "Liquid Staking Strategy",
				filename: "strategy.rs",
				type: "strategy",
				content: `pub fn allocate_capital(amount: u64) -> Result<()> {\n    // Simulated allocation to Raydium/Kamino\n    Ok(())\n}`
			}],
			model: "fallback-mock",
			provider: "ironclaw-mock"
		});
	}
};

export { POST };
//# sourceMappingURL=_server.ts-DneolSNW.js.map
