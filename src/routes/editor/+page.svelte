<script lang="ts">
  import { onMount } from 'svelte';
  import Topbar from '$lib/components/Topbar.svelte';

  // ── State ──────────────────────────────────────────────────────────────
  let mdContent = `---
spec: defi-md/v1

project:
  name: MyProtocol
  symbol: MYP
  version: 0.1.0
  category:
    - staking
    - yield
  status: experimental

chains:
  primary: celo
  supported:
    - celo
    - base

tokens:
  deposit:
    - symbol: USDC
      decimals: 6
  rewards:
    - symbol: WLD
      decimals: 18

receipt_token:
  symbol: stMYP

standards:
  vault: ERC4626

---

# modules

modules:
  vault:
    enabled: true
  rewards:
    enabled: true
  automation:
    enabled: true

---

# vault

vault:
  asset: USDC
  limits:
    min_deposit: 10
    max_wallet: 100000
  withdrawal:
    delay: 24h
    queue: true

---

# strategy

strategy:
  type: stable_lending
  providers:
    - aave
    - morpho
  allocation:
    aave: 70
    morpho: 30
`;

  let selectedChain = 'alfajores';
  let generating = false;
  let generated: { name: string; filename: string; type: string; content: string }[] = [];
  let activeContract = 0;
  let error = '';
  let activeTab: 'editor' | 'preview' = 'editor';
  let previewSections: { key: string; icon: string; value: string }[] = [];

  // ── Parsed preview ─────────────────────────────────────────────────────
  function buildPreview() {
    previewSections = [];
    const lines = mdContent.split('\n');
    let current = '';
    let currentKey = '';

    for (const line of lines) {
      if (line.startsWith('# ')) {
        if (currentKey) previewSections.push({ key: currentKey, icon: iconFor(currentKey), value: current.trim() });
        currentKey = line.replace('# ', '').toLowerCase();
        current = '';
      } else {
        current += line + '\n';
      }
    }
    if (currentKey) previewSections.push({ key: currentKey, icon: iconFor(currentKey), value: current.trim() });
  }

  function iconFor(key: string) {
    const icons: Record<string, string> = { vault: '🏦', strategy: '⚙️', rewards: '🎁', modules: '🧩', security: '🔐', automation: '🤖', oracles: '🔮' };
    return icons[key] ?? '📄';
  }

  $: if (mdContent) buildPreview();

  // ── Generate contracts ─────────────────────────────────────────────────
  async function generate() {
    generating = true;
    error = '';
    try {
      const res = await fetch('/api/codegen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mdContent, chain: selectedChain })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      generated = data.contracts;
      activeContract = 0;
    } catch (e) {
      error = (e as Error).message;
    } finally {
      generating = false;
    }
  }

  // ── Download as ZIP (using browser download) ───────────────────────────
  function downloadContract(contract: typeof generated[0]) {
    const blob = new Blob([contract.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = contract.filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function copyContract(contract: typeof generated[0]) {
    navigator.clipboard.writeText(contract.content);
  }

  // ── Load file ──────────────────────────────────────────────────────────
  function loadFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => { mdContent = ev.target?.result as string ?? ''; };
    reader.readAsText(file);
  }

  // ── Track Templates ───────────────────────────────────────────────────
  const TRACK_TEMPLATES: Record<string, string> = {
    'none': `---
spec: defi-md/v1
project:
  name: MyProtocol
  symbol: MYP
chains:
  primary: solana
standards:
  vault: Token-2022
---
# modules
modules:
  vault: { enabled: true }
`,
    'defi': `---
spec: defi-md/v1
project:
  name: ColossusYield
  symbol: CYLD
chains:
  primary: solana
standards:
  vault: Token-2022
---
# modules
modules:
  vault: { enabled: true }
  strategy: { enabled: true }
  rewards: { enabled: true }
# strategy
strategy:
  type: liquid_staking
  providers: [jito, marinade]
  allocation: { jito: 60, marinade: 40 }
`,
    'depin': `---
spec: defi-md/v1
project:
  name: HeliGrid
  symbol: HELI
chains:
  primary: solana
---
# modules
modules:
  vault: { enabled: true }
  automation: { enabled: true }
# automation
automation:
  keeper_jobs: [process_compute_rewards, slash_underperformers]
`,
    'ai': `---
spec: defi-md/v1
project:
  name: AgentVault
  symbol: AGNT
chains:
  primary: solana
---
# modules
modules:
  vault: { enabled: true }
  automation: { enabled: true }
  oracles: { enabled: true }
# oracles
oracles:
  providers: [pyth]
  feeds: [AGNT/USD, SOL/USD]
`
  };

  let selectedTrack = 'none';
  function applyTrackTemplate() {
    if (confirm('Load template? Your current spec will be replaced.')) {
      mdContent = TRACK_TEMPLATES[selectedTrack];
      selectedChain = 'solana_devnet';
    }
  }

  // ── Save file ──────────────────────────────────────────────────────────
  function saveFile() {
    const blob = new Blob([mdContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'defi.md';
    a.click();
    URL.revokeObjectURL(url);
  }
</script>

<svelte:head>
  <title>DeFi.md — Editor</title>
  <meta name="description" content="Write and edit DeFi.md specifications, then generate smart contracts with AI." />
</svelte:head>

<div class="app">
  <Topbar />
  <main class="main">

    <!-- ── Header ── -->
    <div class="editor-header">
      <div class="eh-left">
        <span class="eh-icon">📝</span>
        <div>
          <h1 class="eh-title">defi.md Editor</h1>
          <p class="eh-sub">Write your protocol spec → Generate Solidity contracts with AI</p>
        </div>
      </div>
      <div class="eh-actions">
        <div class="colosseum-track-wrap">
          <span class="track-label">🏆 Colosseum:</span>
          <select class="track-select" bind:value={selectedTrack} on:change={applyTrackTemplate}>
            <option value="none">Select Track...</option>
            <option value="defi">DeFi Track</option>
            <option value="depin">DePIN Track</option>
            <option value="ai">AI Track</option>
          </select>
        </div>
        <label class="btn-ghost">
          📂 Open
          <input type="file" accept=".md,.txt" on:change={loadFile} style="display:none" />
        </label>
        <button class="btn-ghost" on:click={saveFile}>💾 Save</button>
        <select class="chain-select" bind:value={selectedChain}>
          <option value="solana_devnet">Solana Devnet</option>
          <option value="solana">Solana Mainnet</option>
          <option value="alfajores">Celo Testnet</option>
          <option value="base_sepolia">Base Testnet</option>
        </select>
        <button class="btn-generate" on:click={generate} disabled={generating}>
          {#if generating}
            <span class="spin">⟳</span> Generating...
          {:else}
            🚀 Generate Program
          {/if}
        </button>
      </div>
    </div>

    <!-- ── Split Pane ── -->
    <div class="split-pane">

      <!-- Left: Editor -->
      <div class="pane pane-editor">
        <div class="pane-header">
          <span class="pane-title">📄 defi.md</span>
          <div class="tab-btns">
            <button class="tab-btn" class:active={activeTab==='editor'} on:click={() => activeTab='editor'}>Edit</button>
            <button class="tab-btn" class:active={activeTab==='preview'} on:click={() => activeTab='preview'}>Preview</button>
          </div>
        </div>

        {#if activeTab === 'editor'}
          <textarea
            class="code-editor"
            bind:value={mdContent}
            spellcheck="false"
            placeholder="Paste or type your defi.md spec here..."
          ></textarea>
        {:else}
          <div class="preview-pane">
            {#each previewSections as sec}
              <div class="preview-section">
                <div class="prev-header">
                  <span>{sec.icon}</span>
                  <span class="prev-key">{sec.key}</span>
                </div>
                <pre class="prev-body">{sec.value}</pre>
              </div>
            {/each}
          </div>
        {/if}
      </div>

      <!-- Right: Generated Contracts -->
      <div class="pane pane-output">
        <div class="pane-header">
          <span class="pane-title">⚡ Generated Contracts</span>
          {#if generated.length}
            <span class="contract-count">{generated.length} files</span>
          {/if}
        </div>

        {#if error}
          <div class="error-box">⚠ {error}</div>
        {:else if !generated.length}
          <div class="empty-output">
            <div class="eo-icon">🤖</div>
            <div class="eo-title">AI Contract Generator</div>
            <div class="eo-sub">Write your defi.md spec on the left,<br>then click <strong>Generate Contracts</strong></div>
            <div class="eo-steps">
              <div class="eo-step"><span>1</span> Write spec</div>
              <div class="eo-step"><span>2</span> Generate</div>
              <div class="eo-step"><span>3</span> Deploy via CLI</div>
            </div>
          </div>
        {:else}
          <!-- Contract tabs -->
          <div class="contract-tabs">
            {#each generated as c, i}
              <button
                class="ctab"
                class:active={activeContract === i}
                on:click={() => activeContract = i}
              >
                <span class="ctab-icon">{c.type === 'test' ? '🧪' : c.type === 'deploy' ? '🚀' : '📜'}</span>
                {c.filename}
              </button>
            {/each}
          </div>

          <!-- Contract content -->
          {#if generated[activeContract]}
            {@const c = generated[activeContract]}
            <div class="contract-actions">
              <span class="ctype-badge" style="color:{c.type==='vault'?'#35D07F':c.type==='test'?'#60a5fa':'#a78bfa'}">{c.type}</span>
              <div style="display:flex;gap:.5rem">
                <button class="act-btn" on:click={() => copyContract(c)}>📋 Copy</button>
                <button class="act-btn" on:click={() => downloadContract(c)}>⬇ Download</button>
              </div>
            </div>
            <pre class="contract-code"><code>{c.content}</code></pre>
          {/if}
        {/if}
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
  .app { min-height:100vh; }
  .main { padding-top:72px; max-width:1400px; margin:0 auto; padding-left:1.5rem; padding-right:1.5rem; padding-bottom:3rem; display:flex; flex-direction:column; gap:1.25rem; }

  /* Header */
  .editor-header { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; padding:1rem 0; }
  .eh-left { display:flex; align-items:center; gap:.75rem; }
  .eh-icon { font-size:1.75rem; }
  .eh-title { font-size:1.1rem; font-weight:800; color:rgba(255,255,255,.9); }
  .eh-sub { font-size:.75rem; color:rgba(255,255,255,.35); margin-top:2px; }
  .eh-actions { display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; }
  .colosseum-track-wrap { display:flex; align-items:center; gap:.5rem; background:rgba(153,69,255,.1); border:1px solid rgba(153,69,255,.2); padding:2px 8px; border-radius:10px; }
  .track-label { font-size:.65rem; font-weight:800; color:#9945FF; text-transform:uppercase; letter-spacing:.05em; }
  .track-select { background:transparent; border:none; color:#fff; font-size:.78rem; font-weight:700; outline:none; cursor:pointer; }
  .track-select option { background:#111; }

  .btn-ghost {
    padding:.4rem .9rem; border-radius:8px; border:1px solid rgba(255,255,255,.1);
    background:rgba(255,255,255,.05); color:rgba(255,255,255,.65); font-size:.8rem;
    font-weight:600; cursor:pointer; transition:all .15s;
  }
  .btn-ghost:hover { background:rgba(255,255,255,.1); color:#fff; }

  .chain-select {
    padding:.4rem .75rem; border-radius:8px; border:1px solid rgba(255,255,255,.1);
    background:rgba(255,255,255,.05); color:rgba(255,255,255,.65); font-size:.8rem; cursor:pointer;
  }

  .btn-generate {
    padding:.45rem 1.25rem; border-radius:10px; border:none;
    background:linear-gradient(135deg,#35D07F,#00C1DE);
    color:#000; font-weight:800; font-size:.85rem; cursor:pointer;
    transition:all .2s; white-space:nowrap;
  }
  .btn-generate:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 6px 20px rgba(53,208,127,.35); }
  .btn-generate:disabled { opacity:.5; cursor:not-allowed; }
  .spin { display:inline-block; animation:spin 1s linear infinite; }
  @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }

  /* Split pane */
  .split-pane { display:grid; grid-template-columns:1fr 1fr; gap:1rem; height:calc(100vh - 240px); min-height:500px; }

  .pane {
    background:rgba(255,255,255,.025);
    border:1px solid rgba(255,255,255,.07); border-radius:16px;
    display:flex; flex-direction:column; overflow:hidden;
  }
  .pane-header {
    display:flex; justify-content:space-between; align-items:center;
    padding:.6rem 1rem; border-bottom:1px solid rgba(255,255,255,.06);
    background:rgba(0,0,0,.2); flex-shrink:0;
  }
  .pane-title { font-size:.8rem; font-weight:700; color:rgba(255,255,255,.55); }

  /* Tabs */
  .tab-btns { display:flex; background:rgba(255,255,255,.04); border-radius:7px; padding:2px; gap:2px; }
  .tab-btn { padding:.2rem .65rem; border-radius:5px; border:none; background:transparent; color:rgba(255,255,255,.35); font-size:.72rem; font-weight:600; cursor:pointer; transition:all .15s; }
  .tab-btn.active { background:rgba(255,255,255,.1); color:rgba(255,255,255,.85); }

  /* Code editor textarea */
  .code-editor {
    flex:1; resize:none; border:none; outline:none;
    background:transparent; color:rgba(255,255,255,.75);
    font-family:'JetBrains Mono',monospace; font-size:.78rem; line-height:1.7;
    padding:1rem; tab-size:2;
  }

  /* Preview */
  .preview-pane { flex:1; overflow-y:auto; padding:.75rem; display:flex; flex-direction:column; gap:.75rem; }
  .preview-section { background:rgba(255,255,255,.03); border:1px solid rgba(255,255,255,.06); border-radius:10px; overflow:hidden; }
  .prev-header { display:flex; align-items:center; gap:.5rem; padding:.5rem .75rem; background:rgba(255,255,255,.03); font-size:.75rem; font-weight:700; color:rgba(255,255,255,.5); }
  .prev-key { text-transform:uppercase; letter-spacing:.05em; }
  .prev-body { font-family:'JetBrains Mono',monospace; font-size:.72rem; color:rgba(255,255,255,.45); padding:.6rem .75rem; margin:0; white-space:pre-wrap; }

  /* Output pane */
  .empty-output { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.75rem; padding:2rem; text-align:center; }
  .eo-icon { font-size:2.5rem; }
  .eo-title { font-size:1rem; font-weight:700; color:rgba(255,255,255,.6); }
  .eo-sub { font-size:.8rem; color:rgba(255,255,255,.3); line-height:1.6; }
  .eo-steps { display:flex; gap:1rem; margin-top:.5rem; }
  .eo-step { display:flex; align-items:center; gap:.4rem; font-size:.75rem; color:rgba(255,255,255,.3); }
  .eo-step span { width:20px; height:20px; border-radius:50%; background:rgba(53,208,127,.15); border:1px solid rgba(53,208,127,.3); display:flex; align-items:center; justify-content:center; font-size:.65rem; color:#35D07F; }

  .contract-tabs { display:flex; gap:.3rem; padding:.5rem; overflow-x:auto; flex-shrink:0; background:rgba(0,0,0,.15); }
  .ctab { display:flex; align-items:center; gap:.35rem; padding:.3rem .7rem; border-radius:7px; border:1px solid transparent; background:transparent; color:rgba(255,255,255,.4); font-size:.72rem; font-weight:600; cursor:pointer; transition:all .15s; white-space:nowrap; }
  .ctab:hover { background:rgba(255,255,255,.06); color:rgba(255,255,255,.7); }
  .ctab.active { background:rgba(255,255,255,.08); color:#fff; border-color:rgba(255,255,255,.12); }
  .ctab-icon { font-size:.85rem; }
  .contract-count { font-size:.68rem; color:#35D07F; font-weight:700; }

  .contract-actions { display:flex; justify-content:space-between; align-items:center; padding:.5rem 1rem; flex-shrink:0; border-bottom:1px solid rgba(255,255,255,.05); }
  .ctype-badge { font-size:.68rem; font-weight:700; text-transform:uppercase; letter-spacing:.06em; }
  .act-btn { padding:.25rem .65rem; border-radius:6px; border:1px solid rgba(255,255,255,.1); background:rgba(255,255,255,.04); color:rgba(255,255,255,.5); font-size:.72rem; cursor:pointer; transition:all .15s; }
  .act-btn:hover { background:rgba(255,255,255,.09); color:#fff; }

  .contract-code { flex:1; overflow:auto; margin:0; padding:1rem; font-family:'JetBrains Mono',monospace; font-size:.72rem; color:rgba(255,255,255,.6); line-height:1.65; background:transparent; }

  .error-box { margin:1rem; padding:1rem; background:rgba(248,113,113,.08); border:1px solid rgba(248,113,113,.2); border-radius:10px; color:#f87171; font-size:.82rem; }

  /* CLI tip */
  .cli-tip { display:flex; align-items:center; gap:.6rem; padding:.6rem 1rem; background:rgba(255,255,255,.02); border:1px solid rgba(255,255,255,.06); border-radius:10px; font-size:.78rem; color:rgba(255,255,255,.3); }
  .cli-tip code { font-family:'JetBrains Mono',monospace; font-size:.75rem; background:rgba(255,255,255,.07); padding:2px 8px; border-radius:5px; color:rgba(255,255,255,.6); }

  @media(max-width:900px) {
    .split-pane { grid-template-columns:1fr; height:auto; }
    .pane { min-height:400px; }
  }
</style>
