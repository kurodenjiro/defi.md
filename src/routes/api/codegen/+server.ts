import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '$env/dynamic/private';

const SYSTEM_PROMPT = `You are an expert blockchain engineer.
If the target chain is Solana, you must generate production-quality Rust code using the Anchor framework.
If the target chain is EVM (Celo, Base, etc.), generate Solidity ^0.8.24 using OpenZeppelin 5.x.

Solana/Anchor Rules:
- Use Anchor 0.30.1
- Implement a Program with instructions for: initialize, deposit, withdraw, and process_rewards.
- Use PDAs for vault accounts.
- Include appropriate account validation and security checks.
- Return ONLY valid JSON, no markdown fences.

Return format:
{
  "contracts": [
    { "name": "ProgramName", "filename": "lib.rs", "type": "vault|strategy|rewards|automation|test|deploy", "content": "use anchor_lang::prelude..." }
  ]
}`;

export const POST: RequestHandler = async ({ request }) => {
  try {
    const { mdContent, chain = 'solana' } = await request.json();

    if (!mdContent || typeof mdContent !== 'string') {
      return json({ error: 'mdContent is required' }, { status: 400 });
    }

    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) {
      return json({ error: 'GEMINI_API_KEY not configured' }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const isSolana = chain.toLowerCase().includes('solana');
    const prompt = `Generate ${isSolana ? 'Solana Anchor (Rust)' : 'Solidity'} DeFi smart contracts for this specification targeting ${chain}:\n\n${mdContent.slice(0, 6000)}`;

    const result = await model.generateContent([
      { text: SYSTEM_PROMPT },
      { text: prompt }
    ]);

    const text = result.response.text();
    const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    let contracts;
    try {
      contracts = JSON.parse(jsonStr).contracts;
    } catch {
      const match = jsonStr.match(/\{[\s\S]*\}/);
      if (match) contracts = JSON.parse(match[0]).contracts;
      else throw new Error('Invalid AI response format');
    }

    return json({ contracts, chain });
  } catch (err) {
    return json({ error: (err as Error).message }, { status: 500 });
  }
};
