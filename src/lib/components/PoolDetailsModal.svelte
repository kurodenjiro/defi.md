<script lang="ts">
  import { createEventDispatcher, onMount } from 'svelte';
  import type { Pool } from '$lib/pools';

  export let pool: Pool;

  const dispatch = createEventDispatcher();

  // Full defi.md content sections mapped to keys
  const defiSections: Record<string, { title: string; icon: string; content: string }> = {
    vault: {
      icon: '🏦', title: 'Vault',
      content: `**Standard:** ERC4626\n**Asset:** USDC\n**Min Deposit:** $10\n**Max Wallet:** $100,000\n**Withdrawal Delay:** 24h (queue enabled)\n**Accounting:** Proportional shares at 1e18 precision\n**Receipt Token:** stMD`
    },
    strategy: {
      icon: '⚙️', title: 'Strategy',
      content: `**Type:** protocol_strategy\n\n**Execution Pipeline:**\n1. lend → 2. harvest → 3. split_yield → 4. distribute_rewards\n\n**Lending Providers:**\n- Aave V3 (70% allocation)\n- Morpho Blue (30% allocation)\n\n**Keeper Automation:** compound · rebalance · distribute_rewards`
    },
    rewards: {
      icon: '🎁', title: 'Rewards',
      content: `**WLD Token**\n- Distribution: Proportional to vault shares\n- Source: Protocol yield harvest\n- Oracle: Pyth WLD/USD feed\n\n**LUCK Token**\n- Distribution: Continuous emission\n- Rate: 0.25 LUCK per second\n- Type: ERC-20 governance/utility token`
    },
    apy: {
      icon: '📈', title: 'APY Formula',
      content: `**Dynamic APY** — updates every 1 hour\n\n**Components:**\n- \`lending_apy\` — from Aave + Morpho yield\n- \`reward_apy\` — from LUCK + WLD emissions\n\n**Total APY Formula:**\n\`\`\`\ntotal_apy = lending_apy + reward_apy\n\`\`\``
    },
    oracle: {
      icon: '🔮', title: 'Oracles',
      content: `**Chainlink**\n- Feed: USDC/USD\n- Used for: deposit valuation, share pricing\n\n**Pyth Network**\n- Feed: WLD/USD\n- Used for: WLD reward USD value calculation\n\nOracles update on every harvest cycle and provide tamper-resistant price feeds for all vault accounting.`
    },
    security: {
      icon: '🔐', title: 'Security',
      content: `**Pausable:** Admin can pause deposits\n**ReentrancyGuard:** All state-changing functions protected\n\n**Multisig:**\n- Enabled: true\n- Required confirmations: 2-of-N\n\n**Emergency Mode:**\n- Deposits: disabled\n- Withdrawals: always allowed\n\n**Admin Permissions:**\n- pause · update_strategy · update_rewards\n\n**Automation Keeper Permissions:**\n- compound`
    },
    automation: {
      icon: '🤖', title: 'Automation',
      content: `**Keeper:** Enabled\n\n**Keeper Jobs:**\n- \`compound\` — auto-compound lending yield\n- \`rebalance\` — rebalance Aave/Morpho allocation\n- \`distribute_rewards\` — push WLD + LUCK to stakers\n\n**Generated Contracts:**\n- KeeperRegistry.sol\n- ERC4626Vault.sol`
    }
  };

  let activeSection = pool.defiFocus[0] ?? 'vault';
  let visible = false;

  onMount(() => { setTimeout(() => visible = true, 10); });

  function close() {
    visible = false;
    setTimeout(() => dispatch('close'), 200);
  }

  function renderMarkdown(md: string): string {
    return md
      .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/^## (.+)$/gm, '<h3>$1</h3>')
      .replace(/^### (.+)$/gm, '<h4>$1</h4>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>')
      .replace(/(<li>.*<\/li>\n?)+/g, s => `<ul>${s}</ul>`)
      .replace(/\n\n/g, '</p><p>')
      .replace(/^(?!<[hupli])/gm, '')
      .replace(/\n/g, '<br>');
  }
</script>

<!-- svelte-ignore a11y-click-events-have-key-events -->
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div class="overlay" class:visible on:click|self={close}>
  <div class="modal" class:visible style="--c: {pool.color}">

    <!-- Modal Header -->
    <div class="modal-header">
      <div class="modal-title">
        <span class="modal-icon">{pool.icon}</span>
        <div>
          <div class="modal-name">{pool.name}</div>
          <div class="modal-sub">defi.md · Protocol Specification</div>
        </div>
      </div>
      <div class="header-right">
        <span class="modal-badge" style="color:{pool.color};border-color:{pool.color}40;background:{pool.color}12">
          {pool.symbol}
        </span>
        <button class="close-btn" on:click={close}>✕</button>
      </div>
    </div>

    <!-- Pool Summary Banner -->
    <div class="summary-banner">
      <div class="sum-item">
        <span class="sum-label">Risk</span>
        <span class="sum-val" style="color:{pool.risk==='low'?'#4ade80':pool.risk==='medium'?'#fbbf24':'#f87171'}">
          {pool.risk.toUpperCase()}
        </span>
      </div>
      <div class="sum-div"></div>
      <div class="sum-item">
        <span class="sum-label">Strategy</span>
        <span class="sum-val">{pool.strategy.replace(/_/g,' ')}</span>
      </div>
      <div class="sum-div"></div>
      <div class="sum-item">
        <span class="sum-label">Vault</span>
        <span class="sum-val">{pool.vaultStandard}</span>
      </div>
      <div class="sum-div"></div>
      <div class="sum-item">
        <span class="sum-label">Chains</span>
        <span class="sum-val">Celo · Base · NEAR</span>
      </div>
    </div>

    <div class="modal-body">
      <!-- Sidebar nav -->
      <nav class="section-nav">
        <div class="nav-label">Sections</div>
        {#each pool.defiFocus as key}
          {@const s = defiSections[key]}
          {#if s}
            <button
              class="nav-btn"
              class:active={activeSection === key}
              style={activeSection === key ? `color:${pool.color};border-color:${pool.color}40;background:${pool.color}0d` : ''}
              on:click={() => activeSection = key}
            >
              <span>{s.icon}</span>
              <span>{s.title}</span>
            </button>
          {/if}
        {/each}

        <!-- Workflows always shown -->
        <div class="nav-divider"></div>
        <div class="nav-label">Workflows</div>
        {#each pool.workflows as wf}
          <div class="wf-item">
            <div class="wf-name">📋 {wf.name}</div>
            <div class="wf-steps">
              {#each wf.steps as step, i}
                <div class="wf-step">
                  <span class="step-num">{i+1}</span>
                  <span>{step.replace(/_/g,' ')}</span>
                </div>
                {#if i < wf.steps.length - 1}
                  <div class="step-arrow">↓</div>
                {/if}
              {/each}
            </div>
          </div>
        {/each}
      </nav>

      <!-- Content -->
      <div class="section-content">
        {#if defiSections[activeSection]}
          {@const sec = defiSections[activeSection]}
          <div class="content-header">
            <span class="content-icon">{sec.icon}</span>
            <h2 class="content-title">{sec.title}</h2>
          </div>
          <div class="content-body markdown" >
            {@html renderMarkdown(sec.content)}
          </div>

          <!-- Extra: show defi.md code block for this section -->
          <div class="raw-spec">
            <div class="raw-label">📄 defi.md source</div>
            <pre class="raw-code"><code># {activeSection}
{activeSection === 'vault' ? `vault:
  asset: USDC
  limits:
    min_deposit: ${pool.minDeposit}
    max_wallet: ${pool.maxWallet}
  withdrawal:
    delay: ${pool.withdrawalDelay}
    queue: true
  accounting:
    shares: proportional
    precision: 1e18` :
activeSection === 'strategy' ? `strategy:
  type: ${pool.strategy}
  execution:
    - lend
    - harvest
    - split_yield
    - distribute_rewards
  providers:
    lending:
      - aave
      - morpho
  allocation:
    aave: ${pool.allocation.aave}
    morpho: ${pool.allocation.morpho}` :
activeSection === 'rewards' ? `rewards:
  tokens:${pool.rewardTokens.map(t => `
    - token: ${t.symbol}
      distribution:
        type: ${t.type}${t.perSecond ? `
      emission:
        per_second: ${t.perSecond}` : ``}
      source:
        - yield`).join('')}` :
activeSection === 'security' ? `security:
  pausable: true
  reentrancy_guard: true
  multisig:
    enabled: true
    confirmations: 2
  emergency_mode:
    disable_deposits: true
    allow_withdrawals: true` :
activeSection === 'automation' ? `automation:
  keeper:
    enabled: true
    jobs:${pool.keeperJobs.map(j => `\n      - ${j}`).join('')}` :
activeSection === 'apy' ? `apy:
  dynamic: true
  update_interval: 1h
  components:${pool.apyComponents.map(c => `\n    ${c}:\n      source: ${c.replace('_apy','_rewards')}`).join('')}
  formulas:
    total_apy:
      expression: |
        ${pool.apyComponents.join('\n        + ')}` :
activeSection === 'oracle' ? `oracle:
  providers:
    - chainlink
    - pyth
  feeds:
    USDC/USD:
      provider: chainlink
    WLD/USD:
      provider: pyth` : '# see defi.md'
}</code></pre>
          </div>
        {/if}
      </div>
    </div>

    <!-- Footer -->
    <div class="modal-footer">
      <div class="footer-meta">
        <span>spec: defi-md/v1</span>
        <span>·</span>
        <span>DeFi.md v0.1.0</span>
        <span>·</span>
        <span>Foundry · OpenZeppelin</span>
      </div>
      <button class="close-footer-btn" on:click={close}>Close</button>
    </div>
  </div>
</div>

<style>
  .overlay {
    position: fixed; inset: 0; z-index: 1000;
    background: rgba(0,0,0,0);
    backdrop-filter: blur(0px);
    display: flex; align-items: center; justify-content: center;
    padding: 1rem;
    transition: background .2s, backdrop-filter .2s;
  }
  .overlay.visible {
    background: rgba(0,0,0,.75);
    backdrop-filter: blur(12px);
  }

  .modal {
    background: linear-gradient(160deg, #0d0d20 0%, #08081a 100%);
    border: 1px solid rgba(255,255,255,.1);
    border-top: 2px solid var(--c);
    border-radius: 24px;
    width: 100%; max-width: 900px;
    max-height: 88vh;
    display: flex; flex-direction: column;
    overflow: hidden;
    transform: translateY(24px) scale(.97);
    opacity: 0;
    transition: transform .25s, opacity .25s;
    box-shadow: 0 32px 80px rgba(0,0,0,.6), 0 0 0 1px var(--c)18;
  }
  .modal.visible { transform: none; opacity: 1; }

  /* Header */
  .modal-header {
    display: flex; justify-content: space-between; align-items: center;
    padding: 1.25rem 1.5rem;
    border-bottom: 1px solid rgba(255,255,255,.07);
    flex-shrink: 0;
  }
  .modal-title { display:flex; align-items:center; gap:.75rem; }
  .modal-icon { font-size:1.75rem; filter:drop-shadow(0 0 10px var(--c)55); }
  .modal-name { font-weight:900; font-size:1.1rem; color:rgba(255,255,255,.9); }
  .modal-sub { font-size:.7rem; color:rgba(255,255,255,.3); font-family:'JetBrains Mono',monospace; margin-top:2px; }
  .header-right { display:flex; align-items:center; gap:.75rem; }
  .modal-badge { font-size:.7rem; font-weight:700; padding:3px 10px; border-radius:8px; border:1px solid; }
  .close-btn { width:32px; height:32px; border-radius:8px; border:1px solid rgba(255,255,255,.1);
    background:rgba(255,255,255,.05); color:rgba(255,255,255,.5); font-size:.9rem;
    cursor:pointer; transition:all .2s; display:flex; align-items:center; justify-content:center; }
  .close-btn:hover { background:rgba(255,80,80,.12); border-color:rgba(255,80,80,.3); color:#f87171; }

  /* Summary */
  .summary-banner {
    display: flex; align-items: center; gap:.5rem;
    padding: .85rem 1.5rem; flex-wrap:wrap;
    background: rgba(255,255,255,.02);
    border-bottom: 1px solid rgba(255,255,255,.06);
    flex-shrink:0;
  }
  .sum-item { display:flex; flex-direction:column; gap:2px; }
  .sum-label { font-size:.6rem; text-transform:uppercase; letter-spacing:.07em; color:rgba(255,255,255,.25); }
  .sum-val { font-size:.8rem; font-weight:700; color:rgba(255,255,255,.75); }
  .sum-div { width:1px; height:28px; background:rgba(255,255,255,.07); margin:0 .5rem; }

  /* Body */
  .modal-body {
    display: flex; flex: 1; overflow: hidden;
  }

  /* Nav */
  .section-nav {
    width: 200px; flex-shrink:0;
    padding: 1rem .75rem;
    border-right: 1px solid rgba(255,255,255,.06);
    overflow-y: auto;
    display: flex; flex-direction:column; gap:.3rem;
    background: rgba(0,0,0,.2);
  }
  .nav-label { font-size:.6rem; text-transform:uppercase; letter-spacing:.08em; color:rgba(255,255,255,.2);
    padding:.5rem .5rem .25rem; }
  .nav-btn {
    display:flex; align-items:center; gap:.5rem;
    padding:.45rem .6rem; border-radius:8px; border:1px solid transparent;
    background:transparent; color:rgba(255,255,255,.45); font-size:.8rem; font-weight:600;
    cursor:pointer; transition:all .15s; text-align:left; width:100%;
  }
  .nav-btn:hover:not(.active) { background:rgba(255,255,255,.04); color:rgba(255,255,255,.7); }
  .nav-divider { height:1px; background:rgba(255,255,255,.06); margin:.5rem 0; }

  /* Workflows */
  .wf-item { margin-bottom:.6rem; }
  .wf-name { font-size:.72rem; font-weight:700; color:rgba(255,255,255,.4); margin-bottom:.3rem; padding-left:.5rem; }
  .wf-steps { display:flex; flex-direction:column; gap:0; padding-left:.75rem; }
  .wf-step { display:flex; align-items:center; gap:.35rem; font-size:.68rem; color:rgba(255,255,255,.3); padding:.15rem 0; }
  .step-num { width:16px; height:16px; border-radius:50%; background:rgba(255,255,255,.06);
    display:flex; align-items:center; justify-content:center; font-size:.58rem; flex-shrink:0; }
  .step-arrow { font-size:.6rem; color:rgba(255,255,255,.15); padding-left:5px; }

  /* Content */
  .section-content { flex:1; overflow-y:auto; padding:1.5rem; display:flex; flex-direction:column; gap:1.25rem; }
  .content-header { display:flex; align-items:center; gap:.6rem; }
  .content-icon { font-size:1.4rem; }
  .content-title { font-size:1.1rem; font-weight:800; color:rgba(255,255,255,.88); }

  .content-body { font-size:.85rem; color:rgba(255,255,255,.55); line-height:1.7; }
  .content-body :global(strong) { color:rgba(255,255,255,.85); }
  .content-body :global(code) {
    font-family:'JetBrains Mono',monospace; font-size:.78rem;
    background:rgba(255,255,255,.06); padding:2px 6px; border-radius:4px;
    color:rgba(255,255,255,.7);
  }
  .content-body :global(pre) {
    background:rgba(0,0,0,.3); border:1px solid rgba(255,255,255,.08);
    border-radius:10px; padding:.85rem 1rem; overflow-x:auto;
    font-family:'JetBrains Mono',monospace; font-size:.76rem;
    color:rgba(255,255,255,.65); line-height:1.6;
  }
  .content-body :global(pre code) { background:none; padding:0; }
  .content-body :global(li) { margin-left:1.1rem; margin-bottom:.2rem; }
  .content-body :global(h3) { font-size:.9rem; font-weight:800; color:rgba(255,255,255,.75); margin:.75rem 0 .25rem; }
  .content-body :global(h4) { font-size:.82rem; font-weight:700; color:rgba(255,255,255,.6); margin:.5rem 0 .15rem; }

  /* Raw spec */
  .raw-spec { margin-top:.5rem; }
  .raw-label { font-size:.65rem; text-transform:uppercase; letter-spacing:.08em; color:rgba(255,255,255,.2); margin-bottom:.5rem; }
  .raw-code {
    background: #060610; border:1px solid rgba(255,255,255,.07);
    border-left:3px solid var(--c)60;
    border-radius:10px; padding:1rem; overflow-x:auto;
    font-family:'JetBrains Mono',monospace; font-size:.74rem;
    color:rgba(255,255,255,.55); line-height:1.7; white-space:pre;
  }

  /* Footer */
  .modal-footer {
    display:flex; justify-content:space-between; align-items:center;
    padding:.9rem 1.5rem; border-top:1px solid rgba(255,255,255,.06);
    flex-shrink:0;
  }
  .footer-meta { display:flex; gap:.5rem; font-size:.68rem; color:rgba(255,255,255,.2);
    font-family:'JetBrains Mono',monospace; }
  .close-footer-btn {
    padding:.45rem 1.1rem; border-radius:9px; border:1px solid rgba(255,255,255,.12);
    background:rgba(255,255,255,.05); color:rgba(255,255,255,.55); font-size:.82rem; font-weight:600;
    cursor:pointer; transition:all .2s;
  }
  .close-footer-btn:hover { background:rgba(255,255,255,.09); color:rgba(255,255,255,.85); }

  @media (max-width:640px) {
    .modal-body { flex-direction:column; }
    .section-nav { width:100%; max-height:120px; flex-direction:row; overflow-x:auto; overflow-y:hidden; padding:.5rem; }
    .nav-label, .nav-divider, .wf-item { display:none; }
    .nav-btn { flex-shrink:0; }
    .sum-div { display:none; }
  }
</style>
