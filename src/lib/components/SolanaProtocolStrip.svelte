<script lang="ts">
  // Full Solana ecosystem protocol display
  const PROTOCOLS = [
    {
      category: 'Liquid Staking',
      icon: '🟣',
      color: '#9945FF',
      items: [
        { name: 'Jito',    tag: 'JitoSOL', desc: 'MEV-boosted staking',    apy: '~8.2%', link: 'https://jito.network' },
        { name: 'Marinade',tag: 'mSOL',    desc: 'Instant unstake LST',    apy: '~7.4%', link: 'https://marinade.finance' },
      ]
    },
    {
      category: 'Lending',
      icon: '🏦',
      color: '#14F195',
      items: [
        { name: 'Kamino',   tag: 'KMNO', desc: 'Concentrated liquidity',  apy: '~9.1%', link: 'https://kamino.finance' },
        { name: 'Marginfi', tag: 'MRGN', desc: 'Cross-margin lending',    apy: '~7.8%', link: 'https://marginfi.com' },
        { name: 'Solend',   tag: 'SLND', desc: 'Broad asset support',     apy: '~6.5%', link: 'https://solend.fi' },
      ]
    },
    {
      category: 'DEX & Swaps',
      icon: '🔄',
      color: '#C7F284',
      items: [
        { name: 'Jupiter',  tag: 'JUP',  desc: 'Best-price aggregator',   apy: null, link: 'https://jup.ag' },
        { name: 'Orca',     tag: 'ORCA', desc: 'Whirlpool CLMM',          apy: '~12%', link: 'https://orca.so' },
        { name: 'Raydium',  tag: 'RAY',  desc: 'AMM + CLOB hybrid',       apy: '~10%', link: 'https://raydium.io' },
        { name: 'Meteora',  tag: 'MET',  desc: 'DLMM dynamic pools',      apy: '~15%', link: 'https://meteora.ag' },
      ]
    },
    {
      category: 'Perpetuals',
      icon: '⚡',
      color: '#FF6B35',
      items: [
        { name: 'Drift',    tag: 'DRIFT', desc: 'Delta-neutral yield',    apy: '~20%', link: 'https://drift.trade' },
      ]
    },
    {
      category: 'Oracle',
      icon: '🔮',
      color: '#00C1DE',
      items: [
        { name: 'Pyth',       tag: 'PYTH', desc: 'SOL/USD, USDC/USD feeds', apy: null, link: 'https://pyth.network' },
      ]
    },
    {
      category: 'Infrastructure',
      icon: '⚙️',
      color: '#a78bfa',
      items: [
        { name: 'Helius',       tag: 'RPC',       desc: 'Enhanced RPC + webhooks', apy: null, link: 'https://helius.dev' },
        { name: 'SPL Token-2022',tag: 'Token-2022', desc: 'Receipt token standard', apy: null, link: 'https://spl.solana.com' },
        { name: 'Anchor',       tag: '0.30.1',    desc: 'Rust smart contracts',    apy: null, link: 'https://anchor-lang.com' },
      ]
    },
  ];
</script>

