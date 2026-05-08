<script lang="ts">
  import { wallet } from '$lib/stores/wallet';
  import { createEventDispatcher } from 'svelte';

  const dispatch = createEventDispatcher();

  // Simulated Solana wallet state (replace with @solana/wallet-adapter-svelte in production)
  let connecting = false;
  let pubkey = '';
  let balance = 0;

  const SOLANA_WALLETS = [
    { id: 'phantom',   name: 'Phantom',   icon: '👻', color: '#AB9FF2' },
    { id: 'solflare',  name: 'Solflare',  icon: '🔆', color: '#FC8E03' },
    { id: 'backpack',  name: 'Backpack',  icon: '🎒', color: '#E33E3F' },
    { id: 'ledger',    name: 'Ledger',    icon: '🔒', color: '#999' },
  ];

  let showPicker = false;

  function shortPubkey(pk: string) {
    return pk ? `${pk.slice(0, 4)}...${pk.slice(-4)}` : '';
  }

  async function connectWallet(walletId: string) {
    connecting = true;
    showPicker = false;
    // Simulate Solana wallet connection
    await new Promise(r => setTimeout(r, 700));
    // Generate mock base58 pubkey
    const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    pubkey = Array.from({ length: 44 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    balance = +(Math.random() * 20 + 0.5).toFixed(3);
    connecting = false;
    wallet.connect('0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join(''));
    wallet.switchChain('solana');
    dispatch('connected', { pubkey, balance });
  }

  function disconnect() {
    pubkey = '';
    balance = 0;
    wallet.disconnect();
  }
</script>

<div class="sol-wallet">
  {#if pubkey}
    <!-- Connected state -->
    <div class="connected">
      <div class="sol-badge">
        <span class="sol-dot"></span>
        <span class="sol-label">Solana</span>
      </div>
      <div class="sol-balance">◎ {balance}</div>
      <button class="addr-btn" on:click={disconnect} title="Click to disconnect">
        {shortPubkey(pubkey)}
      </button>
    </div>
  {:else if connecting}
    <div class="connecting">
      <span class="spinner"></span>
      Connecting...
    </div>
  {:else}
    <!-- Wallet picker -->
    <div class="picker-wrap">
      <button class="connect-sol-btn" on:click={() => showPicker = !showPicker}>
        <span>🟣</span>
        Connect Solana
        <span class="chevron" class:open={showPicker}>▾</span>
      </button>
      {#if showPicker}
        <div class="picker-dropdown">
          <div class="picker-title">Select Wallet</div>
          {#each SOLANA_WALLETS as w}
            <button class="wallet-option" on:click={() => connectWallet(w.id)}>
              <span class="w-icon">{w.icon}</span>
              <span class="w-name">{w.name}</span>
              <span class="w-arrow">→</span>
            </button>
          {/each}
          <div class="picker-note">
            Production: <code>@solana/wallet-adapter-svelte</code>
          </div>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .sol-wallet { position: relative; }

  .connected {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .sol-badge {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    padding: 4px 10px;
    border-radius: 8px;
    background: rgba(153, 69, 255, 0.12);
    border: 1px solid rgba(153, 69, 255, 0.3);
    font-size: 0.72rem;
    font-weight: 700;
    color: #9945FF;
  }

  .sol-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #9945FF;
    animation: pulse 2s infinite;
  }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }

  .sol-balance {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.8rem;
    color: rgba(255,255,255,0.6);
    padding: 4px 8px;
    border-radius: 6px;
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.08);
  }

  .addr-btn {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.8rem;
    padding: 6px 12px;
    border-radius: 8px;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.12);
    color: rgba(255,255,255,0.7);
    cursor: pointer;
    transition: all 0.2s;
  }
  .addr-btn:hover {
    background: rgba(255,80,80,0.08);
    border-color: rgba(255,80,80,0.2);
    color: #ff6b6b;
  }

  .connecting {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.82rem;
    color: rgba(255,255,255,0.5);
  }
  .spinner {
    width: 14px; height: 14px;
    border: 2px solid rgba(153,69,255,0.3);
    border-top-color: #9945FF;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    display: inline-block;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  .picker-wrap { position: relative; }

  .connect-sol-btn {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.5rem 1.1rem;
    border-radius: 10px;
    background: linear-gradient(135deg, #9945FF, #14F195);
    border: none;
    color: #000;
    font-weight: 700;
    font-size: 0.83rem;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 4px 20px rgba(153, 69, 255, 0.35);
  }
  .connect-sol-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 28px rgba(153, 69, 255, 0.5);
  }
  .chevron { transition: transform 0.2s; font-size: 0.7rem; }
  .chevron.open { transform: rotate(180deg); }

  .picker-dropdown {
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    width: 220px;
    background: rgba(14,14,24,0.97);
    border: 1px solid rgba(153,69,255,0.25);
    border-radius: 14px;
    padding: 0.5rem;
    z-index: 200;
    backdrop-filter: blur(24px);
    box-shadow: 0 16px 48px rgba(0,0,0,0.6), 0 0 0 1px rgba(153,69,255,0.1);
    animation: dropIn 0.15s ease-out;
  }
  @keyframes dropIn {
    from { opacity: 0; transform: translateY(-6px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .picker-title {
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(255,255,255,0.25);
    padding: 4px 8px 6px;
    font-weight: 700;
  }

  .wallet-option {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    width: 100%;
    padding: 0.55rem 0.75rem;
    border-radius: 9px;
    border: none;
    background: transparent;
    color: rgba(255,255,255,0.75);
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
    text-align: left;
  }
  .wallet-option:hover {
    background: rgba(153,69,255,0.1);
    color: #fff;
  }
  .w-icon { font-size: 1.1rem; }
  .w-name { flex: 1; }
  .w-arrow { color: rgba(255,255,255,0.2); font-size: 0.75rem; }

  .picker-note {
    font-size: 0.62rem;
    color: rgba(255,255,255,0.2);
    padding: 6px 8px 2px;
    border-top: 1px solid rgba(255,255,255,0.05);
    margin-top: 4px;
    line-height: 1.5;
  }
  .picker-note code {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.6rem;
    color: #9945FF;
  }
</style>
