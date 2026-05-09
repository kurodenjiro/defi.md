import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDb } from '$lib/db/database';
import WebSocket, { type RawData } from 'ws';
import { env } from '$env/dynamic/private';

const OPENCLAW_WS_URL = env.OPENCLAW_WS_URL || env.IRONCLAW_WS_URL || '';
const OPENCLAW_GATEWAY_TOKEN = env.OPENCLAW_GATEWAY_TOKEN || env.IRONCLAW_GATEWAY_TOKEN || '';
const DEFAULT_SESSION_KEY = env.OPENCLAW_DEFAULT_SESSION_KEY || env.IRONCLAW_DEFAULT_SESSION_KEY || 'agent:main:main';

type DeployRequest = {
  chain: string;
  mdContent: string;
  userWallet?: string;
  registryTx?: string;
  stream?: boolean;
};

type DeployEvent = {
  type: 'status' | 'agent' | 'success' | 'error';
  message: string;
  data?: unknown;
};

type DeployEventHandler = (event: DeployEvent) => void;

type PendingGatewayRequest = {
  method: string;
  resolve: (value: any) => void;
  reject: (reason?: any) => void;
};

function extractProjectName(mdContent: string) {
  const nameMatch = mdContent.match(/^\s*-\s*Name:\s*(.+)$/im) || mdContent.match(/^\s*name:\s*(.+)$/im);
  return nameMatch?.[1]?.trim().replace(/[^\w\s.-]/g, '') || 'UnknownProtocol';
}

function buildOpenClawMessage({
  chain,
  mdContent,
  projectName,
  userWallet,
  registryTx
}: {
  chain: string;
  mdContent: string;
  projectName: string;
  userWallet?: string;
  registryTx?: string;
}) {
  const isSolana = chain.toLowerCase().includes('solana');
  const targetChain = isSolana ? 'Solana DevNet' : chain;

  return [
    `Create and deploy a smart contract for ${projectName}.`,
    `Target chain: ${targetChain}.`,
    userWallet ? `User wallet: ${userWallet}.` : '',
    registryTx ? `Registry proof transaction: ${registryTx}.` : '',
    isSolana 
      ? 'Generate the Solana Anchor program (Rust) from the defi.md specification below. Use the provided "deploy-solana-node.js" or "deploy-solana.sh" scripts in your current directory to deploy to Solana DevNet. Return JSON containing vaultAddress (Program ID), specUri, and registryTx.'
      : 'Generate the smart contract from the defi.md specification below, deploy it automatically, and return JSON containing vaultAddress, specUri, and registryTx.',
    '',
    '```markdown',
    mdContent,
    '```'
  ].filter(Boolean).join('\n');
}

function normalizeDeployResult(response: any, fallbackRegistryTx?: string) {
  const result = response?.payload ?? response?.result ?? response?.data ?? response;
  return {
    vaultAddress:
      result?.vaultAddress ??
      result?.vault_address ??
      result?.contractAddress ??
      result?.contract_address ??
      result?.address,
    specUri: result?.specUri ?? result?.spec_uri ?? result?.uri,
    registryTx:
      result?.registryTx ??
      result?.registry_tx ??
      result?.txHash ??
      result?.tx_hash ??
      fallbackRegistryTx
  };
}

function extractGatewayText(value: any): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;

  const direct = value.message ?? value.text ?? value.content ?? value.delta ?? value.statusText;
  if (typeof direct === 'string') return direct;

  const message = value.message ?? value.data ?? value.payload;
  if (message && message !== value) {
    const nested = extractGatewayText(message);
    if (nested) return nested;
  }

  if (Array.isArray(value.content)) {
    const text = value.content
      .map((part: any) => typeof part === 'string' ? part : part?.text ?? part?.content)
      .filter(Boolean)
      .join('');
    return text || null;
  }

  return null;
}

function parseDeployResult(value: any, fallbackRegistryTx?: string) {
  const direct = normalizeDeployResult(value, fallbackRegistryTx);
  if (direct.vaultAddress) return direct;

  const text = extractGatewayText(value);
  if (!text) return direct;

  const candidates = [
    text,
    text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim(),
    text.match(/\{[\s\S]*\}/)?.[0]
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      const normalized = normalizeDeployResult(parsed, fallbackRegistryTx);
      if (normalized.vaultAddress) return normalized;
    } catch {
      // Try the next candidate.
    }
  }

  return direct;
}

function getGatewayFeedback(response: any) {
  return extractGatewayText(response) ?? response?.status ?? response?.type ?? response?.event ?? null;
}

