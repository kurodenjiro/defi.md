<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import Topbar from '$lib/components/Topbar.svelte';
  import PoolCard from '$lib/components/PoolCard.svelte';
  import PoolDetailsModal from '$lib/components/PoolDetailsModal.svelte';
  import Portfolio from '$lib/components/Portfolio.svelte';
  import TxHistory from '$lib/components/TxHistory.svelte';
  import { staking } from '$lib/stores/staking';
  import { wallet } from '$lib/stores/wallet';
  import { POOLS, calcPoolApy } from '$lib/pools';
  import type { Pool } from '$lib/pools';

  let selectedPool: Pool | null = null;   // for Details modal
  let chainFilter: 'all' | 'celo' | 'base' | 'near' = 'all';
  let riskFilter: 'all' | 'low' | 'medium' = 'all';
  let sessionTxs: Array<{
    id: string; type: string; asset: string;
    amount: number; chain: string; status: string; created_at: number;
  }> = [];

  let earningsInterval: ReturnType<typeof setInterval>;

  onMount(() => {
    staking.init();
    earningsInterval = setInterval(() => staking.simulateEarnings(), 3600);
  });
  onDestroy(() => { if (earningsInterval) clearInterval(earningsInterval); });

  function onStakeSuccess(e: CustomEvent<{type: string; amount: number; asset: string; pool: string}>) {
    const { type, amount, asset } = e.detail;
    sessionTxs = [{
      id: crypto.randomUUID(),
      type: type === 'stake' ? 'deposit' : 'withdraw',
      asset, amount,
      chain: $wallet.chain,
      status: 'confirmed',
      created_at: Math.floor(Date.now() / 1000)
    }, ...sessionTxs].slice(0, 20);
  }

  $: apyMap = $staking.apyData;
  $: activeChainApy = apyMap[$wallet.chain] ?? apyMap.celo;
  $: filteredPools = POOLS.filter(p => {
    if (riskFilter !== 'all' && p.risk !== riskFilter) return false;
    return true;
  });
  $: totalTvl = Object.values(apyMap).reduce((s, a) => s + a.tvl, 0);
  $: maxPoolApy = Math.max(...POOLS.map(p => calcPoolApy(p.id, activeChainApy.lendingApy, activeChainApy.rewardApy, activeChainApy.lotteryApy)));

  function fmtM(n: number) {
    return n >= 1_000_000 ? `$${(n/1_000_000).toFixed(2)}M` : `$${(n/1000).toFixed(1)}K`;
  }
</script>

<svelte:head>
  <title>DeFi.md — Markdown-Driven Protocol Deployment</title>
  <meta name="description" content="Turn your DeFi specifications into live protocols. Multi-pool staking across Celo, Base and NEAR, powered by AI and Markdown." />
</svelte:head>

