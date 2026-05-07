<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { Pool } from '$lib/pools';
  import { calcPoolApy } from '$lib/pools';
  import { wallet } from '$lib/stores/wallet';
  import { staking } from '$lib/stores/staking';
  import type { Chain } from '$lib/stores/wallet';
  import type { ApyData } from '$lib/stores/staking';
  import FavoriteButton from './FavoriteButton.svelte';

  export let pool: Pool;
  export let apyData: ApyData;

  const dispatch = createEventDispatcher();

  type Tab = 'stake' | 'withdraw';
  let activeTab: Tab = 'stake';
  let amount = '';
  let selectedAsset: 'USDC' | 'cUSD' = 'USDC';
  let loading = false;
  let success = false;
  let errorMsg = '';

  $: chain = apyData.chain as Chain;
  $: poolApy = calcPoolApy(pool.id, apyData.lendingApy, apyData.rewardApy, apyData.lotteryApy);
  $: lendingContrib  = +(apyData.lendingApy * (pool.apyComponents.includes('lending_apy') ? 1 : 0)).toFixed(2);
  $: rewardContrib   = +(apyData.rewardApy  * (pool.apyComponents.includes('reward_apy')  ? 1 : 0)).toFixed(2);
  $: lotteryContrib  = 0;

  $: balance = $wallet.balance[selectedAsset] ?? 0;
  $: amountNum = parseFloat(amount) || 0;
  $: tickets = pool.lotteryEnabled ? Math.floor(amountNum) : 0;
  $: estMonthly = amountNum * (poolApy / 100) / 12;
  $: estYearly  = amountNum * (poolApy / 100);
  $: myPosition = $staking.positions.find(p => p.chain === chain && p.asset === selectedAsset);
  $: maxWithdraw = myPosition?.depositUsd ?? 0;

  const riskColor = { low: '#4ade80', medium: '#fbbf24', high: '#f87171' };
  const riskLabel = { low: 'Low Risk', medium: 'Med Risk', high: 'High Risk' };

  function setMax() {
    amount = (activeTab === 'stake' ? balance : maxWithdraw).toFixed(2);
  }
  function setPct(p: number) {
    amount = ((activeTab === 'stake' ? balance : maxWithdraw) * p / 100).toFixed(2);
  }

  async function submit() {
    if (!$wallet.connected) return;
    errorMsg = '';
    if (!amount || amountNum <= 0)               { errorMsg = 'Enter an amount'; return; }
    if (amountNum < pool.minDeposit && activeTab === 'stake') { errorMsg = `Min deposit $${pool.minDeposit}`; return; }
    if (activeTab === 'stake' && amountNum > balance)         { errorMsg = 'Insufficient balance'; return; }
    if (activeTab === 'withdraw' && amountNum > maxWithdraw)  { errorMsg = 'Insufficient staked amount'; return; }

    loading = true;
    try {
      const res = await fetch('/api/stake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wallet: $wallet.address,
          type: activeTab === 'stake' ? 'deposit' : 'withdraw',
          asset: selectedAsset,
          amount: amountNum,
          chain: apyData.chain,
          poolId: pool.id
        })
      });
      if (!res.ok) throw new Error();

      if (activeTab === 'stake') {
        staking.addPosition({ chain, asset: selectedAsset, shares: amountNum * 0.9998, depositUsd: amountNum, tickets });
      } else if (myPosition) {
        staking.removePosition(myPosition.id, amountNum);
      }

      success = true;
      amount = '';
      dispatch('success', { type: activeTab, amount: amountNum, asset: selectedAsset, pool: pool.id });
      setTimeout(() => success = false, 3500);
    } catch {
      errorMsg = 'Transaction failed. Try again.';
    } finally {
      loading = false;
    }
  }
</script>