function formatGatewayError(message: string) {
  if (message.includes('missing scope: operator.write')) {
    return [
      'OpenClaw gateway token is missing operator.write permission.',
      'Generate or approve a write-scoped operator token for this gateway, then update OPENCLAW_GATEWAY_TOKEN.'
    ].join(' ');
  }

  return message;
}

function sendGatewayRequest(
  ws: WebSocket,
  method: string,
  params: Record<string, unknown>,
  pendingRequests: Map<string, PendingGatewayRequest>
) {
  const id = crypto.randomUUID();
  const promise = new Promise((resolve, reject) => {
    pendingRequests.set(id, { method, resolve, reject });
  });

  ws.send(JSON.stringify({
    type: 'req',
    id,
    method,
    params
  }));

  return { id, promise };
}


function sendDeployChatRequest(
  ws: WebSocket,
  { chain, mdContent, projectName, userWallet, registryTx }: DeployRequest & { projectName: string },
  pendingRequests: Map<string, PendingGatewayRequest>
) {
  const message = buildOpenClawMessage({
    chain,
    mdContent,
    projectName,
    userWallet,
    registryTx
  });

  return sendGatewayRequest(ws, 'chat.send', {
    sessionKey: DEFAULT_SESSION_KEY,
    message,
    deliver: true,
    idempotencyKey: crypto.randomUUID()
  }, pendingRequests);
}

