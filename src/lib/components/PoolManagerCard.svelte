<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import FavoriteButton from './FavoriteButton.svelte';

  export let deployment: {
    specHash: string;
    projectName: string;
    chain: string;
    vaultAddress: string;
    deployedAt: number;
    active: boolean;
    specUri?: string;
    apy?: number;
    tvl?: number;
    isHackathon?: boolean;
    hackathonTrack?: string;
  };

  const dispatch = createEventDispatcher();

  const CHAIN_META: Record<string, { color: string; icon: string; explorer: string }> = {
    celo:         { color: '#35D07F', icon: '🌿', explorer: 'https://celoscan.io/address' },
    alfajores:    { color: '#35D07F', icon: '🧪', explorer: 'https://alfajores.celoscan.io/address' },
    base:         { color: '#0052FF', icon: '🔵', explorer: 'https://basescan.org/address' },
    base_sepolia: { color: '#0052FF', icon: '🧪', explorer: 'https://sepolia.basescan.org/address' },
    solana:       { color: '#9945FF', icon: '🟣', explorer: 'https://solscan.io/account' },
    near:         { color: '#00C1DE', icon: '🌐', explorer: 'https://nearblocks.io/accounts' },
  };

  $: meta = CHAIN_META[deployment.chain] ?? { color: '#35D07F', icon: '🔗', explorer: '#' };
  $: explorerUrl = `${meta.explorer}/${deployment.vaultAddress}`;
  $: deployedDate = new Date(deployment.deployedAt * 1000).toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
  $: shortAddr = deployment.vaultAddress.slice(0, 6) + '...' + deployment.vaultAddress.slice(-4);

  let showActions = false;
  let status: 'active' | 'paused' | 'archived' = deployment.active ? 'active' : 'archived';

  function togglePause() {
    status = status === 'active' ? 'paused' : 'active';
    dispatch('statusChange', { specHash: deployment.specHash, status });
  }
</script>