<div class="pool-card" style="--c: {pool.color}">
  <!-- Header -->
  <div class="card-top">
    <div class="pool-icon">{pool.icon}</div>
    <div class="pool-meta">
      <div class="pool-name">{pool.name}</div>
      <div class="pool-symbol">{pool.symbol} · ERC4626</div>
    </div>
    <div class="badges">
      <div style="display:flex; gap:.35rem; align-items:center;">
        {#if pool.isHackathon}
          <span class="hack-track-badge" style="border-color:{pool.color}50; color:{pool.color}">
            🏆 {pool.hackathonTrack}
          </span>
        {/if}
        {#if pool.badge}
          <span class="pool-badge" style="color: {pool.color}; background: {pool.color}18; border-color: {pool.color}40">
            {pool.badge}
          </span>
        {/if}
        <FavoriteButton specHash={pool.id} small />
      </div>
      <span class="risk-badge" style="color: {riskColor[pool.risk]}; background: {riskColor[pool.risk]}12; border-color: {riskColor[pool.risk]}35">
        {riskLabel[pool.risk]}
      </span>
    </div>
  </div>

  <!-- Description -->
  <p class="pool-desc">{pool.description}</p>

  <!-- APY Display -->
  <div class="apy-block" style="border-color: {pool.color}30; background: {pool.color}08">
    <div class="apy-main">
      <span class="apy-num" style="color: {pool.color}">{poolApy}<span class="apy-pct">%</span></span>
      <span class="apy-label">Total APY</span>
    </div>
    <div class="apy-breakdown">
      {#if lendingContrib > 0}
        <div class="apy-row">
          <span class="apy-dot" style="background:#4ade80"></span>
          <span>Lending</span>
          <strong>{lendingContrib}%</strong>
        </div>
      {/if}
      {#if rewardContrib > 0}
        <div class="apy-row">
          <span class="apy-dot" style="background:#a78bfa"></span>
          <span>Rewards</span>
          <strong>{rewardContrib}%</strong>
        </div>
      {/if}
      {#if lotteryContrib > 0}
        <div class="apy-row">
          <span class="apy-dot" style="background:#fbbf24"></span>
          <span>Lottery EV</span>
          <strong>{lotteryContrib}%</strong>
        </div>
      {/if}
    </div>
  </div>

  <!-- Pool Info Strip -->
  <div class="info-strip">
    <div class="info-item">
      <span class="info-label">Strategy</span>
      <span class="info-val">{pool.strategy.replace(/_/g,' ')}</span>
    </div>
    <div class="info-item">
      <span class="info-label">Providers</span>
      <span class="info-val">{pool.providers.slice(0,2).join(' · ')}</span>
    </div>
    <div class="info-item">
      <span class="info-label">Status</span>
      <span class="info-val" style="color: #4ade80">
        Active Spec
      </span>
    </div>
    <div class="info-item">
      <span class="info-label">Min Deposit</span>
      <span class="info-val">${pool.minDeposit}</span>
    </div>
  </div>

  <!-- Reward Tokens -->
  <div class="reward-tokens">
    <span class="rt-label">Earns:</span>
    {#each pool.rewardTokens as token}
      <span class="rt-chip" title="{token.type === 'emission' ? `${token.perSecond}/sec emission` : 'proportional from yield'}">
        {token.symbol === 'WLD' ? '🌐' : token.symbol === 'LUCK' ? '🍀' : '🪙'} {token.symbol}
      </span>
    {/each}
    <span class="rt-chip rt-receipt">📄 {pool.receiptToken}</span>
  </div>

  <!-- Allocation Bar -->
  <div class="alloc-bar-wrap">
    <div class="alloc-label-row">
      <span style="color:#4ade80">Aave {pool.allocation.aave}%</span>
      <span style="color:#a78bfa">Morpho {pool.allocation.morpho}%</span>
    </div>
    <div class="alloc-bar">
      <div class="alloc-seg aave" style="width:{pool.allocation.aave}%"></div>
      <div class="alloc-seg morpho" style="width:{pool.allocation.morpho}%"></div>
    </div>
  </div>

  <!-- Tabs -->
  <div class="tabs">
    <button class="tab" class:active={activeTab==='stake'} on:click={() => { activeTab='stake'; errorMsg=''; }}>⬆ Stake</button>
    <button class="tab" class:active={activeTab==='withdraw'} on:click={() => { activeTab='withdraw'; errorMsg=''; }}>⬇ Withdraw</button>
  </div>

  <!-- Asset Selector -->
  <div class="asset-row">
    {#each pool.acceptedAssets as asset}
      <button
        class="asset-btn"
        class:active={selectedAsset === asset}
        style={selectedAsset === asset ? `color:${pool.color};border-color:${pool.color}50;background:${pool.color}10` : ''}
        on:click={() => { selectedAsset = asset as 'USDC'|'cUSD'; errorMsg = ''; }}
      >
        {asset === 'USDC' ? '💵' : '🌿'} {asset}
      </button>
    {/each}
  </div>

  <!-- Amount Input -->
  <div class="input-wrap" class:error={!!errorMsg}>
    <span class="input-prefix">$</span>
    <input
      type="number" placeholder="0.00" bind:value={amount}
      min="0" step="0.01" disabled={!$wallet.connected}
      on:input={() => errorMsg = ''}
    />
    <span class="input-suffix">{selectedAsset}</span>
  </div>
  <div class="bal-row">
    <span class="bal-text">
      {activeTab==='stake' ? `Balance: $${balance.toFixed(2)}` : `Staked: $${maxWithdraw.toFixed(2)}`}
    </span>
    <div class="pct-btns">
      {#each [25,50,75] as p}
        <button class="pct" on:click={() => setPct(p)} disabled={!$wallet.connected}>{p}%</button>
      {/each}
      <button class="pct" on:click={setMax} disabled={!$wallet.connected}>MAX</button>
    </div>
  </div>

  <!-- Estimates -->
  {#if activeTab === 'stake' && amountNum >= pool.minDeposit}
    <div class="estimates">
      <div class="est-row"><span>📅 Monthly est.</span><strong>${estMonthly.toFixed(2)}</strong></div>
      <div class="est-row"><span>📈 Yearly est.</span><strong>${estYearly.toFixed(2)}</strong></div>
      <div class="est-row"><span>🧾 {pool.receiptToken}</span><strong>{(amountNum*0.9998).toFixed(4)}</strong></div>
    </div>
  {/if}

  {#if activeTab === 'withdraw'}
    <div class="withdraw-notice">
      <span>⏱</span>
      <span>24h withdrawal queue · Shares burned immediately</span>
    </div>
  {/if}

  {#if errorMsg}<div class="alert-error">⚠ {errorMsg}</div>{/if}
  {#if success}<div class="alert-success">✅ {activeTab==='stake'?'Staked successfully!':'Withdrawal queued!'}</div>{/if}

  <!-- Actions -->
  <div class="action-row">
    {#if $wallet.connected}
      <button class="submit-btn" style="background:linear-gradient(135deg,{pool.color},{pool.color}aa)"
        on:click={submit} disabled={loading || !amount} class:loading>
        {#if loading}<span class="spinner"></span>Processing...
        {:else if activeTab==='stake'}⬆ Stake to DeFi.md
        {:else}⬇ Withdraw from DeFi.md{/if}
      </button>
    {:else}
      <div class="connect-hint">🔐 Connect wallet to stake</div>
    {/if}
    <button class="details-btn" on:click={() => dispatch('details', pool)}>
      📄 Details
    </button>
  </div>

  <!-- Keeper Jobs -->
  <div class="keeper-row">
    {#each pool.keeperJobs as job}
      <span class="keeper-tag">⚙ {job.replace(/_/g,' ')}</span>
    {/each}
  </div>
</div>

<style>
  .pool-card {
    background: rgba(255,255,255,0.032);
    border: 1px solid rgba(255,255,255,0.08);
    border-top: 2px solid var(--c);
    border-radius: 24px;
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    transition: box-shadow 0.3s, transform 0.2s;
    position: relative;
    overflow: hidden;
  }
  .pool-card::before {
    content: '';
    position: absolute;
    top: -60px; right: -60px;
    width: 180px; height: 180px;
    background: radial-gradient(circle, var(--c, #35D07F)07 0%, transparent 70%);
    pointer-events: none;
  }
  .pool-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 16px 48px rgba(0,0,0,0.4), 0 0 0 1px var(--c)22;
  }

  /* Header */
  .card-top { display:flex; align-items:center; gap:0.7rem; }
  .pool-icon { font-size:2rem; filter:drop-shadow(0 0 10px var(--c)66); flex-shrink:0; }
  .pool-meta { flex:1; min-width:0; }
  .pool-name { font-weight:800; font-size:1rem; color:rgba(255,255,255,.9); }
  .pool-symbol { font-size:0.68rem; color:rgba(255,255,255,.3); font-family:'JetBrains Mono',monospace; margin-top:2px; }
  .badges { display:flex; flex-direction:column; gap:0.3rem; align-items:flex-end; flex-shrink:0; }

  .pool-badge, .risk-badge, .hack-track-badge {
    font-size:0.62rem; font-weight:700; letter-spacing:.06em;
    padding:2px 8px; border-radius:6px; border:1px solid; white-space:nowrap;
  }
  .hack-track-badge { background: rgba(0,0,0,0.3); }

  .pool-desc {
    font-size:0.8rem; color:rgba(255,255,255,.45); line-height:1.55;
  }

  /* APY */
  .apy-block {
    display:flex; gap:1rem; align-items:center;
    padding:0.9rem 1rem; border-radius:14px; border:1px solid;
    flex-wrap:wrap;
  }
  .apy-main { display:flex; flex-direction:column; align-items:center; flex-shrink:0; min-width:90px; }
  .apy-num { font-size:2.4rem; font-weight:900; line-height:1; }
  .apy-pct { font-size:1.2rem; }
  .apy-label { font-size:0.65rem; color:rgba(255,255,255,.35); text-transform:uppercase; letter-spacing:.07em; margin-top:2px; }
  .apy-breakdown { flex:1; display:flex; flex-direction:column; gap:0.35rem; }
  .apy-row { display:flex; align-items:center; gap:0.4rem; font-size:0.78rem; color:rgba(255,255,255,.5); }
  .apy-row strong { margin-left:auto; color:rgba(255,255,255,.8); font-weight:700; }
  .apy-dot { width:6px; height:6px; border-radius:50%; flex-shrink:0; }

  /* Info strip */
  .info-strip { display:grid; grid-template-columns:1fr 1fr; gap:0.45rem; }
  .info-item { display:flex; flex-direction:column; gap:1px; }
  .info-label { font-size:0.62rem; text-transform:uppercase; letter-spacing:.06em; color:rgba(255,255,255,.25); }
  .info-val { font-size:0.78rem; font-weight:600; color:rgba(255,255,255,.7); }

  /* Rewards */
  .reward-tokens { display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap; }
  .rt-label { font-size:0.68rem; color:rgba(255,255,255,.3); }
  .rt-chip {
    font-size:0.72rem; padding:3px 8px; border-radius:7px;
    background:rgba(255,255,255,.05); border:1px solid rgba(255,255,255,.08);
    color:rgba(255,255,255,.6); font-weight:600;
  }
  .rt-receipt { color:rgba(255,255,255,.35); font-size:0.68rem; }

  /* Allocation bar */
  .alloc-bar-wrap { display:flex; flex-direction:column; gap:0.35rem; }
  .alloc-label-row { display:flex; justify-content:space-between; font-size:0.7rem; font-weight:600; }
  .alloc-bar { display:flex; height:5px; border-radius:3px; overflow:hidden; background:rgba(255,255,255,.06); }
  .alloc-seg.aave   { background:linear-gradient(90deg,#4ade80,#22c55e); }
  .alloc-seg.morpho { background:linear-gradient(90deg,#a78bfa,#7c3aed); }

  /* Tabs */
  .tabs { display:flex; background:rgba(0,0,0,.3); border-radius:10px; padding:3px; gap:3px; }
  .tab { flex:1; padding:0.45rem; border-radius:7px; border:none; background:transparent;
    color:rgba(255,255,255,.4); font-weight:600; font-size:0.82rem; cursor:pointer; transition:all .2s; }
  .tab.active { background:rgba(255,255,255,.07); color:#fff; border:1px solid rgba(255,255,255,.12); }

  /* Asset */
  .asset-row { display:flex; gap:0.4rem; }
  .asset-btn { flex:1; padding:0.45rem; border-radius:8px; border:1px solid rgba(255,255,255,.08);
    background:transparent; color:rgba(255,255,255,.45); font-size:0.82rem; font-weight:600;
    cursor:pointer; transition:all .2s; }

  /* Input */
  .input-wrap { display:flex; align-items:center; background:rgba(0,0,0,.35);
    border:1px solid rgba(255,255,255,.1); border-radius:12px; overflow:hidden; transition:border-color .2s; }
  .input-wrap:focus-within { border-color: var(--c)60; }
  .input-wrap.error { border-color:rgba(248,113,113,.5); }
  .input-prefix, .input-suffix { padding:0 0.65rem; color:rgba(255,255,255,.3); font-size:.82rem; font-weight:600; white-space:nowrap; }
  input { flex:1; background:transparent; border:none; outline:none; color:rgba(255,255,255,.9);
    font-size:1.05rem; font-weight:700; padding:0.65rem 0; width:0; }
  input::placeholder { color:rgba(255,255,255,.18); }
  input:disabled { opacity:.4; }

  .bal-row { display:flex; justify-content:space-between; align-items:center; }
  .bal-text { font-size:0.72rem; color:rgba(255,255,255,.35); }
  .pct-btns { display:flex; gap:0.3rem; }
  .pct { padding:3px 8px; border-radius:6px; border:1px solid rgba(255,255,255,.08);
    background:transparent; color:rgba(255,255,255,.35); font-size:0.7rem; font-weight:600;
    cursor:pointer; transition:all .2s; }
  .pct:hover:not(:disabled) { border-color:var(--c)50; color:var(--c); background:var(--c)0d; }
  .pct:disabled { opacity:.3; cursor:not-allowed; }

  /* Estimates */
  .estimates { background:rgba(0,0,0,.22); border-radius:10px; padding:0.75rem;
    display:flex; flex-direction:column; gap:0.4rem; }
  .est-row { display:flex; justify-content:space-between; font-size:0.78rem; color:rgba(255,255,255,.45); }
  .est-row strong { color:rgba(255,255,255,.8); }

  .withdraw-notice { display:flex; gap:0.5rem; font-size:0.75rem; color:rgba(251,191,36,.7);
    background:rgba(251,191,36,.05); border:1px solid rgba(251,191,36,.15); border-radius:9px; padding:0.6rem 0.8rem; }

  .alert-error { font-size:.78rem; padding:0.55rem .9rem; background:rgba(248,113,113,.08);
    border:1px solid rgba(248,113,113,.25); border-radius:9px; color:#f87171; }
  .alert-success { font-size:.78rem; padding:0.55rem .9rem; background:rgba(74,222,128,.08);
    border:1px solid rgba(74,222,128,.22); border-radius:9px; color:#4ade80;
    animation:fadeIn .3s; }
  @keyframes fadeIn { from{opacity:0;transform:translateY(-4px)} to{opacity:1;transform:none} }

  /* Actions */
  .action-row { display:flex; gap:0.5rem; }
  .submit-btn {
    flex:1; padding:0.75rem; border-radius:12px; border:none; color:#000;
    font-weight:800; font-size:0.9rem; cursor:pointer; transition:all .25s;
    display:flex; align-items:center; justify-content:center; gap:0.4rem;
    box-shadow:0 4px 18px var(--c)30;
  }
  .submit-btn:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 8px 28px var(--c)45; }
  .submit-btn:disabled { opacity:.45; cursor:not-allowed; transform:none; }
  .submit-btn.loading { opacity:.75; }

  .details-btn {
    padding:0.75rem 1rem; border-radius:12px;
    border:1px solid rgba(255,255,255,.12); background:rgba(255,255,255,.04);
    color:rgba(255,255,255,.55); font-size:0.82rem; font-weight:600;
    cursor:pointer; transition:all .2s; white-space:nowrap;
  }
  .details-btn:hover { background:rgba(255,255,255,.08); color:rgba(255,255,255,.85); }

  .connect-hint {
    flex:1; padding:0.75rem; border-radius:12px;
    border:1px dashed rgba(255,255,255,.12); color:rgba(255,255,255,.3);
    text-align:center; font-size:0.82rem;
  }

  /* Keeper */
  .keeper-row { display:flex; gap:0.3rem; flex-wrap:wrap; }
  .keeper-tag {
    font-size:0.62rem; padding:2px 7px; border-radius:5px;
    background:rgba(255,255,255,.03); border:1px solid rgba(255,255,255,.06);
    color:rgba(255,255,255,.25); font-weight:500;
  }

  .spinner { width:14px; height:14px; border:2px solid rgba(0,0,0,.3); border-top-color:#000;
    border-radius:50%; animation:spin .7s linear infinite; flex-shrink:0; }
  @keyframes spin { to { transform:rotate(360deg); } }
</style>