<!-- Details Modal -->
{#if selectedPool}
  <PoolDetailsModal pool={selectedPool} on:close={() => selectedPool = null} />
{/if}

<div class="app">
  <Topbar />

  <main class="main">

    <!-- ── Hero ── -->
    <section class="hero">
      <div class="hero-eyebrow">
        <span class="badge-dot"></span>
        Experimental · v0.1.0 · defi-md/v1
      </div>
      <h1 class="hero-title">
        Markdown to Protocol.<br>
        <span class="g-text">AI Powered DeFi.</span>
      </h1>
      <p class="hero-sub">
        Deploy secure yield strategies directly from <code>DeFi.md</code> specifications.
        Automated ERC4626 vaults, yield harvesting, and cross-chain liquidity management.
      </p>

      <div class="hero-stats">
        <div class="hs">
          <div class="hs-val">{fmtM(totalTvl)}</div>
          <div class="hs-lbl">Total Value Locked</div>
        </div>
        <div class="hs-sep"></div>
        <div class="hs">
          <div class="hs-val g-text">{maxPoolApy}%</div>
          <div class="hs-lbl">Max Pool APY</div>
        </div>
        <div class="hs-sep"></div>
        <div class="hs">
          <div class="hs-val">{POOLS.length}</div>
          <div class="hs-lbl">Pool Strategies</div>
        </div>
        <div class="hs-sep"></div>
        <div class="hs">
          <div class="hs-val">3</div>
          <div class="hs-lbl">Chains</div>
        </div>
      </div>
    </section>

    <!-- ── Pool Catalog ── -->
    <section class="section" id="pools">
      <div class="sec-header">
        <div>
          <h2 class="sec-title">Staking Pools</h2>
          <p class="sec-sub">All pools derived from <code>defi.md</code> protocol spec. Click <strong>Details</strong> to view full spec.</p>
        </div>
        <div class="filters">
          <div class="filter-group">
            <span class="filter-label">Risk</span>
            <div class="filter-btns">
              {#each ['all','low','medium'] as r}
                <button class="filter-btn" class:active={riskFilter===r} on:click={() => riskFilter = r as typeof riskFilter}>
                  {r === 'all' ? 'All' : r === 'low' ? '🟢 Low' : '🟡 Med'}
                </button>
              {/each}
            </div>
          </div>
        </div>
      </div>

      {#if !$wallet.connected}
        <div class="connect-banner">
          <div class="cb-icon">🔐</div>
          <div>
            <div class="cb-title">Connect wallet to start staking</div>
            <div class="cb-sub">Powered by Privy — embedded wallets, MetaMask, WalletConnect and more</div>
          </div>
        </div>
      {/if}

      <div class="pools-grid">
        {#each filteredPools as pool (pool.id)}
          <PoolCard
            {pool}
            apyData={activeChainApy}
            on:success={onStakeSuccess}
            on:details={(e) => selectedPool = e.detail}
          />
        {/each}
      </div>

      {#if filteredPools.length === 0}
        <div class="empty-state">No pools match current filters.</div>
      {/if}
    </section>

    <!-- ── Comparison Table ── -->
    <section class="section">
      <div class="sec-header">
        <h2 class="sec-title">Pool Comparison</h2>
        <span class="sec-tag">Based on {($wallet.chain ?? 'celo').toUpperCase()} rates</span>
      </div>
      <div class="cmp-table-wrap">
        <table class="cmp-table">
          <thead>
            <tr>
              <th>Pool</th>
              <th>Risk</th>
              <th>APY</th>
              <th>Lending</th>
              <th>Rewards</th>
              <th>Earns</th>
              <th>Min $</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {#each POOLS as pool}
              {@const apy = calcPoolApy(pool.id, activeChainApy.lendingApy, activeChainApy.rewardApy, activeChainApy.lotteryApy)}
              <tr>
                <td>
                  <div class="cmp-pool">
                    <span>{pool.icon}</span>
                    <span class="cmp-name">{pool.name}</span>
                  </div>
                </td>
                <td>
                  <span class="risk-chip" style="color:{pool.risk==='low'?'#4ade80':'#fbbf24'}">
                    {pool.risk}
                  </span>
                </td>
                <td><strong style="color:{pool.color}">{apy}%</strong></td>
                <td>{pool.apyComponents.includes('lending_apy') ? '✓' : '—'}</td>
                <td>{pool.apyComponents.includes('reward_apy')  ? '✓' : '—'}</td>
                <td>
                  <div class="cmp-tokens">
                    {#each pool.rewardTokens as t}
                      <span class="token-chip">{t.symbol}</span>
                    {/each}
                  </div>
                </td>
                <td>${pool.minDeposit}</td>
                <td>
                  <button class="cmp-detail-btn" style="color:{pool.color};border-color:{pool.color}40"
                    on:click={() => selectedPool = pool}>
                    Details
                  </button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>

    <!-- ── Portfolio ── -->
    <section class="section">
      <Portfolio />
    </section>

    <!-- ── TX History ── -->
    <section class="section">
      <TxHistory transactions={sessionTxs} />
    </section>

    <!-- ── Protocol Strip ── -->
    <section class="proto-strip">
      <div class="proto-item"><span>🏦</span><div><div class="pi-title">Yield</div><div class="pi-val">Aave 70% · Morpho 30%</div></div></div>
      <div class="proto-item"><span>🔮</span><div><div class="pi-title">Oracles</div><div class="pi-val">Chainlink USDC · Pyth WLD</div></div></div>
      <div class="proto-item"><span>🔐</span><div><div class="pi-title">Security</div><div class="pi-val">Pausable · Reentrancy · Multisig</div></div></div>
      <div class="proto-item"><span>🤖</span><div><div class="pi-title">Keeper</div><div class="pi-val">compound · rebalance · distribute rewards</div></div></div>
      <div class="proto-item"><span>📋</span><div><div class="pi-title">Contracts</div><div class="pi-val">Foundry · OpenZeppelin</div></div></div>
    </section>

    <footer class="footer">
      <div class="ft-brand">📄 DeFi.md <span>v0.1.0 · AI to Protocol</span></div>
      <div class="ft-spec">spec: defi-md/v1 · Celo · Base · NEAR</div>
    </footer>
  </main>
</div>

<style>
  .app { position:relative; z-index:1; min-height:100vh; }

  .main {
    padding-top:64px;
    max-width:1280px;
    margin:0 auto;
    padding-left:1.5rem;
    padding-right:1.5rem;
    padding-bottom:4rem;
    display:flex; flex-direction:column; gap:3.5rem;
  }

  /* Hero */
  .hero { display:flex; flex-direction:column; align-items:center; text-align:center; padding:4rem 1rem 1rem; gap:1.25rem; }

  .hero-eyebrow {
    display:flex; align-items:center; gap:.4rem;
    font-size:.72rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase;
    color:rgba(255,255,255,.3); border:1px solid rgba(255,255,255,.07); border-radius:20px; padding:5px 14px;
  }
  .badge-dot { width:6px; height:6px; border-radius:50%; background:#fbbf24; animation:pulse 2s infinite; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }

  .hero-title {
    font-size:clamp(2.4rem,6vw,4.2rem); font-weight:900; line-height:1.1;
    letter-spacing:-.03em; color:rgba(255,255,255,.95);
  }
  .g-text {
    background:linear-gradient(135deg,#35D07F 0%,#00C1DE 50%,#a78bfa 100%);
    -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text;
  }
  .hero-sub { max-width:620px; font-size:.95rem; color:rgba(255,255,255,.4); line-height:1.75; }
  .hero-sub code { font-family:'JetBrains Mono',monospace; font-size:.82rem;
    background:rgba(255,255,255,.06); padding:2px 6px; border-radius:4px; color:rgba(255,255,255,.6); }

  .hero-stats {
    display:flex; align-items:center; gap:2rem; flex-wrap:wrap; justify-content:center;
    margin-top:1rem; padding:1.5rem 2.5rem;
    background:rgba(255,255,255,.025); border:1px solid rgba(255,255,255,.07); border-radius:20px;
  }
  .hs { display:flex; flex-direction:column; align-items:center; gap:.25rem; }
  .hs-val { font-size:1.6rem; font-weight:900; color:rgba(255,255,255,.9); }
  .hs-lbl { font-size:.68rem; color:rgba(255,255,255,.3); text-transform:uppercase; letter-spacing:.06em; }
  .hs-sep { width:1px; height:38px; background:rgba(255,255,255,.07); }

  /* Sections */
  .section { display:flex; flex-direction:column; gap:1.25rem; }
  .sec-header { display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:.75rem; }
  .sec-title { font-size:1.15rem; font-weight:800; color:rgba(255,255,255,.85); }
  .sec-sub { font-size:.78rem; color:rgba(255,255,255,.35); margin-top:.25rem; }
  .sec-sub code { font-family:'JetBrains Mono',monospace; font-size:.74rem; background:rgba(255,255,255,.06); padding:1px 5px; border-radius:3px; }
  .sec-sub strong { color:rgba(255,255,255,.55); }
  .sec-tag { font-size:.72rem; color:rgba(255,255,255,.3); border:1px solid rgba(255,255,255,.07); border-radius:8px; padding:3px 10px; white-space:nowrap; }

  /* Filters */
  .filters { display:flex; gap:1rem; align-items:center; flex-wrap:wrap; }
  .filter-group { display:flex; align-items:center; gap:.5rem; }
  .filter-label { font-size:.7rem; color:rgba(255,255,255,.3); text-transform:uppercase; letter-spacing:.06em; }
  .filter-btns { display:flex; background:rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.08); border-radius:9px; padding:3px; gap:2px; }
  .filter-btn { padding:.3rem .75rem; border-radius:6px; border:none; background:transparent;
    color:rgba(255,255,255,.4); font-size:.78rem; font-weight:600; cursor:pointer; transition:all .2s; }
  .filter-btn.active { background:rgba(255,255,255,.08); color:rgba(255,255,255,.85); border:1px solid rgba(255,255,255,.12); }

  /* Connect banner */
  .connect-banner {
    display:flex; align-items:center; gap:1rem; padding:1.25rem 1.5rem;
    background:linear-gradient(135deg,rgba(53,208,127,.05),rgba(0,193,222,.05));
    border:1px solid rgba(53,208,127,.12); border-radius:16px;
  }
  .cb-icon { font-size:1.75rem; }
  .cb-title { font-weight:700; font-size:.95rem; color:rgba(255,255,255,.75); }
  .cb-sub { font-size:.75rem; color:rgba(255,255,255,.3); margin-top:2px; }

  /* Grids */
  .pools-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(340px,1fr)); gap:1.25rem; }

  .empty-state { text-align:center; color:rgba(255,255,255,.3); padding:2rem; font-size:.9rem; }

  /* Comparison table */
  .cmp-table-wrap { overflow-x:auto; border-radius:16px; border:1px solid rgba(255,255,255,.07); }
  .cmp-table { width:100%; border-collapse:collapse; font-size:.82rem; }
  .cmp-table thead tr {
    background:rgba(255,255,255,.03);
    border-bottom:1px solid rgba(255,255,255,.07);
  }
  .cmp-table th { padding:.75rem 1rem; text-align:left; font-size:.68rem; text-transform:uppercase;
    letter-spacing:.07em; color:rgba(255,255,255,.3); font-weight:700; white-space:nowrap; }
  .cmp-table td { padding:.8rem 1rem; border-bottom:1px solid rgba(255,255,255,.04);
    color:rgba(255,255,255,.6); vertical-align:middle; }
  .cmp-table tr:last-child td { border-bottom:none; }
  .cmp-table tr:hover td { background:rgba(255,255,255,.02); }

  .cmp-pool { display:flex; align-items:center; gap:.5rem; font-weight:700; color:rgba(255,255,255,.8); }
  .cmp-name { white-space:nowrap; }
  .risk-chip { font-size:.7rem; font-weight:700; }
  .cmp-tokens { display:flex; gap:.3rem; flex-wrap:wrap; }
  .token-chip { font-size:.65rem; padding:2px 6px; border-radius:5px;
    background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.08); color:rgba(255,255,255,.5); }
  .cmp-detail-btn {
    padding:4px 12px; border-radius:7px; border:1px solid; background:transparent;
    font-size:.72rem; font-weight:700; cursor:pointer; transition:all .2s;
    white-space:nowrap;
  }
  .cmp-detail-btn:hover { opacity:.75; }

  /* Protocol strip */
  .proto-strip {
    display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:1rem;
    padding:1.5rem; background:rgba(255,255,255,.018); border:1px solid rgba(255,255,255,.06); border-radius:20px;
  }
  .proto-item { display:flex; gap:.65rem; align-items:flex-start; font-size:1.1rem; }
  .pi-title { font-size:.75rem; font-weight:700; color:rgba(255,255,255,.55); margin-bottom:2px; }
  .pi-val   { font-size:.68rem; color:rgba(255,255,255,.28); line-height:1.5; }

  /* Footer */
  .footer {
    display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:.5rem;
    padding-top:2rem; border-top:1px solid rgba(255,255,255,.05);
    font-size:.75rem; color:rgba(255,255,255,.22);
  }
  .ft-brand { font-weight:700; display:flex; align-items:center; gap:.4rem; }
  .ft-brand span { font-weight:400; opacity:.6; }
  .ft-spec { font-family:'JetBrains Mono',monospace; }

  @media(max-width:640px) {
    .hero { padding:3rem .5rem 1rem; }
    .hero-stats { gap:1rem; padding:1rem 1.25rem; }
    .hs-val { font-size:1.25rem; }
    .hs-sep { display:none; }
    .pools-grid { grid-template-columns:1fr; }
  }
</style>
