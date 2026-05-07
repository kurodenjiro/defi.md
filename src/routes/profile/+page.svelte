<script lang="ts">
  import { onMount } from 'svelte';
  import Topbar from '$lib/components/Topbar.svelte';
  import PoolManagerCard from '$lib/components/PoolManagerCard.svelte';
  import FavoriteButton from '$lib/components/FavoriteButton.svelte';
  import { wallet } from '$lib/stores/wallet';
  import { POOLS } from '$lib/pools';

  // ── Types ───────────────────────────────────────────────────────────────
  interface Deployment {
    specHash: string;
    projectName: string;
    chain: string;
    vaultAddress: string;
    deployedAt: number;
    active: boolean;
    specUri?: string;
    apy?: number;
    tvl?: number;
  }

  // ── State ───────────────────────────────────────────────────────────────
  let activeTab: 'pools' | 'favorites' | 'history' = 'pools';
  let myDeployments: Deployment[] = [];
  let favoriteHashes: string[] = [];
  let favoritePools: typeof POOLS = [];

  // ── Mock data for display (real data comes from DefiMdRegistry) ─────────
  // In production: read from on-chain registry using viem
  const MOCK_DEPLOYMENTS: Deployment[] = [
    {
      specHash: '0xabc123def456',
      projectName: 'Safe Yield Protocol',
      chain: 'alfajores',
      vaultAddress: '0x1234567890abcdef1234567890abcdef12345678',
      deployedAt: Math.floor(Date.now()/1000) - 86400 * 7,
      active: true,
      apy: 12.4,
      tvl: 48200,
    },
    {
      specHash: '0xdef789012abc',
      projectName: 'SOL-Yield Spec',
      chain: 'solana',
      vaultAddress: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
      deployedAt: Math.floor(Date.now()/1000) - 86400 * 2,
      active: true,
      apy: 19.8,
      tvl: 125000,
    },
  ];

  const MOCK_HISTORY = [
    { event: 'Registered', pool: 'Safe Yield Protocol', chain: 'alfajores', tx: '0xaaa...bbb', ts: Date.now() - 86400000 * 7 },
    { event: 'Registered', pool: 'SOL-Yield Spec',      chain: 'solana',    tx: '0xccc...ddd', ts: Date.now() - 86400000 * 2 },
    { event: 'Paused',     pool: 'Safe Yield Protocol', chain: 'alfajores', tx: '0xeee...fff', ts: Date.now() - 3600000 },
  ];

  function loadFavorites() {
    try {
      const raw = localStorage.getItem('defimd_favorites');
      favoriteHashes = raw ? JSON.parse(raw) : [];
    } catch { favoriteHashes = []; }
    // Map to pools for display
    favoritePools = POOLS.filter(p => favoriteHashes.includes(p.id));
  }

  onMount(() => {
    myDeployments = MOCK_DEPLOYMENTS;
    loadFavorites();
    // In production: fetch from DefiMdRegistry.getDeployments($wallet.address)
  });

  function handleViewSpec(e: CustomEvent) {
    const dep: Deployment = e.detail;
    alert(`Spec URI: ${dep.specUri ?? 'ipfs://...'}\nSpec Hash: ${dep.specHash}`);
  }

  function handleEdit(e: CustomEvent) {
    const dep: Deployment = e.detail;
    window.location.href = `/editor?spec=${dep.specUri ?? ''}`;
  }

  function handleArchive(e: CustomEvent) {
    const dep: Deployment = e.detail;
    if (confirm(`Archive "${dep.projectName}"? This will deactivate it on-chain.`)) {
      myDeployments = myDeployments.map(d =>
        d.specHash === dep.specHash ? { ...d, active: false } : d
      );
    }
  }

  // ── Stats ───────────────────────────────────────────────────────────────
  $: totalTvl  = myDeployments.reduce((s, d) => s + (d.tvl ?? 0), 0);
  $: avgApy    = myDeployments.length
    ? myDeployments.reduce((s, d) => s + (d.apy ?? 0), 0) / myDeployments.length
    : 0;
  $: activeCount = myDeployments.filter(d => d.active).length;
</script>

<svelte:head>
  <title>DeFi.md — Profile</title>
  <meta name="description" content="Manage your deployed DeFi.md protocols and favorite pools." />
