<script lang="ts">
  import { wallet, shortAddress } from '$lib/stores/wallet';
  import type { Chain } from '$lib/stores/wallet';
  import { page } from '$app/stores';
  import { onMount } from 'svelte';
  import { connectSolana, disconnectSolana } from '$lib/solana-wallet';

  const chains = [
    { id: 'near' as Chain, name: 'NEAR', icon: '🌐', color: '#00C1DE' },
    { id: 'solana' as Chain, name: 'Solana', icon: '🟣', color: '#9945FF' }
  ];

  const navLinks = [
    { href: '/',        label: 'Pools',   icon: '📦' },
    { href: '/editor',  label: 'Editor',  icon: '📝' },
    { href: '/profile', label: 'Profile', icon: '👤' },
  ];

  let privy: any;

  onMount(() => {
    // Check if Privy is available (assuming it's loaded via script tag or similar in production)
    if (typeof window !== 'undefined' && (window as any).Privy) {
      privy = (window as any).Privy;
    }
  });

  async function connectWallet() {
    if ($wallet.chain === 'solana') {
      await connectSolana();
      return;
    }
    
    // Fallback/Legacy Privy logic
    if (privy) {
      try {
        await privy.login();
        const address = await privy.getUser()?.wallet?.address || '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
        wallet.connect(address);
      } catch (err) {
        console.error("Privy login failed", err);
      }
    } else {
      const mockAddress = '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      wallet.connect(mockAddress);
    }
  }

  async function disconnect() {
    if ($wallet.chain === 'solana') {
      await disconnectSolana();
    } else {
      if (privy) await privy.logout();
      wallet.disconnect();
    }
  }

  function switchChain(chain: Chain) {
    wallet.switchChain(chain);
  }
</script>

<header class="topbar">
  <div class="topbar-left">
    <a href="/" class="brand">
      <div class="brand-icon">📄</div>
      <span class="brand-name">DeFi.md</span>
    </a>
    <nav class="nav-links">
      {#each navLinks as link}
        <a
          href={link.href}
          class="nav-link"
          class:active={$page.url.pathname === link.href}
        >
          <span>{link.icon}</span>
          <span>{link.label}</span>
        </a>
      {/each}
    </nav>
  </div>

  <nav class="chain-selector">
    {#each chains as chain}
      <button
        class="chain-btn"
        class:active={$wallet.chain === chain.id}
        style="--chain-color: {chain.color}"
        on:click={() => switchChain(chain.id)}
        disabled={!$wallet.connected}
      >
        <span>{chain.icon}</span>
        <span>{chain.name}</span>
      </button>
    {/each}
  </nav>

  <div class="wallet-section">
    {#if $wallet.connected}
      <div class="wallet-info">
        <div class="wallet-chain" style="background: {chains.find(c=>c.id===$wallet.chain)?.color}22; border-color: {chains.find(c=>c.id===$wallet.chain)?.color}55">
          <span class="dot" style="background: {chains.find(c=>c.id===$wallet.chain)?.color}"></span>
          <span>{chains.find(c=>c.id===$wallet.chain)?.name}</span>
        </div>
        <button class="wallet-addr" on:click={disconnect} title="Click to disconnect">
          {$shortAddress}
        </button>
      </div>
    {:else}
      <button class="connect-btn" on:click={connectWallet}>
        <span class="connect-icon">🔐</span>
        Connect Wallet
      </button>
    {/if}
  </div>
</header>

<style>
  .topbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 100;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 1.5rem;
    height: 64px;
    background: rgba(10, 10, 20, 0.85);
    backdrop-filter: blur(20px);
    border-bottom: 1px solid rgba(255,255,255,0.06);
  }

  .topbar-left {
    display: flex;
    align-items: center;
    gap: 1.25rem;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    text-decoration: none;
  }

  .nav-links {
    display: flex;
    gap: 0.2rem;
  }

  .nav-link {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.3rem 0.7rem;
    border-radius: 8px;
    border: 1px solid transparent;
    color: rgba(255,255,255,0.45);
    font-size: 0.78rem;
    font-weight: 600;
    text-decoration: none;
    transition: all 0.15s;
  }

  .nav-link:hover {
    background: rgba(255,255,255,0.06);
    color: rgba(255,255,255,0.8);
  }

  .nav-link.active {
    background: rgba(53,208,127,0.1);
    border-color: rgba(53,208,127,0.25);
    color: #35D07F;
  }

  .brand-icon {
    font-size: 1.5rem;
    filter: drop-shadow(0 0 8px #35D07F88);
  }

  .brand-name {
    font-size: 1.2rem;
    font-weight: 800;
    background: linear-gradient(135deg, #35D07F, #00C1DE);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }


  .chain-selector {
    display: flex;
    gap: 0.35rem;
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 12px;
    padding: 4px;
  }

  .chain-btn {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.35rem 0.75rem;
    border-radius: 8px;
    border: none;
    background: transparent;
    color: rgba(255,255,255,0.5);
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
  }

  .chain-btn:hover:not(:disabled) {
    background: rgba(255,255,255,0.06);
    color: rgba(255,255,255,0.8);
  }

  .chain-btn.active {
    background: var(--chain-color, #35D07F)22;
    color: var(--chain-color, #35D07F);
    border: 1px solid var(--chain-color, #35D07F)44;
  }

  .chain-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .wallet-section {
    min-width: 200px;
    display: flex;
    justify-content: flex-end;
  }

  .wallet-info {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .wallet-chain {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 4px 10px;
    border-radius: 8px;
    border: 1px solid;
    font-size: 0.75rem;
    font-weight: 600;
  }

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    display: inline-block;
  }

  .wallet-addr {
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

  .wallet-addr:hover {
    background: rgba(255,80,80,0.08);
    border-color: rgba(255,80,80,0.2);
    color: #ff6b6b;
  }

  .connect-btn {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 1.2rem;
    border-radius: 10px;
    background: linear-gradient(135deg, #35D07F, #00C1DE);
    border: none;
    color: #000;
    font-weight: 700;
    font-size: 0.85rem;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 4px 20px rgba(53, 208, 127, 0.3);
  }

  .connect-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 28px rgba(53, 208, 127, 0.45);
  }

  .connect-icon { font-size: 1rem; }
</style>
