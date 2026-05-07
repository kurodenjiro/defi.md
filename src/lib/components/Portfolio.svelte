<script lang="ts">
  import { staking, totalPositionValue } from '$lib/stores/staking';
  import { wallet } from '$lib/stores/wallet';

  $: positions = $staking.positions;
  $: apyData = $staking.apyData;

  const chainMeta: Record<string, { name: string; icon: string; color: string }> = {
    celo: { name: 'Celo', icon: '🌿', color: '#35D07F' },
    base: { name: 'Base', icon: '🔵', color: '#0052FF' },
    near: { name: 'NEAR', icon: '🌐', color: '#00C1DE' }
  };
</script>

{#if $wallet.connected && positions.length > 0}
<div class="portfolio">
  <div class="portfolio-header">
    <div class="portfolio-title">
      <span>📊</span>
      My Portfolio
    </div>
    <div class="portfolio-total">
      <span class="total-label">Total Value</span>
      <span class="total-value">${$totalPositionValue.toFixed(2)}</span>
    </div>
  </div>

  <div class="positions">
    {#each positions as position}
      {@const meta = chainMeta[position.chain] || chainMeta.celo}
      {@const apy = apyData[position.chain]}
      {@const pnlPct = position.depositUsd > 0 ? ((position.earnings / position.depositUsd) * 100) : 0}
      <div class="position-card" style="--c: {meta.color}">
        <div class="pos-left">
          <div class="pos-chain" style="color: {meta.color}">
            {meta.icon} {meta.name}
          </div>
          <div class="pos-asset">{position.asset}</div>
          <div class="pos-tickets">🎟 {position.tickets.toLocaleString()} tickets</div>
        </div>
        <div class="pos-mid">
          <div class="pos-value">${position.currentValue.toFixed(2)}</div>
          <div class="pos-deposited">Deposited: ${position.depositUsd.toFixed(2)}</div>
        </div>
        <div class="pos-right">
          <div class="pos-earnings" class:positive={position.earnings >= 0}>
            +${position.earnings.toFixed(4)}
          </div>
          <div class="pos-apy" style="color: {meta.color}">
            {apy ? apy.totalApy.toFixed(1) : '—'}% APY
          </div>
          <div class="pos-shares">{position.shares.toFixed(4)} stLUCK</div>
        </div>
      </div>
    {/each}
  </div>
</div>
{/if}

<style>
  .portfolio {
    background: rgba(255,255,255,0.025);
    border: 1px solid rgba(255,255,255,0.07);
    border-radius: 20px;
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .portfolio-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .portfolio-title {
    font-weight: 800;
    font-size: 1rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: rgba(255,255,255,0.85);
  }

  .portfolio-total {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }

  .total-label {
    font-size: 0.7rem;
    color: rgba(255,255,255,0.35);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }

  .total-value {
    font-size: 1.4rem;
    font-weight: 900;
    color: rgba(255,255,255,0.9);
  }

  .positions {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .position-card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 1.25rem;
    background: rgba(0,0,0,0.2);
    border: 1px solid rgba(255,255,255,0.07);
    border-left: 3px solid var(--c, #35D07F);
    border-radius: 12px;
    gap: 1rem;
    flex-wrap: wrap;
    transition: all 0.2s;
  }

  .position-card:hover {
    background: rgba(255,255,255,0.03);
    border-color: rgba(255,255,255,0.12);
    border-left-color: var(--c, #35D07F);
  }

  .pos-left, .pos-mid, .pos-right {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .pos-chain {
    font-size: 0.8rem;
    font-weight: 700;
  }

  .pos-asset {
    font-size: 0.72rem;
    color: rgba(255,255,255,0.4);
  }

  .pos-tickets {
    font-size: 0.72rem;
    color: rgba(255,255,255,0.35);
  }

  .pos-value {
    font-size: 1.1rem;
    font-weight: 800;
    color: rgba(255,255,255,0.9);
  }

  .pos-deposited {
    font-size: 0.72rem;
    color: rgba(255,255,255,0.35);
  }

  .pos-right { align-items: flex-end; }

  .pos-earnings {
    font-size: 0.85rem;
    font-weight: 700;
    color: rgba(255,255,255,0.4);
  }

  .pos-earnings.positive { color: #4ade80; }

  .pos-apy {
    font-size: 0.75rem;
    font-weight: 700;
  }

  .pos-shares {
    font-size: 0.68rem;
    color: rgba(255,255,255,0.25);
    font-family: 'JetBrains Mono', monospace;
  }
</style>
