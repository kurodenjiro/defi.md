import { a as store_get, h as head, e as escape_html, b as attr_class, c as ensure_array_like, f as unsubscribe_stores, i as attr_style, j as stringify, d as attr, k as bind_props } from './dev-BM1A5JAD.js';
import { T as Topbar, w as wallet } from './Topbar-Cx2Tiy9b.js';
import { F as FavoriteButton } from './FavoriteButton-pMNPao9-.js';
import './internal-B53DEEgr.js';
import './index-DBqjc0Yf.js';
import './client-CWAWgBqz.js';
import '@solana/web3.js';

//#region src/lib/components/PoolManagerCard.svelte
function PoolManagerCard($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let meta, explorerUrl, deployedDate, shortAddr;
		let deployment = $$props["deployment"];
		const CHAIN_META = {
			celo: {
				color: "#35D07F",
				icon: "🌿",
				explorer: "https://celoscan.io/address"
			},
			alfajores: {
				color: "#35D07F",
				icon: "🧪",
				explorer: "https://alfajores.celoscan.io/address"
			},
			base: {
				color: "#0052FF",
				icon: "🔵",
				explorer: "https://basescan.org/address"
			},
			base_sepolia: {
				color: "#0052FF",
				icon: "🧪",
				explorer: "https://sepolia.basescan.org/address"
			},
			solana: {
				color: "#9945FF",
				icon: "🟣",
				explorer: "https://solscan.io/account"
			},
			near: {
				color: "#00C1DE",
				icon: "🌐",
				explorer: "https://nearblocks.io/accounts"
			}
		};
		let status = deployment.active ? "active" : "archived";
		meta = CHAIN_META[deployment.chain] ?? {
			color: "#35D07F",
			icon: "🔗",
			explorer: "#"
		};
		explorerUrl = `${meta.explorer}/${deployment.vaultAddress}`;
		deployedDate = (/* @__PURE__ */ new Date(deployment.deployedAt * 1e3)).toLocaleDateString("en-US", {
			year: "numeric",
			month: "short",
			day: "numeric"
		});
		shortAddr = deployment.vaultAddress.slice(0, 6) + "..." + deployment.vaultAddress.slice(-4);
		$$renderer.push(`<div class="mcard svelte-vpkm8b"${attr_style(`--c:${stringify(meta.color)}`)}><div class="mc-top svelte-vpkm8b"><div class="mc-icon svelte-vpkm8b">${escape_html(meta.icon)}</div> <div class="mc-info svelte-vpkm8b"><div class="mc-name svelte-vpkm8b">${escape_html(deployment.projectName)}</div> <div class="mc-chain svelte-vpkm8b">${escape_html(deployment.chain)}</div></div> <div class="mc-right svelte-vpkm8b">`);
		if (deployment.isHackathon) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="hack-badge svelte-vpkm8b"${attr("title", `Submitted to Colosseum ${stringify(deployment.hackathonTrack)} track`)}>🏆 ${escape_html(deployment.hackathonTrack)}</div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div${attr_class("status-badge svelte-vpkm8b", void 0, {
			"active": status === "active",
			"paused": status === "paused",
			"archived": status === "archived"
		})}>${escape_html(status === "active" ? "● Active" : status === "paused" ? "⏸ Paused" : "✕ Archived")}</div> `);
		FavoriteButton($$renderer, {
			specHash: deployment.specHash,
			small: true
		});
		$$renderer.push(`<!----></div></div> <div class="mc-stats svelte-vpkm8b">`);
		if (deployment.apy !== void 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="stat svelte-vpkm8b"><div class="stat-val svelte-vpkm8b"${attr_style(`color:${stringify(meta.color)}`)}>${escape_html(deployment.apy.toFixed(2))}%</div> <div class="stat-lbl svelte-vpkm8b">APY</div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (deployment.tvl !== void 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="stat svelte-vpkm8b"><div class="stat-val svelte-vpkm8b">$${escape_html((deployment.tvl / 1e3).toFixed(1))}K</div> <div class="stat-lbl svelte-vpkm8b">TVL</div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="stat svelte-vpkm8b"><div class="stat-val svelte-vpkm8b" style="font-size:.78rem">${escape_html(deployedDate)}</div> <div class="stat-lbl svelte-vpkm8b">Deployed</div></div></div> <div class="mc-addr svelte-vpkm8b"><span class="addr-label svelte-vpkm8b">Vault</span> <a class="addr-val svelte-vpkm8b"${attr("href", explorerUrl)} target="_blank" rel="noreferrer">${escape_html(shortAddr)} ↗</a></div> <div class="mc-actions svelte-vpkm8b"><button class="act-btn primary svelte-vpkm8b">📄 View Spec</button> <button class="act-btn svelte-vpkm8b">✏️ Edit</button> <button${attr_class("act-btn svelte-vpkm8b", void 0, { "warn": status === "active" })}>${escape_html(status === "active" ? "⏸ Pause" : "▶ Resume")}</button> <button class="act-btn danger svelte-vpkm8b">🗑</button></div></div>`);
		bind_props($$props, { deployment });
	});
}
//#endregion
//#region src/routes/profile/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var $$store_subs;
		let totalTvl, avgApy, activeCount, walletAddress;
		let activeTab = "pools";
		let myDeployments = [];
		let favoriteHashes = [];
		const MOCK_HISTORY = [{
			event: "Registered",
			pool: "Safe Yield Protocol",
			chain: "celo",
			tx: "0xaaa...bbb",
			ts: Date.now() - 864e5 * 7
		}];
		totalTvl = myDeployments.reduce((s, d) => s + (d.tvl ?? 0), 0);
		avgApy = myDeployments.length ? myDeployments.reduce((s, d) => s + (d.apy ?? 0), 0) / myDeployments.length : 0;
		activeCount = myDeployments.filter((d) => d.active).length;
		walletAddress = store_get($$store_subs ??= {}, "$wallet", wallet).address;
		head("maq4gq", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>DeFi.md — Profile</title>`);
			});
			$$renderer.push(`<meta name="description" content="Manage your deployed DeFi.md protocols and favorite pools."/>`);
		});
		$$renderer.push(`<div class="app svelte-maq4gq">`);
		Topbar($$renderer);
		$$renderer.push(`<!----> <main class="main svelte-maq4gq"><div class="profile-header svelte-maq4gq"><div class="avatar svelte-maq4gq">${escape_html(store_get($$store_subs ??= {}, "$wallet", wallet).connected && walletAddress ? walletAddress.slice(2, 4).toUpperCase() : "👤")}</div> <div class="profile-info svelte-maq4gq">`);
		if (store_get($$store_subs ??= {}, "$wallet", wallet).connected && walletAddress) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="profile-addr svelte-maq4gq">${escape_html(walletAddress.slice(0, 6))}...${escape_html(walletAddress.slice(-4))}</div> <div class="profile-sub svelte-maq4gq">Protocol Deployer · defi-md/v1</div>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<div class="profile-addr svelte-maq4gq">Not connected</div> <div class="profile-sub svelte-maq4gq">Connect wallet to view your protocols</div>`);
		}
		$$renderer.push(`<!--]--></div> <div class="profile-stats svelte-maq4gq"><div class="pstat svelte-maq4gq"><div class="pstat-val svelte-maq4gq">${escape_html(myDeployments.length)}</div> <div class="pstat-lbl svelte-maq4gq">Protocols</div></div> <div class="pstat-sep svelte-maq4gq"></div> <div class="pstat svelte-maq4gq"><div class="pstat-val svelte-maq4gq" style="color:#4ade80">${escape_html(activeCount)}</div> <div class="pstat-lbl svelte-maq4gq">Active</div></div> <div class="pstat-sep svelte-maq4gq"></div> <div class="pstat svelte-maq4gq"><div class="pstat-val svelte-maq4gq">$${escape_html((totalTvl / 1e3).toFixed(1))}K</div> <div class="pstat-lbl svelte-maq4gq">Total TVL</div></div> <div class="pstat-sep svelte-maq4gq"></div> <div class="pstat svelte-maq4gq"><div class="pstat-val svelte-maq4gq" style="color:#35D07F">${escape_html(avgApy.toFixed(1))}%</div> <div class="pstat-lbl svelte-maq4gq">Avg APY</div></div></div></div> <div class="tabs svelte-maq4gq"><button${attr_class("tab svelte-maq4gq", void 0, { "active": activeTab === "pools" })}>📦 My Protocols <span class="tab-count svelte-maq4gq">${escape_html(myDeployments.length)}</span></button> <button${attr_class("tab svelte-maq4gq", void 0, { "active": activeTab === "favorites" })}>⭐ Favorites <span class="tab-count svelte-maq4gq">${escape_html(favoriteHashes.length)}</span></button> <button${attr_class("tab svelte-maq4gq", void 0, { "active": activeTab === "history" })}>📋 History <span class="tab-count svelte-maq4gq">${escape_html(MOCK_HISTORY.length)}</span></button></div> `);
		{
			$$renderer.push("<!--[0-->");
			if (!store_get($$store_subs ??= {}, "$wallet", wallet).connected) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<div class="connect-prompt svelte-maq4gq"><div class="cp-icon svelte-maq4gq">🔐</div> <div class="cp-title svelte-maq4gq">Connect your wallet</div> <div class="cp-sub svelte-maq4gq">Connect to view your deployed DeFi.md protocols</div></div>`);
			} else if (myDeployments.length === 0) {
				$$renderer.push("<!--[1-->");
				$$renderer.push(`<div class="empty-state svelte-maq4gq"><div>📭</div> <div>No protocols deployed yet.</div> <a href="/editor" class="btn-deploy svelte-maq4gq">🚀 Deploy from Editor</a></div>`);
			} else {
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<div class="section-header svelte-maq4gq"><h2 class="sec-title svelte-maq4gq">My Deployed Protocols</h2> <a href="/editor" class="btn-new svelte-maq4gq">+ New Protocol</a></div> <div class="cards-grid svelte-maq4gq"><!--[-->`);
				const each_array = ensure_array_like(myDeployments);
				for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
					let dep = each_array[$$index];
					PoolManagerCard($$renderer, { deployment: dep });
				}
				$$renderer.push(`<!--]--></div>`);
			}
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></main></div>`);
		if ($$store_subs) unsubscribe_stores($$store_subs);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-D-Ovxas1.js.map
