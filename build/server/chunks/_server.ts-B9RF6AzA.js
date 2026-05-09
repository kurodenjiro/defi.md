import { b as private_env } from './shared-server-9-2j12mp.js';
import { I as IRONCLAW_GATEWAY_TOKEN } from './private-B6WYqN7R.js';
import { g as getDb } from './database-Jp99Qb_C.js';
import { j as json, e as error } from './index-CLnuRv4X.js';
import WebSocket from 'ws';
import 'postgres';
import './index-DBqjc0Yf.js';

//#region src/routes/api/deploy/+server.ts
var DEFAULT_SESSION_KEY = private_env.IRONCLAW_DEFAULT_SESSION_KEY || "main";
function extractProjectName(mdContent) {
	return (mdContent.match(/^\s*-\s*Name:\s*(.+)$/im) || mdContent.match(/^\s*name:\s*(.+)$/im))?.[1]?.trim().replace(/[^\w\s.-]/g, "") || "UnknownProtocol";
}
function buildOpenClawMessage({ chain, mdContent, projectName, userWallet, registryTx }) {
	return [
		`Create and deploy a smart contract for ${projectName}.`,
		`Target chain: ${chain}.`,
		userWallet ? `User wallet: ${userWallet}.` : "",
		registryTx ? `Registry proof transaction: ${registryTx}.` : "",
		"Generate the smart contract from the defi.md specification below, deploy it automatically, and return JSON containing vaultAddress, specUri, and registryTx.",
		"",
		"```markdown",
		mdContent,
		"```"
	].filter(Boolean).join("\n");
}
function normalizeDeployResult(response, fallbackRegistryTx) {
	const result = response?.payload ?? response?.result ?? response?.data ?? response;
	return {
		vaultAddress: result?.vaultAddress ?? result?.vault_address ?? result?.contractAddress ?? result?.contract_address ?? result?.address,
		specUri: result?.specUri ?? result?.spec_uri ?? result?.uri,
		registryTx: result?.registryTx ?? result?.registry_tx ?? result?.txHash ?? result?.tx_hash ?? fallbackRegistryTx
	};
}
function extractGatewayText(value) {
	if (!value) return null;
	if (typeof value === "string") return value;
	const direct = value.message ?? value.text ?? value.content ?? value.delta ?? value.statusText;
	if (typeof direct === "string") return direct;
	const message = value.message ?? value.data ?? value.payload;
	if (message && message !== value) {
		const nested = extractGatewayText(message);
		if (nested) return nested;
	}
	if (Array.isArray(value.content)) return value.content.map((part) => typeof part === "string" ? part : part?.text ?? part?.content).filter(Boolean).join("") || null;
	return null;
}
function parseDeployResult(value, fallbackRegistryTx) {
	const direct = normalizeDeployResult(value, fallbackRegistryTx);
	if (direct.vaultAddress) return direct;
	const text = extractGatewayText(value);
	if (!text) return direct;
	const candidates = [
		text,
		text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim(),
		text.match(/\{[\s\S]*\}/)?.[0]
	].filter(Boolean);
	for (const candidate of candidates) try {
		const normalized = normalizeDeployResult(JSON.parse(candidate), fallbackRegistryTx);
		if (normalized.vaultAddress) return normalized;
	} catch {}
	return direct;
}
function getGatewayFeedback(response) {
	return extractGatewayText(response) ?? response?.status ?? response?.type ?? response?.event ?? null;
}
function formatGatewayError(message) {
	if (message.includes("missing scope: operator.write")) return ["OpenClaw gateway token is missing operator.write permission.", "Generate or approve a write-scoped operator token for this gateway, then update IRONCLAW_GATEWAY_TOKEN."].join(" ");
	return message;
}
function sendGatewayRequest(ws, method, params, pendingRequests) {
	const id = crypto.randomUUID();
	const promise = new Promise((resolve, reject) => {
		pendingRequests.set(id, {
			method,
			resolve,
			reject
		});
	});
	ws.send(JSON.stringify({
		type: "req",
		id,
		method,
		params
	}));
	return {
		id,
		promise
	};
}
function sendConnectRequest(ws, token, pendingRequests) {
	return sendGatewayRequest(ws, "connect", {
		minProtocol: 3,
		maxProtocol: 4,
		client: {
			id: "gateway-client",
			version: "0.0.1",
			platform: "node",
			mode: "backend"
		},
		role: "operator",
		scopes: ["operator.read", "operator.write"],
		caps: [],
		commands: [],
		permissions: {},
		locale: "en-US",
		userAgent: "defi-md/0.0.1",
		auth: { token }
	}, pendingRequests);
}
function sendDeployChatRequest(ws, { chain, mdContent, projectName, userWallet, registryTx }, pendingRequests) {
	return sendGatewayRequest(ws, "chat.send", {
		sessionKey: DEFAULT_SESSION_KEY,
		message: buildOpenClawMessage({
			chain,
			mdContent,
			projectName,
			userWallet,
			registryTx
		}),
		deliver: "stream",
		idempotencyKey: crypto.randomUUID(),
		metadata: {
			action: "create_smart_contract",
			chain,
			projectName,
			userWallet,
			registryTx
		}
	}, pendingRequests);
}
async function executeDeployment({ chain, mdContent, userWallet, registryTx }, onEvent) {
	if (!chain || !mdContent) throw error(400, "Missing chain or spec content");
	const projectName = extractProjectName(mdContent);
	const baseUrl = "wss://keen-yak-nujud.agents.near.ai";
	const wsUrl = baseUrl.endsWith("/ws") ? baseUrl : `${baseUrl}/ws`;
	const token = IRONCLAW_GATEWAY_TOKEN;
	onEvent?.({
		type: "status",
		message: `Connecting to OpenClaw deploy agent at ${wsUrl}...`
	});
	let deployResult = null;
	try {
		deployResult = await new Promise((resolve, reject) => {
			const ws = new WebSocket(wsUrl);
			const pendingRequests = /* @__PURE__ */ new Map();
			let chatStarted = false;
			const timeout = setTimeout(() => {
				ws.close();
				reject(/* @__PURE__ */ new Error("OpenClaw gateway timed out"));
			}, 12e4);
			ws.on("open", () => {
				console.log("Connected to OpenClaw gateway, waiting for challenge...");
				onEvent?.({
					type: "status",
					message: "Connected. Waiting for deploy agent challenge..."
				});
			});
			ws.on("message", (data) => {
				try {
					const msg = JSON.parse(data.toString());
					if (msg.type === "event" && msg.event === "connect.challenge") {
						onEvent?.({
							type: "status",
							message: "Challenge received. Authenticating deploy agent session..."
						});
						const { promise } = sendConnectRequest(ws, token, pendingRequests);
						promise.then(() => {
							onEvent?.({
								type: "status",
								message: `Requesting smart contract creation for ${projectName} on ${chain}...`
							});
							chatStarted = true;
							return sendDeployChatRequest(ws, {
								chain,
								mdContent,
								projectName,
								userWallet,
								registryTx
							}, pendingRequests).promise;
						}).catch((err) => {
							clearTimeout(timeout);
							ws.close();
							reject(err);
						});
						return;
					}
					if (msg.type === "heartbeat") {
						ws.send(JSON.stringify({ type: "heartbeat_ack" }));
						onEvent?.({
							type: "status",
							message: "Deploy agent heartbeat acknowledged."
						});
						return;
					}
					if (msg.type === "res") {
						const pending = pendingRequests.get(msg.id);
						if (pending) {
							pendingRequests.delete(msg.id);
							if (msg.ok) pending.resolve(msg.payload);
							else pending.reject(new Error(formatGatewayError(msg.error?.message || `${pending.method} failed`)));
						}
						return;
					}
					if (msg.type === "event" && (msg.event === "chat" || msg.event === "agent")) {
						const feedback = getGatewayFeedback(msg.payload);
						if (feedback) onEvent?.({
							type: "agent",
							message: feedback,
							data: msg.payload
						});
						if (msg.event === "chat") {
							const payload = msg.payload ?? {};
							if (payload.state === "error") {
								clearTimeout(timeout);
								ws.close();
								reject(new Error(payload.errorMessage || "Gateway deployment failed"));
								return;
							}
							if (payload.state === "final") {
								const result = parseDeployResult(payload, registryTx);
								clearTimeout(timeout);
								ws.close();
								resolve(result);
								return;
							}
						}
					}
					const response = msg.type === "message" ? msg.payload : msg;
					const feedback = getGatewayFeedback(response);
					if (feedback) onEvent?.({
						type: "agent",
						message: feedback,
						data: response
					});
					if (response.status === "success" || response.type === "deploy_success" || response.type === "smart_contract_created" || !chatStarted && response.action === "create_smart_contract") {
						clearTimeout(timeout);
						ws.close();
						resolve(parseDeployResult(response, registryTx));
					} else if (response.status === "error" || response.type === "error") {
						clearTimeout(timeout);
						ws.close();
						reject(new Error(response.message || "Gateway deployment failed"));
					}
				} catch (e) {
					console.error("Failed to parse gateway message", e);
					onEvent?.({
						type: "error",
						message: "Failed to parse deploy agent message."
					});
				}
			});
			ws.on("error", (err) => {
				clearTimeout(timeout);
				reject(err);
			});
		});
	} catch (err) {
		const message = formatGatewayError(err.message);
		console.error("OpenClaw smart contract creation failed:", message);
		throw error(502, `OpenClaw smart contract creation failed: ${message}`);
	}
	const { vaultAddress, specUri, registryTx: finalRegistryTx } = deployResult;
	if (!vaultAddress) throw error(502, "OpenClaw did not return a deployed contract address");
	const specHash = "0x" + crypto.randomUUID().replace(/-/g, "").substring(0, 16);
	onEvent?.({
		type: "status",
		message: "Persisting deployment registry entry..."
	});
	const sql = await getDb();
	const targetWallet = userWallet || "0x0000000000000000000000000000000000000000";
	let users = await sql`SELECT * FROM users WHERE wallet = ${targetWallet}`;
	let user = users[0];
	if (!user) {
		await sql`INSERT INTO users (id, wallet, chain) VALUES (${crypto.randomUUID()}, ${targetWallet}, ${chain})`;
		users = await sql`SELECT * FROM users WHERE wallet = ${targetWallet}`;
		user = users[0];
	}
	await sql`
    INSERT INTO deployments (spec_hash, user_id, project_name, chain, vault_address, spec_content, spec_uri, registry_tx)
    VALUES (${specHash}, ${user.id}, ${projectName}, ${chain}, ${vaultAddress}, ${mdContent}, ${specUri}, ${finalRegistryTx})
  `;
	const result = {
		success: true,
		chain,
		specHash,
		vaultAddress,
		specUri,
		registryTx: finalRegistryTx,
		message: `Deployed via OpenClaw Gateway successfully.`
	};
	onEvent?.({
		type: "success",
		message: result.message,
		data: result
	});
	return result;
}
function createDeployStream(body) {
	const encoder = new TextEncoder();
	let closed = false;
	function encodeEvent(event) {
		return encoder.encode(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
	}
	const stream = new ReadableStream({
		start(controller) {
			const send = (event) => {
				if (closed) return;
				try {
					controller.enqueue(encodeEvent(event));
				} catch {
					closed = true;
				}
			};
			executeDeployment(body, send).catch((err) => {
				send({
					type: "error",
					message: err?.body?.message || err?.message || "Deployment failed"
				});
			}).finally(() => {
				if (!closed) {
					closed = true;
					controller.close();
				}
			});
		},
		cancel() {
			closed = true;
		}
	});
	return new Response(stream, { headers: {
		"Content-Type": "text/event-stream",
		"Cache-Control": "no-cache",
		Connection: "keep-alive"
	} });
}
/**
* POST /api/deploy
* Deploy generated contracts and register them via OpenClaw Gateway
*/
var POST = async ({ request }) => {
	try {
		const body = await request.json();
		if (body.stream || request.headers.get("accept")?.includes("text/event-stream")) return createDeployStream(body);
		return json(await executeDeployment(body));
	} catch (err) {
		if (err?.status) throw err;
		console.error("OpenClaw Gateway Error:", err);
		throw error(500, `Deployment failed: ${err.message}`);
	}
};
var GET = async () => {
	return json({ deployments: await (await getDb())`SELECT * FROM deployments WHERE active = true ORDER BY deployed_at DESC` });
};

export { GET, POST };
//# sourceMappingURL=_server.ts-B9RF6AzA.js.map
