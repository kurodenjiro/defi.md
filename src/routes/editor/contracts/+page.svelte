<script lang="ts">
  import { generatedContracts } from "$lib/stores/contracts";
  import Topbar from "$lib/components/Topbar.svelte";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";

  let activeContract = 0;
  let deploying = false;
  let deploymentError = "";

  function downloadContract(contract: any) {
    const blob = new Blob([contract.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = contract.filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function buildContractBundle() {
    return $generatedContracts.map((contract) => [
      `## ${contract.filename}`,
      `Type: ${contract.type}`,
      '',
      '```',
      contract.content,
      '```'
    ].join('\n')).join('\n\n');
  }

  async function deployContracts() {
    deploying = true;
    deploymentError = "";

    try {
      const res = await fetch("/api/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chain: "solana_devnet",
          mdContent: `# Project\n- Name: Generated Smart Contract\n\n# Smart Contract Bundle\n\n${buildContractBundle()}`
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Deploy failed");
      goto("/profile");
    } catch (e) {
      deploymentError = (e as Error).message;
    } finally {
      deploying = false;
    }
  }

  onMount(() => {
    if ($generatedContracts.length === 0) {
      goto("/editor");
    }
  });
</script>

<div class="app">
  <Topbar />
  <main class="main">
    <div class="editor-header">
      <div class="header-left">
        <button class="btn-back" on:click={() => goto("/editor")}>← Back to Editor</button>
        <h1>⚡ Smart Contracts & Deployment</h1>
      </div>
      <div class="header-actions">
        <div class="status-badge">✅ Registered on OpenClaw</div>
        <span class="count">{$generatedContracts.length} files generated</span>
      </div>
    </div>

    <div class="content">
      <div class="tabs">
        {#each $generatedContracts as c, i}
          <button
            class="tab"
            class:active={activeContract === i}
            on:click={() => (activeContract = i)}
          >
            <span class="icon"
              >{c.type === "test" ? "🧪" : c.type === "deploy" ? "🚀" : "📜"}</span
            >
            {c.filename}
          </button>
        {/each}
      </div>

      <div class="viewer">
        {#if $generatedContracts[activeContract]}
          {@const c = $generatedContracts[activeContract]}
          <div class="viewer-header">
            <div class="type-badge" style="color:#35D07F">{c.type}</div>
            <div class="actions">
              <button class="btn" on:click={() => downloadContract(c)}>⬇ Download</button>
              <button class="btn btn-primary" on:click={deployContracts} disabled={deploying}>
                {deploying ? "Creating..." : "🚀 Create via OpenClaw"}
              </button>
            </div>
          </div>
          {#if deploymentError}
            <div class="error-box">{deploymentError}</div>
          {/if}
          <pre class="code"><code>{c.content}</code></pre>
        {/if}
      </div>
    </div>
  </main>
</div>

<style>
  .app {
    height: 100vh;
    display: flex;
    flex-direction: column;
    background: #0a0a0e;
    color: #fff;
  }
  .main {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 2rem;
    max-width: 1200px;
    margin: 0 auto;
    width: 100%;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
  }
  .header-actions {
    display: flex;
    align-items: center;
    gap: 1rem;
  }
  .status-badge {
    background: rgba(53, 208, 127, 0.1);
    color: #35D07F;
    padding: 0.4rem 0.8rem;
    border-radius: 20px;
    font-size: 0.85rem;
    font-weight: 600;
    border: 1px solid rgba(53, 208, 127, 0.2);
  }
  .error-box {
    margin: 0 1rem 1rem;
    padding: 0.75rem 1rem;
    border-radius: 8px;
    border: 1px solid rgba(248, 113, 113, 0.25);
    background: rgba(248, 113, 113, 0.08);
    color: #fca5a5;
    font-size: 0.85rem;
  }
  .header-left {
    display: flex;
    align-items: center;
    gap: 1.5rem;
  }
  .btn-back {
    background: transparent;
    border: 1px solid #2d2d3d;
    color: #888;
    padding: 0.5rem 1rem;
    border-radius: 6px;
    cursor: pointer;
  }
  .btn-back:hover {
    color: #fff;
    border-color: #444;
  }
  .content {
    flex: 1;
    display: grid;
    grid-template-columns: 280px 1fr;
    gap: 2rem;
    min-height: 0;
  }
  .tabs {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    overflow-y: auto;
  }
  .tab {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem;
    background: #16161e;
    border: 1px solid #2d2d3d;
    border-radius: 8px;
    color: #aaa;
    text-align: left;
    cursor: pointer;
    transition: all 0.2s;
  }
  .tab.active {
    background: #1e1e2d;
    border-color: #35D07F;
    color: #fff;
  }
  .viewer {
    background: #0f0f15;
    border: 1px solid #2d2d3d;
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .viewer-header {
    padding: 1rem 1.5rem;
    border-bottom: 1px solid #2d2d3d;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .actions {
    display: flex;
    gap: 0.75rem;
  }
  .btn {
    background: #1e1e2d;
    border: 1px solid #2d2d3d;
    color: #fff;
    padding: 0.5rem 1rem;
    border-radius: 6px;
    cursor: pointer;
  }
  .btn-primary {
    background: #35D07F;
    color: #000;
    font-weight: 600;
    border: none;
  }
  .code {
    flex: 1;
    margin: 0;
    padding: 1.5rem;
    overflow: auto;
    font-family: "JetBrains Mono", monospace;
    font-size: 0.9rem;
    color: #d1d1d1;
    line-height: 1.6;
    background: #0d0d12;
  }
</style>
