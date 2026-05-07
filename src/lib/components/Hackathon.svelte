<script lang="ts">
  const tracks = [
    { name: 'DeFi', icon: '🏦', desc: 'Decentralized exchanges, lending, and yield protocols.', color: '#35D07F' },
    { name: 'DePIN', icon: '📡', desc: 'Decentralized physical infrastructure (compute, storage, energy).', color: '#00C1DE' },
    { name: 'AI Agents', icon: '🤖', desc: 'AI-driven on-chain automation and agent ecosystems.', color: '#a78bfa' },
    { name: 'Consumer', icon: '📱', desc: 'Mobile-first dApps and social coordination tools.', color: '#f472b6' },
    { name: 'Infrastructure', icon: '🛠', desc: 'Developer tooling, security, and scalability solutions.', color: '#94a3b8' },
  ];

  const sponsors = [
    { name: 'Solana Foundation', icon: '🟣' },
    { name: 'Google Cloud', icon: '☁️' },
    { name: 'AWS', icon: '📦' },
    { name: 'Stripe', icon: '💳' },
    { name: 'Jump Crypto', icon: '⚡' },
    { name: 'Visa', icon: '🌐' },
  ];
</script>

<div class="hackathon-pane">
  <div class="hp-hero">
    <div class="hero-content">
      <div class="hero-tag">Active Event</div>
      <h2 class="hero-title">Colosseum Hackathon</h2>
      <p class="hero-sub">Build the future of decentralized protocols. Use <strong>DeFi.md</strong> to jumpstart your submission.</p>
    </div>
    <div class="hero-stats">
      <div class="hs-item">
        <span class="hs-val">$1M+</span>
        <span class="hs-lbl">Total Prizes</span>
      </div>
      <div class="hs-item">
        <span class="hs-val">250K</span>
        <span class="hs-lbl">Seed Check</span>
      </div>
    </div>
  </div>

  <div class="tracks-grid">
    {#each tracks as track}
      <div class="track-card" style="--c:{track.color}">
        <div class="track-icon">{track.icon}</div>
        <div class="track-info">
          <div class="track-name">{track.name}</div>
          <p class="track-desc">{track.desc}</p>
        </div>
        <a href="/editor" class="track-btn">Build Spec ↗</a>
      </div>
    {/each}
  </div>

  <div class="sponsors-section">
    <div class="ss-title">Ecosystem Partners</div>
    <div class="sponsors-list">
      {#each sponsors as s}
        <div class="sponsor">
          <span class="s-icon">{s.icon}</span>
          <span class="s-name">{s.name}</span>
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .hackathon-pane { display:flex; flex-direction:column; gap:1.5rem; }

  .hp-hero {
    background: linear-gradient(135deg, rgba(53,208,127,.15) 0%, rgba(167,139,250,.1) 100%);
    border: 1px solid rgba(255,255,255,.08);
    border-radius: 20px;
    padding: 1.5rem 2rem;
    display: flex; justify-content: space-between; align-items: center;
    overflow: hidden; position: relative;
  }
  .hp-hero::after {
    content: '🏆'; position: absolute; right: -20px; bottom: -20px;
    font-size: 8rem; opacity: 0.05; transform: rotate(-15deg);
  }

  .hero-tag { font-size:.65rem; font-weight:800; text-transform:uppercase; letter-spacing:.08em; color:#35D07F; margin-bottom:.5rem; }
  .hero-title { font-size:1.5rem; font-weight:900; color:#fff; }
  .hero-sub { font-size:.85rem; color:rgba(255,255,255,.45); margin-top:.35rem; max-width:400px; line-height:1.5; }
  .hero-sub strong { color:rgba(255,255,255,.8); }

  .hero-stats { display:flex; gap:1.5rem; }
  .hs-item { display:flex; flex-direction:column; align-items:flex-end; }
  .hs-val { font-size:1.5rem; font-weight:900; color:#35D07F; }
  .hs-lbl { font-size:.65rem; color:rgba(255,255,255,.3); text-transform:uppercase; letter-spacing:.05em; }

  .tracks-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:1rem; }
  .track-card {
    background: rgba(255,255,255,.025);
    border: 1px solid rgba(255,255,255,.07);
    border-left: 3px solid var(--c);
    border-radius: 14px;
    padding: 1.25rem;
    display: flex; flex-direction: column; gap: .75rem;
    transition: all .2s;
  }
  .track-card:hover { background: rgba(255,255,255,.045); transform:translateY(-2px); }
  .track-icon { font-size:1.75rem; }
  .track-name { font-size:1.1rem; font-weight:800; color:rgba(255,255,255,.9); }
  .track-desc { font-size:.78rem; color:rgba(255,255,255,.35); line-height:1.5; }
  .track-btn {
    margin-top:auto; padding:.4rem; border-radius:8px; border:1px solid rgba(255,255,255,.08);
    background: rgba(255,255,255,.03); color:rgba(255,255,255,.6); font-size:.75rem;
    font-weight:700; text-decoration:none; text-align:center; transition:all .15s;
  }
  .track-btn:hover { background:var(--c)15; border-color:var(--c)40; color:var(--c); }

  .sponsors-section { margin-top:.5rem; }
  .ss-title { font-size:.72rem; font-weight:800; color:rgba(255,255,255,.2); text-transform:uppercase; letter-spacing:.1em; margin-bottom:.85rem; }
  .sponsors-list { display:flex; flex-wrap:wrap; gap:.75rem; }
  .sponsor {
    display:flex; align-items:center; gap:.5rem; padding:.5rem 1rem;
    background:rgba(255,255,255,.02); border:1px solid rgba(255,255,255,.05); border-radius:10px;
  }
  .s-icon { font-size:1rem; }
  .s-name { font-size:.75rem; font-weight:600; color:rgba(255,255,255,.45); }
</style>
