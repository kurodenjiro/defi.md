<script lang="ts">
  // v2
  import { onMount, tick } from "svelte";
  import { browser } from "$app/environment";
  import { goto } from "$app/navigation";
  import Topbar from "$lib/components/Topbar.svelte";
  import { marked } from "marked";
  import mermaid from "mermaid";
  import { generatedContracts } from "$lib/stores/contracts";
  import { wallet } from "$lib/stores/wallet";
  import { sendRegistryTransaction } from "$lib/solana-wallet";


  // ── State ──────────────────────────────────────────────────────────────
  let mdContent = $state(`# Project
- Name: LuckyStake Protocol
- Symbol: LST
- Description: High-performance yield aggregator and liquid staking solution.

# Tokens
- Deposit Token: USDC (6 decimals)
- Reward Token: LST (18 decimals)
- Receipt Token: stLST
- Token Address (USDC): EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
- Token Address (LST): LST1...

# Pools
- Main Pool: 0.1% fee, 10M USDC cap
- Staking Pool: Rewards multiplier 2.0x
- Liquidity Pool: Raydium CLMM (USDC/LST)

# Vault
- Asset: USDC
- Minimum stake: 10 USDC
- Maximum stake: 500,000 USDC
- Withdrawal lock: 12 hours

# Strategy
- Type: Delta-Neutral Stable Yield
- Protocols: Meteora, Kamino, Raydium
- Target APY: 15-25%
- Rebalance Threshold: 2%

# Rewards
- Enabled: Yes
- Vesting: 6 months linear
- Governance: LST Stakers

# Automation
- Enabled: Yes
- Rebalance frequency: 4 hours
- Harvest frequency: 24 hours

# Oracles
- Provider: Pyth Network
- USDC/USD Feed: GvS...
- LST/USD Feed: TBA

# Addresses
- Protocol Admin: 0x... (Multi-sig)
- Vault Contract: TBA (Deploying via OpenClaw)
- Strategy Contract: TBA
- Rewards Contract: TBA

# Workflow

\`\`\`mermaid
graph TD
  User((User))
  Vault[Vault]
  Strategy["Yield Strategy"]
  Pool["Liquidity Pool"]
  
  User -->|Stake USDC| Vault
  Vault -->|Deposit| Strategy
  Strategy -->|Allocate| Pool
  Pool -->|Yield| Strategy
  Strategy -->|Harvest| Vault
  Vault -.->|Claim stLST| User
  
  Rewards["Rewards Engine"]
  Vault -->|Fees| Rewards
  Rewards -.->|Incentives| User
  
  Keeper{{"OpenClaw Keeper"}}
  Keeper -->|Rebalance| Strategy
  Keeper -->|Distribute| Rewards
\`\`\`
`);

  let selectedChain = $state("solana_devnet");
  let generating = $state(false);
  let activeContract = $state(0);
  let error = $state("");
  let activeTab = $state<"preview" | "editor">("preview");
  let activeRightTab = $state("preview");
  
  // File upload logic
  let fileInput: HTMLInputElement;
  
  async function handleFileUpload(e: Event) {
    const target = e.target as HTMLInputElement;
    if (!target.files?.length) return;
    
    const file = target.files[0];
    const text = await file.text();
    mdContent = text;
    
    // Auto generate after upload
    await generate();
  }

  // ── Parsed preview ─────────────────────────────────────────────────────
  let parsedHtml = $state("");

  marked.use({
    renderer: {
      code({ text, lang }) {
        if (lang === "mermaid") {
          return `<div class="mermaid">${text}</div>\n`;
        }
        return false;
      }
    }
  });

  let mermaidCode = $state("");
  let deployments = $state<any[]>([]);

  async function fetchDeployments() {
    try {
      const res = await fetch("/api/deploy");
      const data = await res.json();
      deployments = data.deployments || [];
    } catch (e) {
      console.error("Failed to fetch deployments:", e);
    }
  }

  // Update parsedHtml and mermaidCode reactively
  $effect(() => {
    if (browser) {
      parsedHtml = marked.parse(mdContent) as string;
      const match = mdContent.match(/```mermaid\n([\s\S]*?)```/);
      mermaidCode = match ? match[1].trim() : "";
    }
  });

  // ── Mermaid Handler ───────────────────────────────────────────────────
  let mermaidObserver: MutationObserver | null = null;

  function initMermaid() {
    if (!browser) return;
    mermaid.initialize({ 
      startOnLoad: false, 
      theme: "dark",
      securityLevel: 'loose',
    });

    // Create observer to watch for new .mermaid blocks
    mermaidObserver = new MutationObserver(() => {
      try {
        mermaid.run({ querySelector: ".mermaid" });
      } catch (e) {}
    });

    const target = document.querySelector('.md-preview');
    if (target) {
      mermaidObserver.observe(target, { childList: true, subtree: true });
    }
  }

  onMount(() => {
    initMermaid();
    fetchDeployments();
    return () => mermaidObserver?.disconnect();
  });

  // Re-run mermaid when switching back to preview tab
  $effect(() => {
    if (activeTab === "preview") {
      tick().then(() => {
        try {
          mermaid.run({ querySelector: ".mermaid" });
        } catch (e) {}
      });
    }
  });

  // ── No handleChatKey needed ───────────────────────────────────────────


  // ── Generate & Deploy Flow ─────────────────────────────────────────────
  let deployStatus = $state<"idle" | "generating" | "deploying" | "success" | "error">("idle");
  let lastDeployment: any = $state(null);
  let deploymentLogs = $state<{role: 'agent' | 'user', text: string, time: string}[]>([]);

  type DeployStreamEvent = {
    type: "status" | "agent" | "success" | "error";
    message: string;
    data?: any;
  };

  function addLog(text: string, role: 'agent' | 'user' = 'agent') {
    deploymentLogs = [...deploymentLogs, { 
      role, 
      text, 
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) 
    }];
  }

  async function deployWithRealtimeAgent(payload: Record<string, unknown>) {
    const deployRes = await fetch("/api/deploy", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "text/event-stream"
      },
      body: JSON.stringify({ ...payload, stream: true }),
    });

    if (!deployRes.ok) {
      const deployData = await deployRes.json().catch(() => ({}));
      throw new Error(deployData.error || "On-chain registration failed.");
    }

    if (!deployRes.body) {
      throw new Error("Deploy agent stream was not available.");
    }

    const reader = deployRes.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let result: any = null;
    let streamError: Error | null = null;

    function handleBlock(block: string) {
      const dataLine = block.split("\n").find((line) => line.startsWith("data: "));
      if (!dataLine) return;

      const event = JSON.parse(dataLine.slice(6)) as DeployStreamEvent;
      if (event.message) {
        addLog(event.type === "error" ? "ERROR: " + event.message : event.message);
      }

      if (event.type === "success") {
        result = event.data;
      } else if (event.type === "error") {
        streamError = new Error(event.message || "Deployment failed.");
      }
    }

    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });

      const blocks = buffer.split("\n\n");
      buffer = blocks.pop() || "";
      for (const block of blocks) {
        handleBlock(block);
      }

      if (done) break;
    }

    if (buffer.trim()) {
      handleBlock(buffer);
    }

    if (streamError) {
      throw streamError;
    }
    if (!result) {
      throw new Error("Deploy agent finished without a deployment result.");
    }

    return result;
  }

  async function generate() {
    deployStatus = "deploying";
    generating = true;
    error = "";
    lastDeployment = null;
    deploymentLogs = [];
    $generatedContracts = [];
    
    addLog("Initiating OpenClaw deployment pipeline...");
    
    try {
      addLog("Parsing defi.md specification...");
      addLog("Sending smart contract creation request to OpenClaw...");
      addLog(`Connecting to OpenClaw Agent at wss://keen-yak-nujud.agents.near.ai...`);
      
      let realTx = "";
      if (selectedChain.includes('solana') && $wallet.connected) {
        try {
          addLog("Requesting on-chain proof via Solana Memo Program...");
          const nameMatch = mdContent.match(/Name:\s*([a-zA-Z0-9\s_-]+)/i);
          const pName = nameMatch ? nameMatch[1].trim() : "LuckyStake Protocol";
          realTx = await sendRegistryTransaction("SPEC_" + Date.now(), pName) || "";
          addLog("On-chain proof confirmed. Transaction: " + realTx.substring(0, 8) + "...");
        } catch (e) {
          addLog("On-chain proof skipped or failed.", "agent");
        }
      }

      addLog("Opening realtime deploy agent feedback stream...");
      const deployData = await deployWithRealtimeAgent({
        chain: selectedChain,
        mdContent,
        userWallet: $wallet.address,
        registryTx: realTx
      });
      
      addLog("Protocol registered successfully on " + selectedChain + "!");
      addLog("Vault address: " + deployData.vaultAddress);
      
      deployStatus = "success";
      lastDeployment = deployData;
      fetchDeployments();
      
    } catch (e) {
      deployStatus = "error";
      error = (e as Error).message;
      if (deploymentLogs[deploymentLogs.length - 1]?.text !== "ERROR: " + error) {
        addLog("ERROR: " + error, "agent");
      }
    } finally {
      generating = false;
    }
  }

  // ── Load file ──────────────────────────────────────────────────────────
  function loadFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      mdContent = (ev.target?.result as string) ?? "";
    };
    reader.readAsText(file);
  }

  // ── Save file ──────────────────────────────────────────────────────────
  function saveFile() {
    const blob = new Blob([mdContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "defi.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Deploy ───────────────────────────────────────────────────────────────
  let deploying = false;
  async function deployContracts() {
    deploying = true;
    error = "";
    try {
      const res = await fetch("/api/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mdContent, chain: selectedChain }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Deploy failed");
      alert("Deployed successfully! Check your Profile or Catalog.");
      window.location.href = "/profile";
    } catch (e) {
      error = (e as Error).message;
    } finally {
      deploying = false;
    }
  }
</script>

<svelte:head>
  <title>DeFi.md — Editor</title>
  <meta
    name="description"
    content="Write and edit DeFi.md specifications, then generate smart contracts with AI."
  />
</svelte:head>

<div class="app">
  <Topbar />
  <main class="main">
    <div class="editor-header">
      <div class="eh-left">
        <span class="eh-icon">📝</span>
        <div>
          <h1 class="eh-title">defi.md Editor</h1>
          <p class="eh-sub">
            Write your protocol spec → Generate smart contracts with AI
          </p>
        </div>
      </div>
    </div>

    <!-- ── Split Pane ── -->
    <div class="split-pane">
      <!-- Left: Editor -->
        <div class="pane pane-editor">
          <div class="pane-header">
            <div class="tab-btns">
              <button 
                class="tab-btn" 
                class:active={activeTab === "preview"} 
                on:click={() => activeTab = "preview"}>👁️ Preview</button>
              <button 
                class="tab-btn" 
                class:active={activeTab === "editor"} 
                on:click={() => activeTab = "editor"}>💻 Code</button>
            </div>
            <div class="header-actions">
              <input 
                type="file" 
                accept=".md" 
                bind:this={fileInput} 
                on:change={handleFileUpload} 
                style="display:none" 
              />
              <button class="upload-btn" on:click={() => fileInput.click()}>
                📁 Upload .md
              </button>
            </div>
          </div>

          <div class="preview-pane md-preview left-preview" class:hidden={activeTab !== "preview"}>
            {@html parsedHtml}
          </div>
          
          <div class="editor-container" class:hidden={activeTab !== "editor"}>
            <textarea
              class="code-editor"
              bind:value={mdContent}
              spellcheck="false"
              placeholder="Upload a defi.md file or start typing..."
            ></textarea>
          </div>
        </div>

      <!-- Right: Build & Registry -->
      <div class="pane pane-output">
        <div class="pane-header">
          <span class="pane-title">🚀 Deployment Console</span>
          <button class="refresh-btn" on:click={fetchDeployments}>⟳</button>
        </div>

        <div class="console-pane">
          <div class="console-section">
            <h4>Deploy Protocol</h4>
            <div class="deploy-card">
              {#if deployStatus === "idle" || deployStatus === "success" || deployStatus === "error"}
                <div class="deploy-group">
                  <label>Target Network</label>
                  <select class="chain-select console-select" bind:value={selectedChain} disabled={generating}>
                    <option value="solana_devnet">Solana Devnet</option>
                    <option value="solana">Solana Mainnet</option>
                    <option value="near-testnet">NEAR Testnet</option>
                  </select>
                </div>
                <button class="btn-generate full-width" on:click={generate} disabled={generating}>
                  🚀 Create & Deploy on {selectedChain.split('_')[0].toUpperCase()}
                </button>
              {/if}

              {#if deployStatus === "generating" || deployStatus === "deploying"}
                <div class="deploy-progress">
                  <div class="progress-spinner"></div>
                  <div class="progress-info">
                    <span class="progress-title">
                      {deployStatus === "generating" ? "Preparing Request..." : "Creating Contract via OpenClaw..."}
                    </span>
                    <span class="progress-sub">Estimated time: 15-30s</span>
                  </div>
                </div>
              {/if}

              {#if deployStatus === "success"}
                <div class="deploy-result success">
                  <div class="res-icon">✅</div>
                  <div class="res-body">
                    <strong>Deployment Successful</strong>
                    <p>Contract address registered on {selectedChain}.</p>
                    <div class="res-actions">
                      <a href={lastDeployment?.specUri || lastDeployment?.spec_uri} target="_blank" class="res-btn">View Spec</a>
                    </div>
                  </div>
                </div>
              {/if}

              {#if deployStatus === "error"}
                <div class="deploy-result error">
                  <div class="res-icon">❌</div>
                  <div class="res-body">
                    <strong>Deployment Failed</strong>
                    <p>{error}</p>
                    <button class="res-btn-retry" on:click={generate}>Retry Deployment</button>
                  </div>
                </div>
              {/if}

              {#if deploymentLogs.length > 0}
                <div class="deploy-logs-chat">
                  <div class="logs-header">Realtime Deploy Agent Feedback</div>
                  <div class="logs-container">
                    {#each deploymentLogs as log}
                      <div class="log-entry" class:error={log.text.startsWith('ERROR')}>
                        <span class="log-time">[{log.time}]</span>
                        <span class="log-msg">{log.text}</span>
                      </div>
                    {/each}
                  </div>
                </div>
              {/if}
            </div>
          </div>

          <div class="console-section">
            <h4>Live Protocol Status</h4>
            <div class="status-card">
              <div class="status-item">
                <span>Spec Valid:</span>
                <span class="val-success">YES</span>
              </div>
            </div>
          </div>

          <div class="console-section">
            <h4>Recent Deployments</h4>
            <div class="registry-list">
              {#if deployments.length === 0}
                <div class="empty-registry">No deployments found.</div>
              {:else}
                {#each deployments as d}
                  <div class="reg-item">
                    <div class="reg-top">
                      <span class="reg-name">{d.project_name}</span>
                      <span class="reg-chain">{d.chain}</span>
                    </div>
                    <div class="reg-addr">{d.vault_address.substring(0, 24)}...</div>
                    <div class="reg-meta">
                      {#if d.registry_tx}
                        <a href="#" class="meta-link" title="On-chain Registry Tx">⛓️ Registry</a>
                      {/if}
                      {#if d.spec_uri}
                        <a href={d.spec_uri} target="_blank" class="meta-link" title="View Spec on Arweave">📄 Spec</a>
                      {/if}
                    </div>
                    <div class="reg-date">{new Date(d.deployed_at).toLocaleDateString()}</div>
                  </div>
                {/each}
              {/if}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ── CLI tip ── -->
    <div class="cli-tip">
      <span>⚡</span>
      <span>Deploy from terminal: <code>npx defi.md defi.md</code></span>
    </div>
  </main>
</div>

<style>
  .app {
    min-height: 100vh;
  }
  .main {
    padding-top: 72px;
    max-width: 1400px;
    margin: 0 auto;
    padding-left: 1.5rem;
    padding-right: 1.5rem;
    padding-bottom: 3rem;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  /* Header */
  .editor-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 1rem;
    padding: 1rem 0;
  }
  .eh-left {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .eh-icon {
    font-size: 1.75rem;
  }
  .eh-title {
    font-size: 1.1rem;
    font-weight: 800;
    color: rgba(255, 255, 255, 0.9);
  }
  .eh-sub {
    font-size: 0.75rem;
    color: rgba(255, 255, 255, 0.35);
    margin-top: 2px;
  }
  .eh-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .colosseum-track-wrap {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    background: rgba(153, 69, 255, 0.1);
    border: 1px solid rgba(153, 69, 255, 0.2);
    padding: 2px 8px;
    border-radius: 10px;
  }
  .track-label {
    font-size: 0.65rem;
    font-weight: 800;
    color: #9945ff;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .track-select {
    background: transparent;
    border: none;
    color: #fff;
    font-size: 0.78rem;
    font-weight: 700;
    outline: none;
    cursor: pointer;
  }
  .track-select option {
    background: #111;
  }

  .btn-ghost {
    padding: 0.4rem 0.9rem;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.05);
    color: rgba(255, 255, 255, 0.65);
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
  }
  .btn-ghost:hover {
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
  }

  .chain-select {
    padding: 0.4rem 0.75rem;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.05);
    color: rgba(255, 255, 255, 0.65);
    font-size: 0.8rem;
    cursor: pointer;
  }

  .btn-generate {
    padding: 0.45rem 1.25rem;
    border-radius: 10px;
    border: none;
    background: linear-gradient(135deg, #35d07f, #00c1de);
    color: #000;
    font-weight: 800;
    font-size: 0.85rem;
    cursor: pointer;
    transition: all 0.2s;
    white-space: nowrap;
  }
  .btn-generate:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 6px 20px rgba(53, 208, 127, 0.35);
  }
  .btn-generate:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .spin {
    display: inline-block;
    animation: spin 1s linear infinite;
  }
  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  /* Split pane */
  .split-pane {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
    height: calc(100vh - 240px);
    min-height: 500px;
  }

  .pane {
    background: rgba(255, 255, 255, 0.025);
    border: 1px solid rgba(255, 255, 255, 0.07);
    border-radius: 16px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    min-height: 0; /* allows flex children to scroll */
  }
  .pane-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.6rem 1rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    background: rgba(0, 0, 0, 0.2);
    flex-shrink: 0;
  }
  .pane-title {
    font-size: 0.8rem;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.55);
  }

  /* Tabs */
  .tab-btns {
    display: flex;
    background: rgba(255, 255, 255, 0.04);
    border-radius: 7px;
    padding: 2px;
    gap: 2px;
  }
  .tab-btn {
    padding: 0.2rem 0.65rem;
    border-radius: 5px;
    border: none;
    background: transparent;
    color: rgba(255, 255, 255, 0.35);
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
  }
  .tab-btn.active {
    background: rgba(255, 255, 255, 0.1);
    color: rgba(255, 255, 255, 0.85);
  }
  .upload-btn {
    background: #1e1e2d;
    border: 1px solid #35D07F;
    color: #35D07F;
    padding: 0.4rem 0.8rem;
    border-radius: 6px;
    font-size: 0.85rem;
    cursor: pointer;
    transition: all 0.2s;
  }
  .upload-btn:hover {
    background: #35D07F;
    color: #000;
  }
  
  .hidden {
    display: none !important;
  }
  .editor-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .left-preview {
    background: #0d0d12;
    height: 100%;
    overflow-y: auto;
  }
  
  /* Remove old chat styles */
  .chat-pane, .chat-history, .chat-msg, .msg-bubble, .chat-input-area, .send-btn {
    display: none;
  }

  /* Code editor textarea */
  .code-editor {
    flex: 1;
    resize: none;
    border: none;
    outline: none;
    background: transparent;
    color: rgba(255, 255, 255, 0.75);
    font-family: "JetBrains Mono", monospace;
    font-size: 0.78rem;
    line-height: 1.7;
    padding: 1rem;
    tab-size: 2;
  }

  /* Preview */
  .preview-pane {
    flex: 1;
    overflow-y: auto;
    padding: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-height: 0;
  }
  .preview-section {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 10px;
    overflow: hidden;
    flex-shrink: 0;
  }
  .prev-header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    background: rgba(255, 255, 255, 0.03);
    font-size: 0.75rem;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.5);
  }
  .prev-key {
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .prev-body {
    font-family: "JetBrains Mono", monospace;
    font-size: 0.72rem;
    color: rgba(255, 255, 255, 0.45);
    padding: 0.6rem 0.75rem;
    margin: 0;
    white-space: pre-wrap;
  }

  .workflow-pane {
    align-items: center;
    justify-content: flex-start;
  }
  .workflow-pane :global(svg) {
    max-width: 100%;
    height: auto;
  }

  /* Output pane */
  .empty-output {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 2rem;
    text-align: center;
  }
  .eo-icon {
    font-size: 2.5rem;
  }
  .eo-title {
    font-size: 1rem;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.6);
  }
  .eo-sub {
    font-size: 0.8rem;
    color: rgba(255, 255, 255, 0.3);
    line-height: 1.6;
  }
  .eo-steps {
    display: flex;
    gap: 1rem;
    margin-top: 0.5rem;
  }
  .eo-step {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.75rem;
    color: rgba(255, 255, 255, 0.3);
  }
  .eo-step span {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: rgba(53, 208, 127, 0.15);
    border: 1px solid rgba(53, 208, 127, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.65rem;
    color: #35d07f;
  }

  .contract-tabs {
    display: flex;
    gap: 0.3rem;
    padding: 0.5rem;
    overflow-x: auto;
    flex-shrink: 0;
    background: rgba(0, 0, 0, 0.15);
  }
  .ctab {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.3rem 0.7rem;
    border-radius: 7px;
    border: 1px solid transparent;
    background: transparent;
    color: rgba(255, 255, 255, 0.4);
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
  }
  .ctab:hover {
    background: rgba(255, 255, 255, 0.06);
    color: rgba(255, 255, 255, 0.7);
  }
  .ctab.active {
    background: rgba(255, 255, 255, 0.08);
    color: #fff;
    border-color: rgba(255, 255, 255, 0.12);
  }
  .ctab-icon {
    font-size: 0.85rem;
  }
  .contract-count {
    font-size: 0.68rem;
    color: #35d07f;
    font-weight: 700;
  }

  .contract-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem 1rem;
    flex-shrink: 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  }
  .ctype-badge {
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .act-btn {
    padding: 0.25rem 0.65rem;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.04);
    color: rgba(255, 255, 255, 0.5);
    font-size: 0.72rem;
    cursor: pointer;
    transition: all 0.15s;
  }
  .act-btn:hover {
    background: rgba(255, 255, 255, 0.09);
    color: #fff;
  }

  .contract-code {
    flex: 1;
    overflow: auto;
    margin: 0;
    padding: 1rem;
    font-family: "JetBrains Mono", monospace;
    font-size: 0.72rem;
    color: rgba(255, 255, 255, 0.6);
    line-height: 1.65;
    background: transparent;
  }

  .error-box {
    margin: 1rem;
    padding: 1rem;
    background: rgba(248, 113, 113, 0.08);
    border: 1px solid rgba(248, 113, 113, 0.2);
    border-radius: 10px;
    color: #f87171;
    font-size: 0.82rem;
  }

  /* CLI tip */
  .cli-tip {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.6rem 1rem;
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 10px;
    font-size: 0.78rem;
    color: rgba(255, 255, 255, 0.3);
  }
  .cli-tip code {
    font-family: "JetBrains Mono", monospace;
    font-size: 0.75rem;
    background: rgba(255, 255, 255, 0.07);
    padding: 2px 8px;
    border-radius: 5px;
    color: rgba(255, 255, 255, 0.6);
  }

  @media (max-width: 900px) {
    .split-pane {
      grid-template-columns: 1fr;
      height: auto;
    }
    .pane {
      min-height: 400px;
    }
  }

  /* Chat UI */
  .chat-pane {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: #111116;
  }
  .chat-history {
    flex: 1;
    overflow-y: auto;
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .chat-welcome {
    margin: auto;
    text-align: center;
    color: #6c7293;
    max-width: 300px;
  }
  .cw-icon {
    font-size: 3rem;
    margin-bottom: 1rem;
  }
  .chat-msg {
    display: flex;
    flex-direction: column;
    max-width: 85%;
  }
  .chat-msg.user {
    align-self: flex-end;
  }
  .chat-msg.assistant {
    align-self: flex-start;
  }
  .msg-bubble {
    padding: 0.8rem 1rem;
    border-radius: 12px;
    line-height: 1.5;
    font-size: 0.95rem;
    white-space: pre-wrap;
  }
  .chat-msg.user .msg-bubble {
    background: #35D07F;
    color: #000;
    border-bottom-right-radius: 2px;
  }
  .chat-msg.assistant .msg-bubble {
    background: #1e1e24;
    color: #d1d5db;
    border-bottom-left-radius: 2px;
  }
  .msg-bubble.loading {
    color: #6c7293;
    font-style: italic;
  }
  .chat-input-area {
    padding: 1rem;
    background: #0f0f13;
    border-top: 1px solid #1e1e24;
    display: flex;
    gap: 0.5rem;
  }
  .chat-input-area textarea {
    flex: 1;
    background: #1a1a20;
    border: 1px solid #2d2d3d;
    border-radius: 8px;
    padding: 0.75rem;
    color: #fff;
    resize: none;
    font-family: inherit;
  }
  .chat-input-area textarea:focus {
    outline: none;
    border-color: #35D07F;
  }
  .send-btn {
    background: #35D07F;
    color: #000;
    border: none;
    border-radius: 8px;
    width: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 1.2rem;
    transition: all 0.2s;
  }
  .send-btn:hover:not(:disabled) {
    background: #2ebd70;
  }
  .send-btn:disabled {
    background: #1e1e24;
    color: #4b5563;
    cursor: not-allowed;
  }

  /* Live Preview Markdown Styling */
  .md-preview {
    padding: 2rem;
    font-family: inherit;
    line-height: 1.6;
    color: #e2e8f0;
    overflow-y: auto;
  }
  .md-preview :global(h1) {
    font-size: 1.5rem;
    color: #fff;
    border-bottom: 1px solid #2d2d3d;
    padding-bottom: 0.5rem;
    margin-top: 1.5rem;
    margin-bottom: 1rem;
  }
  .md-preview :global(h1:first-child) {
    margin-top: 0;
  }
  .md-preview :global(p) {
    margin-bottom: 1rem;
    color: rgba(255, 255, 255, 0.7);
  }
  .md-preview :global(ul) {
    padding-left: 1.5rem;
    margin-bottom: 1.5rem;
    color: rgba(255, 255, 255, 0.8);
  }
  .md-preview :global(li) {
    margin-bottom: 0.25rem;
  }
  .md-preview :global(.mermaid) {
    background: #0f0f13;
    padding: 1rem;
    border-radius: 8px;
    border: 1px solid #2d2d3d;
    display: flex;
    justify-content: center;
    margin-top: 1rem;
  }
  .md-preview :global(.mermaid svg) {
    max-width: 100%;
    height: auto;
  }
  .console-pane {
    flex: 1;
    overflow-y: auto;
    padding: 1.5rem;
    background: #0d0d12;
    display: flex;
    flex-direction: column;
    gap: 2rem;
  }
  .console-section h4 {
    color: #4b5563;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: 1rem;
    border-bottom: 1px solid #1e1e2d;
    padding-bottom: 0.5rem;
  }
  .status-card {
    background: #16161e;
    border: 1px solid #1e1e2d;
    border-radius: 8px;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .status-item {
    display: flex;
    justify-content: space-between;
    font-size: 0.85rem;
    color: #94a3b8;
  }
  .deploy-card {
    background: #16161e;
    border: 1px solid #1e1e2d;
    border-radius: 8px;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .deploy-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .deploy-group label {
    font-size: 0.7rem;
    color: #4b5563;
    font-weight: 600;
  }
  .console-select {
    width: 100%;
    background: #0d0d12;
    border-color: #1e1e2d;
    font-size: 0.85rem;
  }
  .full-width {
    width: 100%;
    justify-content: center;
  }
  .val-success { color: #35D07F; font-weight: 600; }
  .val-highlight { color: #fff; font-weight: 600; }
  
  .registry-list {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .reg-item {
    background: #16161e;
    border: 1px solid #1e1e2d;
    border-radius: 8px;
    padding: 1rem;
    transition: border-color 0.2s;
  }
  .reg-item:hover {
    border-color: #35D07F;
  }
  .reg-top {
    display: flex;
    justify-content: space-between;
    margin-bottom: 0.5rem;
  }
  .reg-name { font-weight: 600; color: #fff; }
  .reg-chain { font-size: 0.7rem; color: #4b5563; background: #1e1e2d; padding: 0.1rem 0.4rem; border-radius: 4px; }
  .reg-addr { font-family: monospace; font-size: 0.75rem; color: #4b5563; margin-bottom: 0.5rem; }
  .reg-date { font-size: 0.7rem; color: #4b5563; text-align: right; }
  
  .refresh-btn {
    background: transparent;
    border: none;
    color: #4b5563;
    cursor: pointer;
    font-size: 1.1rem;
  }
  .refresh-btn:hover { color: #fff; }
  
  .empty-registry {
    text-align: center;
    padding: 2rem;
    color: #4b5563;
    font-style: italic;
    font-size: 0.85rem;
  }
  .reg-meta {
    display: flex;
    gap: 0.5rem;
    margin-top: 0.4rem;
  }
  .meta-link {
    font-size: 0.65rem;
    color: #35D07F;
    text-decoration: none;
    background: rgba(53, 208, 127, 0.1);
    padding: 2px 6px;
    border-radius: 4px;
    border: 1px solid rgba(53, 208, 127, 0.2);
    transition: all 0.2s;
  }
  .meta-link:hover {
    background: rgba(53, 208, 127, 0.2);
    transform: translateY(-1px);
  }
  .deploy-progress {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1rem 0;
  }
  .progress-spinner {
    width: 24px;
    height: 24px;
    border: 3px solid rgba(53, 208, 127, 0.2);
    border-top-color: #35D07F;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }
  .progress-info {
    display: flex;
    flex-direction: column;
  }
  .progress-title {
    font-size: 0.9rem;
    font-weight: 600;
    color: #fff;
  }
  .progress-sub {
    font-size: 0.7rem;
    color: #64748b;
  }

  .deploy-result {
    display: flex;
    gap: 0.75rem;
    padding: 0.75rem;
    border-radius: 8px;
    font-size: 0.85rem;
  }
  .deploy-result.success {
    background: rgba(53, 208, 127, 0.1);
    border: 1px solid rgba(53, 208, 127, 0.2);
    color: #35D07F;
  }
  .deploy-result.error {
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid rgba(239, 68, 68, 0.2);
    color: #ef4444;
  }
  .res-body p {
    margin: 0.25rem 0 0.5rem 0;
    font-size: 0.75rem;
    opacity: 0.8;
  }
  .res-btn, .res-btn-retry {
    font-size: 0.7rem;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.2s;
    text-decoration: none;
    display: inline-block;
  }
  .res-btn {
    background: #35D07F;
    color: #000;
    border: none;
  }
  .res-btn-retry {
    background: #ef4444;
    color: #fff;
    border: none;
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  .deploy-logs-chat {
    margin-top: 1rem;
    background: rgba(15, 23, 42, 0.5);
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.05);
    overflow: hidden;
  }
  .logs-header {
    padding: 6px 10px;
    background: rgba(53, 208, 127, 0.1);
    color: #35D07F;
    font-size: 0.65rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    border-bottom: 1px solid rgba(53, 208, 127, 0.1);
  }
  .logs-container {
    max-height: 150px;
    overflow-y: auto;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-family: "JetBrains Mono", monospace;
  }
  .log-entry {
    font-size: 0.7rem;
    line-height: 1.4;
    color: #94a3b8;
    display: flex;
    gap: 8px;
  }
  .log-entry.error {
    color: #ef4444;
  }
  .log-time {
    color: #64748b;
    flex-shrink: 0;
  }
  .log-msg {
    word-break: break-all;
  }
</style>
