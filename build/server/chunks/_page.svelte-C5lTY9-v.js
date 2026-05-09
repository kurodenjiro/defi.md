import { h as head, b as attr_class, n as html, e as escape_html, d as attr, c as ensure_array_like } from './dev-BM1A5JAD.js';
import { T as Topbar } from './Topbar-Cx2Tiy9b.js';
import './internal-B53DEEgr.js';
import './client-CWAWgBqz.js';
import { marked } from 'marked';
import 'mermaid';
import '@solana/web3.js';
import './index-DBqjc0Yf.js';

//#region src/routes/editor/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let mdContent = `# Project
- Name: LuckyStake Protocol
- Symbol: LST
- Description: High-performance yield aggregator and liquid staking solution.

# Tokens
- Deposit Token: USDC (6 decimals)
- Reward Token: LST (18 decimals)
- Receipt Token: stLST
- Token Address (USDC): EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
- Token Address (LST): LST1...

# Pools
- Main Pool: 0.1% fee, 10M USDC cap
- Staking Pool: Rewards multiplier 2.0x
- Liquidity Pool: Raydium CLMM (USDC/LST)

# Vault
- Asset: USDC
- Minimum stake: 10 USDC
- Maximum stake: 500,000 USDC
- Withdrawal lock: 12 hours

# Strategy
- Type: Delta-Neutral Stable Yield
- Protocols: Meteora, Kamino, Raydium
- Target APY: 15-25%
- Rebalance Threshold: 2%

# Rewards
- Enabled: Yes
- Vesting: 6 months linear
- Governance: LST Stakers

# Automation
- Enabled: Yes
- Rebalance frequency: 4 hours
- Harvest frequency: 24 hours

# Oracles
- Provider: Pyth Network
- USDC/USD Feed: GvS...
- LST/USD Feed: TBA

# Addresses
- Protocol Admin: 0x... (Multi-sig)
- Vault Contract: TBA (Deploying via OpenClaw)
- Strategy Contract: TBA
- Rewards Contract: TBA

# Workflow

