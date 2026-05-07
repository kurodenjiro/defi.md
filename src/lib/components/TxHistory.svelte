<script lang="ts">
  import { wallet } from '$lib/stores/wallet';

  // Props from parent (recent transactions fetched per session)
  export let transactions: Array<{
    id: string;
    type: string;
    asset: string;
    amount: number;
    chain: string;
    status: string;
    created_at: number;
  }> = [];

  const typeIcon: Record<string, string> = {
    deposit: '⬆',
    withdraw: '⬇',
    claim: '🎁',
    lottery_win: '🏆'
  };

  const typeColor: Record<string, string> = {
    deposit: '#35D07F',
    withdraw: '#f87171',
    claim: '#a78bfa',
    lottery_win: '#fbbf24'
  };

  const statusBadge: Record<string, { label: string; color: string }> = {
    confirmed: { label: 'Confirmed', color: '#4ade80' },
    pending:   { label: 'Pending',   color: '#fbbf24' },
    failed:    { label: 'Failed',    color: '#f87171' }
  };

  function timeAgo(ts: number): string {
    const diff = Math.floor(Date.now() / 1000) - ts;
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  }
</script>

{#if $wallet.connected && transactions.length > 0}
<div class="tx-history">
  <div class="tx-header">
    <span class="tx-title">📜 Transaction History</span>
    <span class="tx-count">{transactions.length} recent</span>
  </div>

  <div class="tx-list">
    {#each transactions as tx}
      {@const badge = statusBadge[tx.status] || statusBadge.pending}
      <div class="tx-row">
        <div class="tx-icon" style="color: {typeColor[tx.type] || '#fff'}">
          {typeIcon[tx.type] || '•'}
        </div>
        <div class="tx-info">
          <div class="tx-type" style="color: {typeColor[tx.type] || '#fff'}">
            {tx.type.replace('_', ' ').replace(/^\w/, c => c.toUpperCase())}
          </div>
          <div class="tx-meta">{tx.chain.toUpperCase()} · {timeAgo(tx.created_at)}</div>
        </div>
        <div class="tx-amount">
          <div class="tx-val">${tx.amount.toFixed(2)}</div>
          <div class="tx-asset">{tx.asset}</div>
        </div>
        <div class="tx-status" style="color: {badge.color}; border-color: {badge.color}33; background: {badge.color}0d">
          {badge.label}
        </div>
      </div>
    {/each}
  </div>
</div>
{/if}

<style>
  .tx-history {
    background: rgba(255,255,255,0.02);
    border: 1px solid rgba(255,255,255,0.07);
    border-radius: 20px;
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .tx-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .tx-title {
    font-weight: 800;
    font-size: 1rem;
    color: rgba(255,255,255,0.85);
  }

  .tx-count {
    font-size: 0.72rem;
    color: rgba(255,255,255,0.3);
    border: 1px solid rgba(255,255,255,0.07);
    border-radius: 8px;
    padding: 3px 8px;
  }

  .tx-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .tx-row {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.75rem 1rem;
    background: rgba(0,0,0,0.18);
    border: 1px solid rgba(255,255,255,0.05);
    border-radius: 12px;
    transition: background 0.2s;
  }

  .tx-row:hover {
    background: rgba(255,255,255,0.03);
  }

  .tx-icon {
    font-size: 1.1rem;
    width: 28px;
    text-align: center;
    flex-shrink: 0;
  }

  .tx-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .tx-type {
    font-size: 0.82rem;
    font-weight: 700;
  }

  .tx-meta {
    font-size: 0.7rem;
    color: rgba(255,255,255,0.3);
    font-family: 'JetBrains Mono', monospace;
  }

  .tx-amount {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.1rem;
  }

  .tx-val {
    font-size: 0.9rem;
    font-weight: 700;
    color: rgba(255,255,255,0.85);
  }

  .tx-asset {
    font-size: 0.68rem;
    color: rgba(255,255,255,0.3);
  }

  .tx-status {
    font-size: 0.68rem;
    font-weight: 700;
    padding: 3px 9px;
    border-radius: 6px;
    border: 1px solid;
    letter-spacing: 0.02em;
    flex-shrink: 0;
  }
</style>