<section class="sol-strip" id="solana-ecosystem">
  <div class="strip-header">
    <div class="strip-title-row">
      <div class="sol-logo">🟣</div>
      <div>
        <h2 class="strip-title">Solana Ecosystem Integration</h2>
        <p class="strip-sub">All protocols integrated into the DeFi.md Anchor program via CPI</p>
      </div>
    </div>
    <div class="sol-badge-row">
      <span class="sol-badge">Anchor 0.30.1</span>
      <span class="sol-badge">SPL Token-2022</span>
      <span class="sol-badge">Mainnet Ready</span>
    </div>
  </div>

  <div class="proto-grid">
    {#each PROTOCOLS as group}
      <div class="proto-group" style="--group-color: {group.color}">
        <div class="group-header">
          <span class="group-icon">{group.icon}</span>
          <span class="group-label">{group.category}</span>
        </div>
        <div class="group-items">
          {#each group.items as item}
            <a href={item.link} target="_blank" rel="noopener" class="proto-card">
              <div class="pc-top">
                <span class="pc-name">{item.name}</span>
                <span class="pc-tag">{item.tag}</span>
              </div>
              <div class="pc-desc">{item.desc}</div>
              {#if item.apy}
                <div class="pc-apy" style="color: {group.color}">{item.apy} APY</div>
              {/if}
            </a>
          {/each}
        </div>
      </div>
    {/each}
  </div>

  <!-- Architecture flow -->
  <div class="arch-flow">
    <div class="arch-title">Yield Flow Architecture</div>
    <div class="arch-steps">
      <div class="arch-step">
        <div class="step-icon">💰</div>
        <div class="step-label">Deposit SOL</div>
      </div>
      <div class="arch-arrow">→</div>
      <div class="arch-step">
        <div class="step-icon">🟣</div>
        <div class="step-label">Jito 60% / Marinade 40%</div>
      </div>
      <div class="arch-arrow">→</div>
      <div class="arch-step">
        <div class="step-icon">🏦</div>
        <div class="step-label">Kamino Lend</div>
      </div>
      <div class="arch-arrow">→</div>
      <div class="arch-step">
        <div class="step-icon">🔄</div>
        <div class="step-label">Jupiter Swap</div>
      </div>
      <div class="arch-arrow">→</div>
      <div class="arch-step">
        <div class="step-icon">🏆</div>
        <div class="step-label">Yield + Rewards</div>
      </div>
    </div>
  </div>
</section>

<style>
  .sol-strip {
    background: linear-gradient(135deg,
      rgba(153,69,255,0.06) 0%,
      rgba(20,241,149,0.04) 50%,
      rgba(153,69,255,0.02) 100%
    );
    border: 1px solid rgba(153,69,255,0.15);
    border-radius: 24px;
    padding: 2rem;
    display: flex;
    flex-direction: column;
    gap: 1.75rem;
  }

  .strip-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 1rem;
  }
  .strip-title-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .sol-logo { font-size: 2rem; filter: drop-shadow(0 0 12px #9945FF88); }
  .strip-title {
    font-size: 1.1rem;
    font-weight: 800;
    color: rgba(255,255,255,0.88);
    margin: 0;
  }
  .strip-sub {
    font-size: 0.75rem;
    color: rgba(255,255,255,0.3);
    margin: 0.2rem 0 0;
  }

  .sol-badge-row { display: flex; gap: 0.4rem; flex-wrap: wrap; align-items: center; }
  .sol-badge {
    font-size: 0.65rem;
    font-weight: 700;
    padding: 3px 10px;
    border-radius: 20px;
    background: rgba(153,69,255,0.12);
    border: 1px solid rgba(153,69,255,0.3);
    color: #9945FF;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  /* Protocol groups */
  .proto-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
  }

  .proto-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .group-header {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding-bottom: 0.4rem;
    border-bottom: 1px solid var(--group-color, #9945FF)22;
  }
  .group-icon { font-size: 0.9rem; }
  .group-label {
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--group-color, #9945FF);
  }

  .group-items { display: flex; flex-direction: column; gap: 0.35rem; }

  .proto-card {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    padding: 0.55rem 0.7rem;
    border-radius: 10px;
    background: rgba(255,255,255,0.025);
    border: 1px solid rgba(255,255,255,0.06);
    text-decoration: none;
    transition: all 0.18s;
    cursor: pointer;
  }
  .proto-card:hover {
    background: rgba(255,255,255,0.05);
    border-color: var(--group-color, #9945FF)44;
    transform: translateY(-1px);
    box-shadow: 0 4px 16px rgba(0,0,0,0.2);
  }

  .pc-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .pc-name {
    font-size: 0.82rem;
    font-weight: 700;
    color: rgba(255,255,255,0.82);
  }
  .pc-tag {
    font-size: 0.62rem;
    padding: 1px 6px;
    border-radius: 5px;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.1);
    color: rgba(255,255,255,0.4);
    font-family: 'JetBrains Mono', monospace;
  }
  .pc-desc {
    font-size: 0.7rem;
    color: rgba(255,255,255,0.32);
  }
  .pc-apy {
    font-size: 0.7rem;
    font-weight: 700;
  }

  /* Architecture flow */
  .arch-flow {
    background: rgba(255,255,255,0.02);
    border: 1px solid rgba(255,255,255,0.06);
    border-radius: 14px;
    padding: 1rem 1.5rem;
  }
  .arch-title {
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(255,255,255,0.3);
    margin-bottom: 0.75rem;
  }
  .arch-steps {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .arch-step {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
    padding: 0.4rem 0.65rem;
    border-radius: 10px;
    background: rgba(153,69,255,0.08);
    border: 1px solid rgba(153,69,255,0.15);
  }
  .step-icon { font-size: 1rem; }
  .step-label { font-size: 0.62rem; color: rgba(255,255,255,0.5); white-space: nowrap; text-align: center; }
  .arch-arrow { color: rgba(153,69,255,0.4); font-size: 1rem; flex-shrink: 0; }

  @media(max-width: 640px) {
    .proto-grid { grid-template-columns: 1fr 1fr; }
    .arch-steps { gap: 0.3rem; }
    .step-label { font-size: 0.55rem; }
  }
</style>