\`\`\`mermaid
graph TD
  User((User))
  Vault[Vault]
  Strategy["Yield Strategy"]
  Pool["Liquidity Pool"]
  
  User -->|Stake USDC| Vault
  Vault -->|Deposit| Strategy
  Strategy -->|Allocate| Pool
  Pool -->|Yield| Strategy
  Strategy -->|Harvest| Vault
  Vault -.->|Claim stLST| User
  
  Rewards["Rewards Engine"]
  Vault -->|Fees| Rewards
  Rewards -.->|Incentives| User
  
  Keeper{{"OpenClaw Keeper"}}
  Keeper -->|Rebalance| Strategy
  Keeper -->|Distribute| Rewards
\`\`\`
`;
		let selectedChain = "solana_devnet";
		let generating = false;
		let activeTab = "preview";
		let parsedHtml = "";
		marked.use({ renderer: { code({ text, lang }) {
			if (lang === "mermaid") return `<div class="mermaid">${text}</div>\n`;
			return false;
		} } });
		let deployments = [];
		let deploymentLogs = [];
		head("mb2odu", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>DeFi.md — Editor</title>`);
			});
			$$renderer.push(`<meta name="description" content="Write and edit DeFi.md specifications, then generate smart contracts with AI."/>`);
		});
		$$renderer.push(`<div class="app svelte-mb2odu">`);
		Topbar($$renderer);
		$$renderer.push(`<!----> <main class="main svelte-mb2odu"><div class="editor-header svelte-mb2odu"><div class="eh-left svelte-mb2odu"><span class="eh-icon svelte-mb2odu">📝</span> <div><h1 class="eh-title svelte-mb2odu">defi.md Editor</h1> <p class="eh-sub svelte-mb2odu">Write your protocol spec → Generate smart contracts with AI</p></div></div></div> <div class="split-pane svelte-mb2odu"><div class="pane pane-editor svelte-mb2odu"><div class="pane-header svelte-mb2odu"><div class="tab-btns svelte-mb2odu"><button${attr_class("tab-btn svelte-mb2odu", void 0, { "active": activeTab === "preview" })}>👁️ Preview</button> <button${attr_class("tab-btn svelte-mb2odu", void 0, { "active": activeTab === "editor" })}>💻 Code</button></div> <div class="header-actions"><input type="file" accept=".md" style="display:none"/> <button class="upload-btn svelte-mb2odu">📁 Upload .md</button></div></div> <div${attr_class("preview-pane md-preview left-preview svelte-mb2odu", void 0, { "hidden": activeTab !== "preview" })}>${html(parsedHtml)}</div> <div${attr_class("editor-container svelte-mb2odu", void 0, { "hidden": activeTab !== "editor" })}><textarea class="code-editor svelte-mb2odu" spellcheck="false" placeholder="Upload a defi.md file or start typing...">`);
		const $$body = escape_html(mdContent);
		if ($$body) $$renderer.push(`${$$body}`);
		$$renderer.push(`</textarea></div></div> <div class="pane pane-output svelte-mb2odu"><div class="pane-header svelte-mb2odu"><span class="pane-title svelte-mb2odu">🚀 Deployment Console</span> <button class="refresh-btn svelte-mb2odu">⟳</button></div> <div class="console-pane svelte-mb2odu"><div class="console-section svelte-mb2odu"><h4 class="svelte-mb2odu">Deploy Protocol</h4> <div class="deploy-card svelte-mb2odu">`);
		{
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="deploy-group svelte-mb2odu"><label class="svelte-mb2odu">Target Network</label> `);
			$$renderer.select({
				class: "chain-select console-select",
				value: selectedChain,
				disabled: generating
			}, ($$renderer) => {
				$$renderer.option({ value: "solana_devnet" }, ($$renderer) => {
					$$renderer.push(`Solana Devnet`);
				});
				$$renderer.option({ value: "solana" }, ($$renderer) => {
					$$renderer.push(`Solana Mainnet`);
				});
				$$renderer.option({ value: "near-testnet" }, ($$renderer) => {
					$$renderer.push(`NEAR Testnet`);
				});
			}, "svelte-mb2odu");
			$$renderer.push(`</div> <button class="btn-generate full-width svelte-mb2odu"${attr("disabled", generating, true)}>🚀 Create &amp; Deploy on ${escape_html(selectedChain.split("_")[0].toUpperCase())}</button>`);
		}
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (deploymentLogs.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="deploy-logs-chat svelte-mb2odu"><div class="logs-header svelte-mb2odu">Realtime Deploy Agent Feedback</div> <div class="logs-container svelte-mb2odu"><!--[-->`);
			const each_array = ensure_array_like(deploymentLogs);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let log = each_array[$$index];
				$$renderer.push(`<div${attr_class("log-entry svelte-mb2odu", void 0, { "error": log.text.startsWith("ERROR") })}><span class="log-time svelte-mb2odu">[${escape_html(log.time)}]</span> <span class="log-msg svelte-mb2odu">${escape_html(log.text)}</span></div>`);
			}
			$$renderer.push(`<!--]--></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div> <div class="console-section svelte-mb2odu"><h4 class="svelte-mb2odu">Live Protocol Status</h4> <div class="status-card svelte-mb2odu"><div class="status-item svelte-mb2odu"><span>Spec Valid:</span> <span class="val-success svelte-mb2odu">YES</span></div></div></div> <div class="console-section svelte-mb2odu"><h4 class="svelte-mb2odu">Recent Deployments</h4> <div class="registry-list svelte-mb2odu">`);
		if (deployments.length === 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="empty-registry svelte-mb2odu">No deployments found.</div>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--[-->`);
			const each_array_1 = ensure_array_like(deployments);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let d = each_array_1[$$index_1];
				$$renderer.push(`<div class="reg-item svelte-mb2odu"><div class="reg-top svelte-mb2odu"><span class="reg-name svelte-mb2odu">${escape_html(d.project_name)}</span> <span class="reg-chain svelte-mb2odu">${escape_html(d.chain)}</span></div> <div class="reg-addr svelte-mb2odu">${escape_html(d.vault_address.substring(0, 24))}...</div> <div class="reg-meta svelte-mb2odu">`);
				if (d.registry_tx) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<a href="#" class="meta-link svelte-mb2odu" title="On-chain Registry Tx">⛓️ Registry</a>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> `);
				if (d.spec_uri) {
					$$renderer.push("<!--[0-->");
					$$renderer.push(`<a${attr("href", d.spec_uri)} target="_blank" class="meta-link svelte-mb2odu" title="View Spec on Arweave">📄 Spec</a>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div> <div class="reg-date svelte-mb2odu">${escape_html(new Date(d.deployed_at).toLocaleDateString())}</div></div>`);
			}
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></div></div></div></div></div> <div class="cli-tip svelte-mb2odu"><span>⚡</span> <span>Deploy from terminal: <code class="svelte-mb2odu">npx defi.md defi.md</code></span></div></main></div>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-C5lTY9-v.js.map