async function executeDeployment(
  { chain, mdContent, userWallet, registryTx }: DeployRequest,
  onEvent?: DeployEventHandler
) {
  if (!chain || !mdContent) {
    throw error(400, 'Missing chain or spec content');
  }

  const projectName = extractProjectName(mdContent);

  // ── OpenClaw Gateway Connection ──────────────────────────────────────
  const baseUrl = OPENCLAW_WS_URL || 'wss://keen-yak-nujud.agents.near.ai';
  const wsUrl = baseUrl;
  const token = OPENCLAW_GATEWAY_TOKEN;
  if (!token) {
    throw error(500, 'OPENCLAW_GATEWAY_TOKEN not configured');
  }

  onEvent?.({ type: 'status', message: `Connecting to OpenClaw deploy agent at ${wsUrl}...` });

  let deployResult: any = null;

  try {
    deployResult = await new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      const pendingRequests = new Map<string, PendingGatewayRequest>();
      let chatStarted = false;
      const timeout = setTimeout(() => {
        ws.close();
        reject(new Error('OpenClaw gateway timed out'));
      }, 120000);

      ws.on('open', () => {
        console.log('✅ Connected to socket, waiting for challenge...');
        onEvent?.({ type: 'status', message: 'Connected to gateway socket. Waiting for authentication challenge...' });
      });

      ws.on('message', (data: RawData) => {
        try {
          const msg = JSON.parse(data.toString());

          // Handle connect.challenge
          if (msg.type === 'event' && msg.event === 'connect.challenge') {
            ws.send(JSON.stringify({
              type: 'req',
              id: 'connect',
              method: 'connect',
              params: {
                minProtocol: 3,
                maxProtocol: 3,
                client: {
                  id: 'gateway-client',
                  version: '1.0.0',
                  platform: 'node',
                  mode: 'backend'
                },
                role: 'operator',
                scopes: ['operator.read', 'operator.write'],
                auth: { token }
              }
            }));
            return;
          }

          // Handle connect response
          if (msg.type === 'res' && msg.id === 'connect') {
            if (msg.error || !msg.payload) {
               clearTimeout(timeout);
               ws.close();
               reject(new Error(msg.error?.message || 'Connection handshake failed'));
               return;
            }
            console.log('✅ Authenticated successfully!');
            onEvent?.({ type: 'status', message: 'Connected and authenticated. Initializing deployment...' });
            
            // Subscribe to heartbeat as per example
            ws.send(JSON.stringify({ type: 'subscribe', channel: 'heartbeat' }));

            // Start deployment chat immediately
            onEvent?.({ type: 'status', message: `Requesting smart contract creation for ${projectName} on ${chain}...` });
            chatStarted = true;
            sendDeployChatRequest(
              ws,
              { chain, mdContent, projectName, userWallet, registryTx },
              pendingRequests
            ).promise.catch((err) => {
              clearTimeout(timeout);
              ws.close();
              reject(err);
            });
            return;
          }

          // Handle heartbeat subscription acknowledgment or pings if necessary
          if (msg.type === 'subscribed' && msg.channel === 'heartbeat') {
            console.log('Heartbeat subscribed');
            return;
          }

          // Handle Heartbeat
          if (msg.type === 'heartbeat') {
            ws.send(JSON.stringify({ type: 'heartbeat_ack' }));
            onEvent?.({ type: 'status', message: 'Deploy agent heartbeat acknowledged.' });
            return;
          }

          if (msg.type === 'res') {
            const pending = pendingRequests.get(msg.id);
            if (pending) {
              pendingRequests.delete(msg.id);
              if (msg.ok) {
                pending.resolve(msg.payload);
              } else {
                pending.reject(new Error(formatGatewayError(msg.error?.message || `${pending.method} failed`)));
              }
            }
            return;
          }

          if (msg.type === 'event' && (msg.event === 'chat' || msg.event === 'agent')) {
            const feedback = getGatewayFeedback(msg.payload);
            if (feedback) {
              onEvent?.({ type: 'agent', message: feedback, data: msg.payload });
            }

            if (msg.event === 'chat') {
              const payload = msg.payload ?? {};
              if (payload.state === 'error') {
                clearTimeout(timeout);
                ws.close();
                reject(new Error(payload.errorMessage || 'Gateway deployment failed'));
                return;
              }

              if (payload.state === 'final') {
                const result = parseDeployResult(payload, registryTx);
                clearTimeout(timeout);
                ws.close();
                resolve(result);
                return;
              }
            }
          }

          // Handle Agent Responses
          const response = msg.type === 'message' ? msg.payload : msg;
          const feedback = getGatewayFeedback(response);
          if (feedback) {
            onEvent?.({ type: 'agent', message: feedback, data: response });
          }

          if (
            response.status === 'success' ||
            response.type === 'deploy_success' ||
            response.type === 'smart_contract_created' ||
            (!chatStarted && response.action === 'create_smart_contract')
          ) {
            clearTimeout(timeout);
            ws.close();
            resolve(parseDeployResult(response, registryTx));
          } else if (response.status === 'error' || response.type === 'error') {
            clearTimeout(timeout);
            ws.close();
            reject(new Error(response.message || 'Gateway deployment failed'));
          }
        } catch (e) {
          console.error('Failed to parse gateway message', e);
          onEvent?.({ type: 'error', message: 'Failed to parse deploy agent message.' });
        }
      });

      ws.on('error', (err: Error) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  } catch (err) {
    const message = formatGatewayError((err as Error).message);
    console.error('OpenClaw smart contract creation failed:', message);
    throw error(502, `OpenClaw smart contract creation failed: ${message}`);
  }

  const { vaultAddress, specUri, registryTx: finalRegistryTx } = deployResult;
  if (!vaultAddress) {
    throw error(502, 'OpenClaw did not return a deployed contract address');
  }
  const specHash = '0x' + crypto.randomUUID().replace(/-/g, '').substring(0, 16);

  onEvent?.({ type: 'status', message: 'Persisting deployment registry entry...' });

  const sql = await getDb();
  const targetWallet = userWallet || '0x0000000000000000000000000000000000000000';
  let users = await sql`SELECT * FROM users WHERE wallet = ${targetWallet}`;
  let user = users[0];

  if (!user) {
    const userId = crypto.randomUUID();
    await sql`INSERT INTO users (id, wallet, chain) VALUES (${userId}, ${targetWallet}, ${chain})`;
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

  onEvent?.({ type: 'success', message: result.message, data: result });

  return result;
}

function createDeployStream(body: DeployRequest) {
  const encoder = new TextEncoder();
  let closed = false;

  function encodeEvent(event: DeployEvent) {
    return encoder.encode(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
  }

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: DeployEvent) => {
        if (closed) return;

        try {
          controller.enqueue(encodeEvent(event));
        } catch {
          closed = true;
        }
      };

      executeDeployment(body, send)
        .catch((err: any) => {
          send({
            type: 'error',
            message: err?.body?.message || err?.message || 'Deployment failed'
          });
        })
        .finally(() => {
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

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive'
    }
  });
}

/**
 * POST /api/deploy
 * Deploy generated contracts and register them via OpenClaw Gateway
 */
export const POST: RequestHandler = async ({ request }) => {
  try {
    const body = await request.json() as DeployRequest;

    if (body.stream || request.headers.get('accept')?.includes('text/event-stream')) {
      return createDeployStream(body);
    }

    return json(await executeDeployment(body));

  } catch (err: any) {
    if (err?.status) {
      throw err;
    }
    console.error('OpenClaw Gateway Error:', err);
    throw error(500, `Deployment failed: ${err.message}`);
  }
};

export const GET: RequestHandler = async () => {
  const sql = await getDb();
  const deployments = await sql`SELECT * FROM deployments WHERE active = true ORDER BY deployed_at DESC`;
  return json({ deployments });
};