<div class="mcard" style="--c:{meta.color}">

  <!-- Top row -->
  <div class="mc-top">
    <div class="mc-icon">{meta.icon}</div>
    <div class="mc-info">
      <div class="mc-name">{deployment.projectName}</div>
      <div class="mc-chain">{deployment.chain}</div>
    </div>
    <div class="mc-right">
      {#if deployment.isHackathon}
        <div class="hack-badge" title="Submitted to Colosseum {deployment.hackathonTrack} track">
          🏆 {deployment.hackathonTrack}
        </div>
      {/if}
      <div class="status-badge" class:active={status==='active'} class:paused={status==='paused'} class:archived={status==='archived'}>
        {status === 'active' ? '● Active' : status === 'paused' ? '⏸ Paused' : '✕ Archived'}
      </div>
      <FavoriteButton specHash={deployment.specHash} small />
    </div>
  </div>

  <!-- Stats row -->
  <div class="mc-stats">
    {#if deployment.apy !== undefined}
      <div class="stat">
        <div class="stat-val" style="color:{meta.color}">{deployment.apy.toFixed(2)}%</div>
        <div class="stat-lbl">APY</div>
      </div>
    {/if}
    {#if deployment.tvl !== undefined}
      <div class="stat">
        <div class="stat-val">${(deployment.tvl/1000).toFixed(1)}K</div>
        <div class="stat-lbl">TVL</div>
      </div>
    {/if}
    <div class="stat">
      <div class="stat-val" style="font-size:.78rem">{deployedDate}</div>
      <div class="stat-lbl">Deployed</div>
    </div>
  </div>

  <!-- Address -->
  <div class="mc-addr">
    <span class="addr-label">Vault</span>
    <a class="addr-val" href={explorerUrl} target="_blank" rel="noreferrer">{shortAddr} ↗</a>
  </div>

  <!-- Actions -->
  <div class="mc-actions">
    <button class="act-btn primary" on:click={() => dispatch('viewSpec', deployment)}>
      📄 View Spec
    </button>
    <button class="act-btn" on:click={() => dispatch('edit', deployment)}>
      ✏️ Edit
    </button>
    <button class="act-btn" class:warn={status==='active'} on:click={togglePause}>
      {status === 'active' ? '⏸ Pause' : '▶ Resume'}
    </button>
    <button class="act-btn danger" on:click={() => dispatch('archive', deployment)}>
      🗑
    </button>
  </div>
</div>

<style>
  .mcard {
    background: linear-gradient(160deg, rgba(255,255,255,.035) 0%, rgba(255,255,255,.015) 100%);
    border: 1px solid rgba(255,255,255,.08);
    border-top: 2px solid var(--c, #35D07F);
    border-radius: 16px;
    padding: 1.1rem 1.25rem;
    display: flex; flex-direction: column; gap: .85rem;
    transition: box-shadow .2s;
  }
  .mcard:hover { box-shadow: 0 8px 32px rgba(0,0,0,.25); }

  .mc-top { display:flex; align-items:center; gap:.75rem; }
  .mc-icon { font-size:1.5rem; }
  .mc-info { flex:1; }
  .mc-name { font-weight:800; font-size:.95rem; color:rgba(255,255,255,.88); }
  .mc-chain { font-size:.7rem; color:rgba(255,255,255,.35); text-transform:uppercase; letter-spacing:.06em; margin-top:1px; }
  .mc-right { display:flex; align-items:center; gap:.5rem; }

  .status-badge {
    font-size:.68rem; font-weight:700; padding:3px 9px; border-radius:6px; border:1px solid;
  }
  .status-badge.active  { color:#4ade80; border-color:#4ade8040; background:#4ade8012; }
  .status-badge.paused  { color:#fbbf24; border-color:#fbbf2440; background:#fbbf2412; }
  .status-badge.archived{ color:#f87171; border-color:#f8717140; background:#f8717112; }

  .hack-badge {
    font-size:.65rem; font-weight:800; color:#9945FF;
    padding:3px 8px; border-radius:6px; border:1px solid rgba(153,69,255,.3);
    background:rgba(153,69,255,.08); white-space:nowrap;
  }

  .mc-stats { display:flex; gap:1.25rem; }
  .stat { display:flex; flex-direction:column; gap:2px; }
  .stat-val { font-size:.9rem; font-weight:800; color:rgba(255,255,255,.85); }
  .stat-lbl { font-size:.62rem; color:rgba(255,255,255,.3); text-transform:uppercase; letter-spacing:.05em; }

  .mc-addr { display:flex; align-items:center; gap:.5rem; padding:.4rem .6rem; background:rgba(0,0,0,.2); border-radius:8px; }
  .addr-label { font-size:.65rem; color:rgba(255,255,255,.3); text-transform:uppercase; letter-spacing:.06em; }
  .addr-val { font-family:'JetBrains Mono',monospace; font-size:.72rem; color:var(--c,#35D07F); text-decoration:none; }
  .addr-val:hover { text-decoration:underline; }

  .mc-actions { display:flex; gap:.4rem; flex-wrap:wrap; }
  .act-btn {
    padding:.3rem .7rem; border-radius:7px; border:1px solid rgba(255,255,255,.1);
    background:rgba(255,255,255,.04); color:rgba(255,255,255,.55); font-size:.75rem;
    font-weight:600; cursor:pointer; transition:all .15s;
  }
  .act-btn:hover { background:rgba(255,255,255,.09); color:#fff; }
  .act-btn.primary { border-color:var(--c,#35D07F)40; color:var(--c,#35D07F); background:var(--c,#35D07F)0d; }
  .act-btn.warn { border-color:#fbbf2440; color:#fbbf24; background:#fbbf2412; }
  .act-btn.danger { border-color:#f8717140; color:#f87171; background:#f8717112; }
</style>
