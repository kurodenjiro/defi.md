import { N as NEARAI_API_KEY } from './private-B6WYqN7R.js';
import { e as error } from './index-CLnuRv4X.js';
import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';
import './index-DBqjc0Yf.js';

//#region src/routes/api/chat/+server.ts
/**
* POST /api/chat
* Handle chat requests for designing defi.md specs using Vercel AI SDK
*/
var POST = async ({ request }) => {
	const { messages, currentSpec } = await request.json();
	const openai = createOpenAI({
		baseURL: "https://private.near.ai/v1",
		apiKey: NEARAI_API_KEY
	});
	const model = "auto";
	const systemPrompt = `You are an expert DeFi protocol architect and smart contract designer.
Your job is to help the user write and refine their \`defi.md\` protocol specification.

The \`defi.md\` specification is a Markdown document that outlines the features of a DeFi protocol.
It uses plain English markdown lists and headers (like # Tokens, # Vault, # Strategy, # Rewards, # Workflow).

Current spec context:
\`\`\`markdown
${currentSpec || "(Empty)"}
\`\`\`

Instructions:
1. Answer the user's questions about DeFi protocol design.
2. If the user asks you to update, fix, or generate the protocol specification, you MUST output the ENTIRE updated \`defi.md\` spec wrapped in a markdown code block starting with \`\`\`markdown and ending with \`\`\`.
3. Do not just output snippets of the spec. Always output the full, complete updated spec so the system can parse it and replace the user's editor content.
4. Keep your conversational responses concise. Focus on delivering the updated spec.`;
	try {
		return (await streamText({
			model: openai(model),
			system: systemPrompt,
			messages
		})).toUIMessageStreamResponse();
	} catch (err) {
		console.error("Streaming error:", err);
		throw error(500, `Chat failed: ${err.message}`);
	}
};

export { POST };
//# sourceMappingURL=_server.ts-BGY17w_Z.js.map
