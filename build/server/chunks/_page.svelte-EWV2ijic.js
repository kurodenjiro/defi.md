import { U as onDestroy } from './internal-B53DEEgr.js';
import { a as store_get, h as head, e as escape_html, b as attr_class, c as ensure_array_like, d as attr, f as unsubscribe_stores, i as attr_style, j as stringify, k as bind_props, l as derived$1, m as fallback, w as writable } from './dev-BM1A5JAD.js';
import { T as Topbar, w as wallet } from './Topbar-Cx2Tiy9b.js';
import { c as calcPoolApy, F as FavoriteButton, P as POOLS } from './FavoriteButton-pMNPao9-.js';
import './index-DBqjc0Yf.js';
import './client-CWAWgBqz.js';
import '@solana/web3.js';

//#region src/lib/stores/staking.ts
var CHAINS = ["solana", "near"];
function initialApy() {
	return {
		solana: {
			chain: "solana",
			lendingApy: 8.5,
			rewardApy: 12,
			totalApy: 20.5,
			tvl: 125e5,
			activeUsers: 8400
		},
		near: {
			chain: "near",
			lendingApy: 6.1,
			rewardApy: 7.2,
			totalApy: 13.3,
			tvl: 89e4,
			activeUsers: 341
		}
	};
}
function createStakingStore() {
	const { subscribe, set, update } = writable({
		positions: [],
		apyData: initialApy(),
		loading: false,
		error: null
	});
	function simulateApyFluctuation() {
		setInterval(() => {
			update((s) => {
				const updated = { ...s.apyData };
				for (const chain of CHAINS) {
					const base = updated[chain];
					if (base) updated[chain] = {
						...base,
						lendingApy: +(base.lendingApy + (Math.random() - .5) * .1).toFixed(2),
						rewardApy: +(base.rewardApy + (Math.random() - .5) * .15).toFixed(2),
						totalApy: +(base.totalApy + (Math.random() - .5) * .2).toFixed(2),
						tvl: +(base.tvl + (Math.random() - .45) * 1e4).toFixed(0)
					};
				}
				return {
					...s,
					apyData: updated
				};
			});
		}, 5e3);
	}
	return {
		subscribe,
		init: () => {
			simulateApyFluctuation();
		},
		addPosition: (pos) => {
			update((s) => {
				const newPos = {
					...pos,
					id: crypto.randomUUID(),
					currentValue: pos.depositUsd,
					earnings: 0,
					updatedAt: Date.now()
				};
				return {
					...s,
					positions: [...s.positions, newPos]
				};
			});
		},
		removePosition: (id, amount) => {
			update((s) => {
				return {
					...s,
					positions: s.positions.map((p) => {
						if (p.id !== id) return p;
						const remaining = p.depositUsd - amount;
						if (remaining <= 0) return null;
						const ratio = remaining / p.depositUsd;
						return {
							...p,
							depositUsd: remaining,
							shares: p.shares * ratio,
							currentValue: remaining
						};
					}).filter((p) => p !== null)
				};
			});
		},
		simulateEarnings: () => {
			update((s) => ({
				...s,
				positions: s.positions.map((p) => {
					const dailyRate = (s.apyData[p.chain]?.totalApy ?? 0 / 100) / 365;
					const newEarnings = p.earnings + p.depositUsd * dailyRate / 24;
					return {
						...p,
						earnings: +newEarnings.toFixed(4),
						currentValue: +(p.depositUsd + newEarnings).toFixed(4)
					};
				})
			}));
		}
	};
}
var staking = createStakingStore();
derived$1(staking, ($s) => Object.values($s.apyData).reduce((sum, a) => sum + a.tvl, 0));
var totalPositionValue = derived$1(staking, ($s) => $s.positions.reduce((sum, p) => sum + p.currentValue, 0));
//#endregion
//#region src/lib/components/PoolCard.svelte
function PoolCard($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var $$store_subs;
		let chain, poolApy, lendingContrib, rewardContrib, balance, amountNum, estMonthly, estYearly, myPosition;
		let pool = $$props["pool"];
		let apyData = $$props["apyData"];
		let activeTab = "stake";
		let amount = "";
		let selectedAsset = "USDC";
		let loading = false;
		const riskColor = {
			low: "#4ade80",
			medium: "#fbbf24",
			high: "#f87171"
		};
		const riskLabel = {
			low: "Low Risk",
			medium: "Med Risk",
			high: "High Risk"
		};
		chain = apyData.chain;
		poolApy = calcPoolApy(pool.id, apyData.lendingApy, apyData.rewardApy);
		lendingContrib = +(apyData.lendingApy * (pool.apyComponents.includes("lending_apy") ? 1 : 0)).toFixed(2);
		rewardContrib = +(apyData.rewardApy * (pool.apyComponents.includes("reward_apy") ? 1 : 0)).toFixed(2);
		balance = store_get($$store_subs ??= {}, "$wallet", wallet).balance[selectedAsset] ?? 0;
		amountNum = 0;
		estMonthly = amountNum * (poolApy / 100) / 12;
		estYearly = amountNum * (poolApy / 100);
		myPosition = store_get($$store_subs ??= {}, "$staking", staking).positions.find((p) => p.chain === chain && p.asset === selectedAsset);
		myPosition?.depositUsd ?? 0;
		$$renderer.push(`<div class="pool-card svelte-jbdcfg"${attr_style(`--c: ${stringify(pool.color)}`)}><div class="card-top svelte-jbdcfg"><div class="pool-icon svelte-jbdcfg">${escape_html(pool.icon)}</div> <div class="pool-meta svelte-jbdcfg"><div class="pool-name svelte-jbdcfg">${escape_html(pool.name)}</div> <div class="pool-symbol svelte-jbdcfg">${escape_html(pool.symbol)} · ERC4626</div></div> <div class="badges svelte-jbdcfg"><div style="display:flex; gap:.35rem; align-items:center;">`);
		if (pool.isHackathon) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<span class="hack-track-badge svelte-jbdcfg"${attr_style(`border-color:${stringify(pool.color)}50; color:${stringify(pool.color)}`)}>🏆 ${escape_html(pool.hackathonTrack)}</span>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (pool.badge) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<span class="pool-badge svelte-jbdcfg"${attr_style(`color: ${stringify(pool.color)}; background: ${stringify(pool.color)}18; border-color: ${stringify(pool.color)}40`)}>${escape_html(pool.badge)}</span>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		FavoriteButton($$renderer, {
			specHash: pool.id,
			small: true
		});
		$$renderer.push(`<!----></div> <span class="risk-badge svelte-jbdcfg"${attr_style(`color: ${stringify(riskColor[pool.risk])}; background: ${stringify(riskColor[pool.risk])}12; border-color: ${stringify(riskColor[pool.risk])}35`)}>${escape_html(riskLabel[pool.risk])}</span></div></div> <p class="pool-desc svelte-jbdcfg">${escape_html(pool.description)}</p> <div class="apy-block svelte-jbdcfg"${attr_style(`border-color: ${stringify(pool.color)}30; background: ${stringify(pool.color)}08`)}><div class="apy-main svelte-jbdcfg"><span class="apy-num svelte-jbdcfg"${attr_style(`color: ${stringify(pool.color)}`)}>${escape_html(poolApy)}<span class="apy-pct svelte-jbdcfg">%</span></span> <span class="apy-label svelte-jbdcfg">Total APY</span></div> <div class="apy-breakdown svelte-jbdcfg">`);
		if (lendingContrib > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="apy-row svelte-jbdcfg"><span class="apy-dot svelte-jbdcfg" style="background:#4ade80"></span> <span>Lending</span> <strong class="svelte-jbdcfg">${escape_html(lendingContrib)}%</strong></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (rewardContrib > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="apy-row svelte-jbdcfg"><span class="apy-dot svelte-jbdcfg" style="background:#a78bfa"></span> <span>Rewards</span> <strong class="svelte-jbdcfg">${escape_html(rewardContrib)}%</strong></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div> <div class="info-strip svelte-jbdcfg"><div class="info-item svelte-jbdcfg"><span class="info-label svelte-jbdcfg">Strategy</span> <span class="info-val svelte-jbdcfg">${escape_html(pool.strategy.replace(/_/g, " "))}</span></div> <div class="info-item svelte-jbdcfg"><span class="info-label svelte-jbdcfg">Providers</span> <span class="info-val svelte-jbdcfg">${escape_html(pool.providers.slice(0, 2).join(" · "))}</span></div> <div class="info-item svelte-jbdcfg"><span class="info-label svelte-jbdcfg">Status</span> <span class="info-val svelte-jbdcfg" style="color: #4ade80">Active Spec</span></div> <div class="info-item svelte-jbdcfg"><span class="info-label svelte-jbdcfg">Min Deposit</span> <span class="info-val svelte-jbdcfg">$${escape_html(pool.minDeposit)}</span></div></div> <div class="reward-tokens svelte-jbdcfg"><span class="rt-label svelte-jbdcfg">Earns:</span> <!--[-->`);
		const each_array = ensure_array_like(pool.rewardTokens);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let token = each_array[$$index];
			$$renderer.push(`<span class="rt-chip svelte-jbdcfg"${attr("title", token.type === "emission" ? `${token.perSecond}/sec emission` : "proportional from yield")}>${escape_html(token.symbol === "WLD" ? "🌐" : token.symbol === "LUCK" ? "🍀" : "🪙")} ${escape_html(token.symbol)}</span>`);
		}
		$$renderer.push(`<!--]--> <span class="rt-chip rt-receipt svelte-jbdcfg">📄 ${escape_html(pool.receiptToken)}</span></div> <div class="alloc-bar-wrap svelte-jbdcfg"><div class="alloc-label-row svelte-jbdcfg"><span style="color:#4ade80">Aave ${escape_html(pool.allocation.aave)}%</span> <span style="color:#a78bfa">Morpho ${escape_html(pool.allocation.morpho)}%</span></div> <div class="alloc-bar svelte-jbdcfg"><div class="alloc-seg aave svelte-jbdcfg"${attr_style(`width:${stringify(pool.allocation.aave)}%`)}></div> <div class="alloc-seg morpho svelte-jbdcfg"${attr_style(`width:${stringify(pool.allocation.morpho)}%`)}></div></div></div> <div class="tabs svelte-jbdcfg"><button${attr_class("tab svelte-jbdcfg", void 0, { "active": activeTab === "stake" })}>⬆ Stake</button> <button${attr_class("tab svelte-jbdcfg", void 0, { "active": activeTab === "withdraw" })}>⬇ Withdraw</button></div> <div class="asset-row svelte-jbdcfg"><!--[-->`);
		const each_array_1 = ensure_array_like(pool.acceptedAssets);
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let asset = each_array_1[$$index_1];
			$$renderer.push(`<button${attr_class("asset-btn svelte-jbdcfg", void 0, { "active": selectedAsset === asset })}${attr_style(selectedAsset === asset ? `color:${pool.color};border-color:${pool.color}50;background:${pool.color}10` : "")}>${escape_html(asset === "USDC" ? "💵" : "🌿")} ${escape_html(asset)}</button>`);
		}
		$$renderer.push(`<!--]--></div> <div${attr_class("input-wrap svelte-jbdcfg", void 0, { "error": false })}><span class="input-prefix svelte-jbdcfg">$</span> <input type="number" placeholder="0.00"${attr("value", amount)} min="0" step="0.01"${attr("disabled", !store_get($$store_subs ??= {}, "$wallet", wallet).connected, true)} class="svelte-jbdcfg"/> <span class="input-suffix svelte-jbdcfg">${escape_html(selectedAsset)}</span></div> <div class="bal-row svelte-jbdcfg"><span class="bal-text svelte-jbdcfg">${escape_html(`Balance: $${balance.toFixed(2)}` )}</span> <div class="pct-btns svelte-jbdcfg"><!--[-->`);
		const each_array_2 = ensure_array_like([
			25,
			50,
			75
		]);
		for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
			let p = each_array_2[$$index_2];
			$$renderer.push(`<button class="pct svelte-jbdcfg"${attr("disabled", !store_get($$store_subs ??= {}, "$wallet", wallet).connected, true)}>${escape_html(p)}%</button>`);
		}
		$$renderer.push(`<!--]--> <button class="pct svelte-jbdcfg"${attr("disabled", !store_get($$store_subs ??= {}, "$wallet", wallet).connected, true)}>MAX</button></div></div> `);
		if (amountNum >= pool.minDeposit) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="estimates svelte-jbdcfg"><div class="est-row svelte-jbdcfg"><span>📅 Monthly est.</span><strong class="svelte-jbdcfg">$${escape_html(estMonthly.toFixed(2))}</strong></div> <div class="est-row svelte-jbdcfg"><span>📈 Yearly est.</span><strong class="svelte-jbdcfg">$${escape_html(estYearly.toFixed(2))}</strong></div> <div class="est-row svelte-jbdcfg"><span>🧾 ${escape_html(pool.receiptToken)}</span><strong class="svelte-jbdcfg">${escape_html((amountNum * .9998).toFixed(4))}</strong></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="action-row svelte-jbdcfg">`);
		if (store_get($$store_subs ??= {}, "$wallet", wallet).connected) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<button${attr_class("submit-btn svelte-jbdcfg", void 0, { "loading": loading })}${attr_style(`background:linear-gradient(135deg,${stringify(pool.color)},${stringify(pool.color)}aa)`)}${attr("disabled", true, true)}>`);
			{
				$$renderer.push("<!--[1-->");
				$$renderer.push(`⬆ Stake to DeFi.md`);
			}
			$$renderer.push(`<!--]--></button>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<div class="connect-hint svelte-jbdcfg">🔐 Connect wallet to stake</div>`);
		}
		$$renderer.push(`<!--]--> <button class="details-btn svelte-jbdcfg">📄 Details</button></div> <div class="keeper-row svelte-jbdcfg"><!--[-->`);
		const each_array_3 = ensure_array_like(pool.keeperJobs);
		for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
			let job = each_array_3[$$index_3];
			$$renderer.push(`<span class="keeper-tag svelte-jbdcfg">⚙ ${escape_html(job.replace(/_/g, " "))}</span>`);
		}
		$$renderer.push(`<!--]--></div></div>`);
		if ($$store_subs) unsubscribe_stores($$store_subs);
		bind_props($$props, {
			pool,
			apyData
		});
	});
}
//#endregion
//#region src/lib/components/Portfolio.svelte
function Portfolio($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var $$store_subs;
		let positions, apyData;
		const chainMeta = {
			celo: {
				name: "Celo",
				icon: "🌿",
				color: "#35D07F"
			},
			base: {
				name: "Base",
				icon: "🔵",
				color: "#0052FF"
			},
			near: {
				name: "NEAR",
				icon: "🌐",
				color: "#00C1DE"
			}
		};
		positions = store_get($$store_subs ??= {}, "$staking", staking).positions;
		apyData = store_get($$store_subs ??= {}, "$staking", staking).apyData;
		if (store_get($$store_subs ??= {}, "$wallet", wallet).connected && positions.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="portfolio svelte-18e23a4"><div class="portfolio-header svelte-18e23a4"><div class="portfolio-title svelte-18e23a4"><span>📊</span> My Portfolio</div> <div class="portfolio-total svelte-18e23a4"><span class="total-label svelte-18e23a4">Total Value</span> <span class="total-value svelte-18e23a4">$${escape_html(store_get($$store_subs ??= {}, "$totalPositionValue", totalPositionValue).toFixed(2))}</span></div></div> <div class="positions svelte-18e23a4"><!--[-->`);
			const each_array = ensure_array_like(positions);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let position = each_array[$$index];
				const meta = chainMeta[position.chain] || chainMeta.celo;
				const apy = apyData[position.chain];
				position.depositUsd > 0 && position.earnings / position.depositUsd * 100;
				$$renderer.push(`<div class="position-card svelte-18e23a4"${attr_style(`--c: ${stringify(meta.color)}`)}><div class="pos-left svelte-18e23a4"><div class="pos-chain svelte-18e23a4"${attr_style(`color: ${stringify(meta.color)}`)}>${escape_html(meta.icon)} ${escape_html(meta.name)}</div> <div class="pos-asset svelte-18e23a4">${escape_html(position.asset)}</div> <div class="pos-tickets svelte-18e23a4">🎟 ${escape_html(position.shares.toLocaleString())} shares</div></div> <div class="pos-mid svelte-18e23a4"><div class="pos-value svelte-18e23a4">$${escape_html(position.currentValue.toFixed(2))}</div> <div class="pos-deposited svelte-18e23a4">Deposited: $${escape_html(position.depositUsd.toFixed(2))}</div></div> <div class="pos-right svelte-18e23a4"><div${attr_class("pos-earnings svelte-18e23a4", void 0, { "positive": position.earnings >= 0 })}>+$${escape_html(position.earnings.toFixed(4))}</div> <div class="pos-apy svelte-18e23a4"${attr_style(`color: ${stringify(meta.color)}`)}>${escape_html(apy ? apy.totalApy.toFixed(1) : "—")}% APY</div> <div class="pos-shares svelte-18e23a4">${escape_html(position.shares.toFixed(4))} stLUCK</div></div></div>`);
			}
			$$renderer.push(`<!--]--></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		if ($$store_subs) unsubscribe_stores($$store_subs);
	});
}
//#endregion
//#region src/lib/components/TxHistory.svelte
function TxHistory($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var $$store_subs;
		let transactions = fallback($$props["transactions"], () => [], true);
		const typeIcon = {
			deposit: "⬆",
			withdraw: "⬇",
			claim: "🎁"
		};
		const typeColor = {
			deposit: "#35D07F",
			withdraw: "#f87171",
			claim: "#a78bfa"
		};
		const statusBadge = {
			confirmed: {
				label: "Confirmed",
				color: "#4ade80"
			},
			pending: {
				label: "Pending",
				color: "#fbbf24"
			},
			failed: {
				label: "Failed",
				color: "#f87171"
			}
		};
		function timeAgo(ts) {
			const diff = Math.floor(Date.now() / 1e3) - ts;
			if (diff < 60) return `${diff}s ago`;
			if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
			if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
			return `${Math.floor(diff / 86400)}d ago`;
		}
		if (store_get($$store_subs ??= {}, "$wallet", wallet).connected && transactions.length > 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="tx-history svelte-9c3xnc"><div class="tx-header svelte-9c3xnc"><span class="tx-title svelte-9c3xnc">📜 Transaction History</span> <span class="tx-count svelte-9c3xnc">${escape_html(transactions.length)} recent</span></div> <div class="tx-list svelte-9c3xnc"><!--[-->`);
			const each_array = ensure_array_like(transactions);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let tx = each_array[$$index];
				const badge = statusBadge[tx.status] || statusBadge.pending;
				$$renderer.push(`<div class="tx-row svelte-9c3xnc"><div class="tx-icon svelte-9c3xnc"${attr_style(`color: ${stringify(typeColor[tx.type] || "#fff")}`)}>${escape_html(typeIcon[tx.type] || "•")}</div> <div class="tx-info svelte-9c3xnc"><div class="tx-type svelte-9c3xnc"${attr_style(`color: ${stringify(typeColor[tx.type] || "#fff")}`)}>${escape_html(tx.type.replace("_", " ").replace(/^\w/, (c) => c.toUpperCase()))}</div> <div class="tx-meta svelte-9c3xnc">${escape_html(tx.chain.toUpperCase())} · ${escape_html(timeAgo(tx.created_at))}</div></div> <div class="tx-amount svelte-9c3xnc"><div class="tx-val svelte-9c3xnc">$${escape_html(tx.amount.toFixed(2))}</div> <div class="tx-asset svelte-9c3xnc">${escape_html(tx.asset)}</div></div> <div class="tx-status svelte-9c3xnc"${attr_style(`color: ${stringify(badge.color)}; border-color: ${stringify(badge.color)}33; background: ${stringify(badge.color)}0d`)}>${escape_html(badge.label)}</div></div>`);
			}
			$$renderer.push(`<!--]--></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		if ($$store_subs) unsubscribe_stores($$store_subs);
		bind_props($$props, { transactions });
	});
}
//#endregion
//#region src/lib/components/SolanaWallet.svelte
function SolanaWallet($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let showPicker = false;
		$$renderer.push(`<div class="sol-wallet svelte-1gaw2pr">`);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<div class="picker-wrap svelte-1gaw2pr"><button class="connect-sol-btn svelte-1gaw2pr"><span class="svelte-1gaw2pr">🟣</span> Connect Solana <span${attr_class("chevron svelte-1gaw2pr", void 0, { "open": showPicker })}>▾</span></button> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
		$$renderer.push(`<!--]--></div>`);
	});
}
//#endregion
//#region src/routes/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var $$store_subs;
		let allPools, compareCount, apyMap, activeChainApy, filteredPools, solanaPoolCount, nearPoolCount, totalTvl, maxPoolApy;
		let riskFilter = "all";
		let ecosystemFilter = "all";
		let comparisonSet = /* @__PURE__ */ new Set();
		let dynamicPools = [];
		let sessionTxs = [];
		onDestroy(() => {});
		function fmtM(n) {
			return n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : `$${(n / 1e3).toFixed(1)}K`;
		}
		allPools = [...dynamicPools, ...POOLS];
		allPools.filter((p) => comparisonSet.has(p.id));
		compareCount = comparisonSet.size;
		apyMap = store_get($$store_subs ??= {}, "$staking", staking).apyData;
		activeChainApy = apyMap[store_get($$store_subs ??= {}, "$wallet", wallet).chain] ?? apyMap.near;
		filteredPools = allPools.filter((p) => {
			return true;
		});
		solanaPoolCount = allPools.filter((p) => p.chain === "solana").length;
		nearPoolCount = allPools.filter((p) => p.chain === "near").length;
		totalTvl = Object.values(apyMap).reduce((s, a) => s + a.tvl, 0);
		maxPoolApy = Math.max(...allPools.map((p) => calcPoolApy(p.id, activeChainApy.lendingApy, activeChainApy.rewardApy)));
		head("1uha8ag", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>DeFi.md — Solana + Multi-Chain Protocol Deployment</title>`);
			});
			$$renderer.push(`<meta name="description" content="Deploy DeFi protocols from Markdown. Solana liquid staking via Jito &amp; Marinade, Kamino lending, Jupiter DCA, Orca Whirlpool LP, Drift perpetuals — plus NEAR Protocol staking. Powered by IronClaw AI." class="svelte-1uha8ag"/>`);
		});
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="app svelte-1uha8ag">`);
		Topbar($$renderer);
		$$renderer.push(`<!----> <main class="main svelte-1uha8ag"><section class="hero svelte-1uha8ag"><div class="hero-eyebrow svelte-1uha8ag"><span class="badge-dot svelte-1uha8ag"></span> Experimental · v0.2.0 · defi-md/v1 · Solana + NEAR</div> <h1 class="hero-title svelte-1uha8ag">Markdown to Protocol.<br class="svelte-1uha8ag"/> <span class="g-text svelte-1uha8ag">Solana. AI Powered.</span></h1> <p class="hero-sub svelte-1uha8ag">Deploy Solana Anchor programs and NEAR smart contracts directly from <code class="svelte-1uha8ag">defi.md</code> specs. Powered by IronClaw AI.
        Jito · Marinade · Kamino · Jupiter · Orca · Drift · Ref Finance · Burrow.</p> <div class="hero-wallet svelte-1uha8ag">`);
		SolanaWallet($$renderer);
		$$renderer.push(`<!----></div> <div class="hero-stats svelte-1uha8ag"><div class="hs svelte-1uha8ag"><div class="hs-val svelte-1uha8ag">${escape_html(fmtM(totalTvl))}</div> <div class="hs-lbl svelte-1uha8ag">Total Value Locked</div></div> <div class="hs-sep svelte-1uha8ag"></div> <div class="hs svelte-1uha8ag"><div class="hs-val g-text svelte-1uha8ag">${escape_html(maxPoolApy)}%</div> <div class="hs-lbl svelte-1uha8ag">Max Pool APY</div></div> <div class="hs-sep svelte-1uha8ag"></div> <div class="hs svelte-1uha8ag"><div class="hs-val sol-text svelte-1uha8ag">${escape_html(solanaPoolCount)}</div> <div class="hs-lbl svelte-1uha8ag">Solana Pools</div></div> <div class="hs-sep svelte-1uha8ag"></div> <div class="hs svelte-1uha8ag"><div class="hs-val svelte-1uha8ag">${escape_html(nearPoolCount)}</div> <div class="hs-lbl svelte-1uha8ag">NEAR Pools</div></div> <div class="hs-sep svelte-1uha8ag"></div> <div class="hs svelte-1uha8ag"><div class="hs-val svelte-1uha8ag">14</div> <div class="hs-lbl svelte-1uha8ag">Protocols</div></div></div></section> <section class="section svelte-1uha8ag" id="pools"><div class="sec-header svelte-1uha8ag"><div class="svelte-1uha8ag"><h2 class="sec-title svelte-1uha8ag">Staking Pools</h2> <p class="sec-sub svelte-1uha8ag">All pools derived from <code class="svelte-1uha8ag">defi.md</code> spec. Click <strong class="svelte-1uha8ag">Details</strong> to view full spec.</p></div> <div class="filters svelte-1uha8ag"><div class="filter-group svelte-1uha8ag"><span class="filter-label svelte-1uha8ag">Ecosystem</span> <div class="filter-btns svelte-1uha8ag"><button${attr_class("filter-btn svelte-1uha8ag", void 0, { "active": ecosystemFilter === "all" })}>All</button> <button${attr_class("filter-btn sol-btn svelte-1uha8ag", void 0, { "active": ecosystemFilter === "solana" })}>🟣 Solana</button> <button${attr_class("filter-btn svelte-1uha8ag", void 0, { "active": ecosystemFilter === "near" })}>🌐 NEAR</button></div></div> <div class="filter-group svelte-1uha8ag"><span class="filter-label svelte-1uha8ag">Risk</span> <div class="filter-btns svelte-1uha8ag"><!--[-->`);
		const each_array = ensure_array_like([
			"all",
			"low",
			"medium"
		]);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let r = each_array[$$index];
			$$renderer.push(`<button${attr_class("filter-btn svelte-1uha8ag", void 0, { "active": riskFilter === r })}>${escape_html(r === "all" ? "All" : r === "low" ? "🟢 Low" : "🟡 Med")}</button>`);
		}
		$$renderer.push(`<!--]--></div></div></div></div> `);
		if (!store_get($$store_subs ??= {}, "$wallet", wallet).connected) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="connect-banner svelte-1uha8ag"><div class="cb-icon svelte-1uha8ag">🔐</div> <div class="svelte-1uha8ag"><div class="cb-title svelte-1uha8ag">Connect wallet to start staking</div> <div class="cb-sub svelte-1uha8ag">Powered by Privy — embedded wallets, MetaMask, WalletConnect and more</div></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="pools-grid svelte-1uha8ag"><!--[-->`);
		const each_array_1 = ensure_array_like(filteredPools);
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let pool = each_array_1[$$index_1];
			$$renderer.push(`<div class="pool-card-wrapper svelte-1uha8ag"><button${attr_class("compare-toggle svelte-1uha8ag", void 0, { "selected": comparisonSet.has(pool.id) })}${attr("title", comparisonSet.has(pool.id) ? "Remove from comparison" : "Add to comparison")}>${escape_html(comparisonSet.has(pool.id) ? "✓ Compare" : "⚖️ Compare")}</button> `);
			PoolCard($$renderer, {
				pool,
				apyData: activeChainApy
			});
			$$renderer.push(`<!----></div>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (filteredPools.length === 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="empty-state svelte-1uha8ag">No pools match current filters.</div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></section> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <section class="section svelte-1uha8ag">`);
		Portfolio($$renderer);
		$$renderer.push(`<!----></section> <section class="section svelte-1uha8ag">`);
		TxHistory($$renderer, { transactions: sessionTxs });
		$$renderer.push(`<!----></section> <footer class="footer svelte-1uha8ag"><div class="ft-brand svelte-1uha8ag">📄 DeFi.md <span class="svelte-1uha8ag">v0.2.0 · IronClaw AI · Solana + NEAR</span></div> <div class="ft-spec svelte-1uha8ag">spec: defi-md/v1 · Powered by NEAR AI</div></footer></main></div> `);
		if (compareCount >= 2) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="compare-bar svelte-1uha8ag"><div class="compare-bar-info svelte-1uha8ag"><span class="compare-count svelte-1uha8ag">${escape_html(compareCount)}</span> pools selected</div> <div class="compare-bar-actions svelte-1uha8ag"><button class="compare-show-btn svelte-1uha8ag">⚖️ Compare Now</button> <button class="compare-clear-btn svelte-1uha8ag">✕</button></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		if ($$store_subs) unsubscribe_stores($$store_subs);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-EWV2ijic.js.map