</svelte:head>

<div class="app">
  <Topbar />
  <main class="main">

    <!-- ── Profile Header ── -->
    <div class="profile-header">
      <div class="avatar">
        {$wallet.connected ? $wallet.address.slice(2,4).toUpperCase() : '👤'}
      </div>
      <div class="profile-info">
        {#if $wallet.connected}
          <div class="profile-addr">{$wallet.address.slice(0,6)}...{$wallet.address.slice(-4)}</div>
          <div class="profile-sub">Protocol Deployer · defi-md/v1</div>
        {:else}
          <div class="profile-addr">Not connected</div>
          <div class="profile-sub">Connect wallet to view your protocols</div>
        {/if}
      </div>
      <div class="profile-stats">
        <div class="pstat">
          <div class="pstat-val">{myDeployments.length}</div>
          <div class="pstat-lbl">Protocols</div>
        </div>
        <div class="pstat-sep"></div>
        <div class="pstat">
          <div class="pstat-val" style="color:#4ade80">{activeCount}</div>
          <div class="pstat-lbl">Active</div>
        </div>
        <div class="pstat-sep"></div>
        <div class="pstat">
          <div class="pstat-val">${(totalTvl/1000).toFixed(1)}K</div>
          <div class="pstat-lbl">Total TVL</div>
        </div>
        <div class="pstat-sep"></div>
        <div class="pstat">
          <div class="pstat-val" style="color:#35D07F">{avgApy.toFixed(1)}%</div>
          <div class="pstat-lbl">Avg APY</div>
        </div>
      </div>
    </div>

    <!-- ── Tabs ── -->
    <div class="tabs">
      <button class="tab" class:active={activeTab==='pools'}     on:click={() => activeTab='pools'}>
        📦 My Protocols <span class="tab-count">{myDeployments.length}</span>
      </button>
      <button class="tab" class:active={activeTab==='favorites'} on:click={() => { activeTab='favorites'; loadFavorites(); }}>
        ⭐ Favorites <span class="tab-count">{favoriteHashes.length}</span>
      </button>
      <button class="tab" class:active={activeTab==='history'}   on:click={() => activeTab='history'}>
        📋 History <span class="tab-count">{MOCK_HISTORY.length}</span>
      </button>
    </div>

    <!-- ── My Protocols ── -->
    {#if activeTab === 'pools'}
      {#if !$wallet.connected}
        <div class="connect-prompt">
          <div class="cp-icon">🔐</div>
          <div class="cp-title">Connect your wallet</div>
          <div class="cp-sub">Connect to view your deployed DeFi.md protocols</div>
        </div>
      {:else if myDeployments.length === 0}
        <div class="empty-state">
          <div>📭</div>
          <div>No protocols deployed yet.</div>
          <a href="/editor" class="btn-deploy">🚀 Deploy from Editor</a>
        </div>
      {:else}
        <div class="section-header">
          <h2 class="sec-title">My Deployed Protocols</h2>
          <a href="/editor" class="btn-new">+ New Protocol</a>
        </div>
        <div class="cards-grid">
          {#each myDeployments as dep (dep.specHash)}
            <PoolManagerCard
              deployment={dep}
              on:viewSpec={handleViewSpec}
              on:edit={handleEdit}
              on:archive={handleArchive}
            />
          {/each}
        </div>
      {/if}
    {/if}

    <!-- ── Favorites ── -->
    {#if activeTab === 'favorites'}
      {#if favoriteHashes.length === 0}
        <div class="empty-state">
          <div>☆</div>
          <div>No favorites yet. Star pools from the <a href="/#pools">Pool Catalog</a>.</div>
        </div>
      {:else}
        <div class="section-header">
          <h2 class="sec-title">Starred Protocols</h2>
          <span class="sec-tag">{favoriteHashes.length} saved</span>
        </div>
        <div class="fav-list">
          {#each favoritePools as pool (pool.id)}
            <div class="fav-row" style="border-left:3px solid {pool.color}">
              <span class="fav-icon">{pool.icon}</span>
              <div class="fav-info">
                <div class="fav-name">{pool.name}</div>
                <div class="fav-sub">{pool.symbol} · {pool.strategy.replace(/_/g,' ')}</div>
              </div>
              <div class="fav-badge" style="color:{pool.color}">{pool.badge}</div>
              <FavoriteButton specHash={pool.id} small />
              <a href="/#pools" class="fav-view">View ↗</a>
            </div>
          {/each}
          {#if favoritePools.length < favoriteHashes.length}
            <div class="fav-row fav-external">
              <span>🌐</span>
              <div class="fav-info">
                <div class="fav-name">{favoriteHashes.length - favoritePools.length} external protocol(s)</div>
                <div class="fav-sub">Deployed by other users via defi.md CLI</div>
              </div>
            </div>
          {/if}
        </div>
      {/if}
    {/if}

    <!-- ── History ── -->
    {#if activeTab === 'history'}
      <div class="section-header">
        <h2 class="sec-title">Deployment History</h2>
        <span class="sec-tag">On-chain events</span>
      </div>
      <div class="history-list">
        {#each MOCK_HISTORY as item, i}
          <div class="hist-item">
            <div class="hist-line" class:last={i === MOCK_HISTORY.length - 1}></div>
            <div class="hist-dot" class:green={item.event==='Registered'} class:yellow={item.event==='Paused'}></div>
            <div class="hist-content">
              <div class="hist-event">
                <span class="hist-badge" class:green={item.event==='Registered'} class:yellow={item.event==='Paused'}>
                  {item.event}
                </span>
                <span class="hist-pool">{item.pool}</span>
              </div>
              <div class="hist-meta">
                <span>{item.chain}</span>
                <span>·</span>
                <span>{new Date(item.ts).toLocaleString()}</span>
                <span>·</span>
                <span class="hist-tx">{item.tx}</span>
              </div>
            </div>
          </div>
        {/each}
      </div>
    {/if}

  </main>
</div>

<style>
  .app { min-height:100vh; }
  .main { padding-top:72px; max-width:1200px; margin:0 auto; padding-left:1.5rem; padding-right:1.5rem; padding-bottom:4rem; display:flex; flex-direction:column; gap:1.5rem; }

  /* Profile header */
  .profile-header {
    display:flex; align-items:center; gap:1.25rem; flex-wrap:wrap;
    padding:1.5rem; background:rgba(255,255,255,.025);
    border:1px solid rgba(255,255,255,.07); border-radius:20px;
    margin-top:.5rem;
  }
  .avatar {
    width:56px; height:56px; border-radius:16px;
    background:linear-gradient(135deg,#35D07F,#00C1DE);
    display:flex; align-items:center; justify-content:center;
    font-size:1.25rem; font-weight:900; color:#000; flex-shrink:0;
  }
  .profile-info { flex:1; }
  .profile-addr { font-family:'JetBrains Mono',monospace; font-size:.95rem; font-weight:700; color:rgba(255,255,255,.85); }
  .profile-sub { font-size:.72rem; color:rgba(255,255,255,.3); margin-top:3px; }

  .profile-stats { display:flex; align-items:center; gap:1.25rem; flex-wrap:wrap; }
  .pstat { display:flex; flex-direction:column; align-items:center; gap:2px; }
  .pstat-val { font-size:1.2rem; font-weight:900; color:rgba(255,255,255,.9); }
  .pstat-lbl { font-size:.62rem; color:rgba(255,255,255,.3); text-transform:uppercase; letter-spacing:.05em; }
  .pstat-sep { width:1px; height:32px; background:rgba(255,255,255,.07); }

  /* Tabs */
  .tabs { display:flex; gap:.3rem; background:rgba(255,255,255,.03); border:1px solid rgba(255,255,255,.07); border-radius:12px; padding:4px; width:fit-content; }
  .tab { display:flex; align-items:center; gap:.4rem; padding:.45rem 1rem; border-radius:8px; border:none; background:transparent; color:rgba(255,255,255,.4); font-size:.82rem; font-weight:600; cursor:pointer; transition:all .15s; }
  .tab:hover { color:rgba(255,255,255,.7); }
  .tab.active { background:rgba(255,255,255,.09); color:rgba(255,255,255,.9); border:1px solid rgba(255,255,255,.1); }
  .tab-count { font-size:.65rem; background:rgba(255,255,255,.08); padding:1px 6px; border-radius:5px; }

  /* Section header */
  .section-header { display:flex; justify-content:space-between; align-items:center; }
  .sec-title { font-size:1rem; font-weight:800; color:rgba(255,255,255,.8); }
  .sec-tag { font-size:.72rem; color:rgba(255,255,255,.3); border:1px solid rgba(255,255,255,.07); border-radius:8px; padding:3px 10px; }
  .btn-new { padding:.35rem .9rem; border-radius:8px; border:1px solid rgba(53,208,127,.3); background:rgba(53,208,127,.08); color:#35D07F; font-size:.78rem; font-weight:700; text-decoration:none; transition:all .15s; }
  .btn-new:hover { background:rgba(53,208,127,.15); }

  /* Cards grid */
  .cards-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(320px,1fr)); gap:1rem; }

  /* Empty / connect states */
  .empty-state { display:flex; flex-direction:column; align-items:center; gap:.75rem; padding:3rem; text-align:center; color:rgba(255,255,255,.35); font-size:.9rem; }
  .connect-prompt { display:flex; flex-direction:column; align-items:center; gap:.6rem; padding:3rem; text-align:center; }
  .cp-icon { font-size:2.5rem; }
  .cp-title { font-size:1rem; font-weight:700; color:rgba(255,255,255,.6); }
  .cp-sub { font-size:.8rem; color:rgba(255,255,255,.3); }
  .btn-deploy { padding:.45rem 1.25rem; border-radius:10px; background:linear-gradient(135deg,#35D07F,#00C1DE); color:#000; font-weight:700; font-size:.85rem; text-decoration:none; margin-top:.5rem; }

  /* Favorites */
  .fav-list { display:flex; flex-direction:column; gap:.5rem; }
  .fav-row {
    display:flex; align-items:center; gap:.85rem; padding:.85rem 1rem;
    background:rgba(255,255,255,.025); border:1px solid rgba(255,255,255,.07); border-radius:12px;
    transition:background .15s;
  }
  .fav-row:hover { background:rgba(255,255,255,.04); }
  .fav-external { opacity:.5; }
  .fav-icon { font-size:1.25rem; }
  .fav-info { flex:1; }
  .fav-name { font-size:.88rem; font-weight:700; color:rgba(255,255,255,.8); }
  .fav-sub { font-size:.7rem; color:rgba(255,255,255,.3); margin-top:1px; }
  .fav-badge { font-size:.7rem; font-weight:700; }
  .fav-view { font-size:.75rem; color:rgba(255,255,255,.4); text-decoration:none; padding:.2rem .6rem; border-radius:6px; border:1px solid rgba(255,255,255,.08); transition:all .15s; }
  .fav-view:hover { color:#fff; border-color:rgba(255,255,255,.2); }

  /* History */
  .history-list { display:flex; flex-direction:column; gap:0; padding-left:.75rem; }
  .hist-item { display:flex; align-items:flex-start; gap:1rem; position:relative; padding-bottom:1.25rem; }
  .hist-dot { width:10px; height:10px; border-radius:50%; background:rgba(255,255,255,.2); flex-shrink:0; margin-top:4px; border:2px solid rgba(255,255,255,.1); }
  .hist-dot.green  { background:#35D07F; border-color:#35D07F40; }
  .hist-dot.yellow { background:#fbbf24; border-color:#fbbf2440; }
  .hist-line { position:absolute; left:4px; top:14px; bottom:0; width:2px; background:rgba(255,255,255,.06); }
  .hist-line.last { display:none; }
  .hist-content { flex:1; }
  .hist-event { display:flex; align-items:center; gap:.5rem; }
  .hist-badge { font-size:.65rem; font-weight:700; padding:2px 8px; border-radius:5px; }
  .hist-badge.green  { background:rgba(53,208,127,.1); color:#35D07F; }
  .hist-badge.yellow { background:rgba(251,191,36,.1); color:#fbbf24; }
  .hist-pool { font-size:.85rem; font-weight:600; color:rgba(255,255,255,.7); }
  .hist-meta { display:flex; gap:.4rem; font-size:.7rem; color:rgba(255,255,255,.3); margin-top:.25rem; flex-wrap:wrap; }
  .hist-tx { font-family:'JetBrains Mono',monospace; font-size:.67rem; }
</style>
