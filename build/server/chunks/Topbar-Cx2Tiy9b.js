import { c as ensure_array_like, d as attr, b as attr_class, a as store_get, e as escape_html, i as attr_style, j as stringify, f as unsubscribe_stores, l as derived$1, g as getContext, w as writable } from './dev-BM1A5JAD.js';
import './internal-B53DEEgr.js';
import './client-CWAWgBqz.js';
import '@solana/web3.js';

//#region src/lib/stores/wallet.ts
var initialState = {
	connected: false,
	address: null,
	chain: "solana",
	privyReady: false,
	balance: {
		SOL: 0,
		USDC: 0,
		NEAR: 0,
		stLUCK: 0
	}
};
function createWalletStore() {
	const { subscribe, set, update } = writable(initialState);
	return {
		subscribe,
		connect: (address) => {
			update((s) => ({
				...s,
				connected: true,
				address,
				privyReady: true,
				balance: {
					SOL: 2.5 + Math.random() * 10,
					USDC: 2500 + Math.random() * 5e3,
					NEAR: 100 + Math.random() * 500,
					stLUCK: 0
				}
			}));
		},
		disconnect: () => set(initialState),
		switchChain: (chain) => update((s) => ({
			...s,
			chain
		})),
		setReady: () => update((s) => ({
			...s,
			privyReady: true
		}))
	};
}
var wallet = createWalletStore();
derived$1(wallet, ($w) => $w.connected);
var shortAddress = derived$1(wallet, ($w) => $w.address ? `${$w.address.slice(0, 6)}...${$w.address.slice(-4)}` : null);
//#endregion
//#region node_modules/@sveltejs/kit/src/runtime/app/stores.js
/**
* A function that returns all of the contextual stores. On the server, this must be called during component initialization.
* Only use this if you need to defer store subscription until after the component has mounted, for some reason.
*
* @deprecated Use `$app/state` instead (requires Svelte 5, [see docs for more info](https://svelte.dev/docs/kit/migrating-to-sveltekit-2#SvelteKit-2.12:-$app-stores-deprecated))
*/
var getStores = () => {
	const stores$1 = getContext("__svelte__");
	return {
		/** @type {typeof page} */
		page: { subscribe: stores$1.page.subscribe },
		/** @type {typeof navigating} */
		navigating: { subscribe: stores$1.navigating.subscribe },
		/** @type {typeof updated} */
		updated: stores$1.updated
	};
};
/**
* A readable store whose value contains page data.
*
* On the server, this store can only be subscribed to during component initialization. In the browser, it can be subscribed to at any time.
*
* @deprecated Use `page` from `$app/state` instead (requires Svelte 5, [see docs for more info](https://svelte.dev/docs/kit/migrating-to-sveltekit-2#SvelteKit-2.12:-$app-stores-deprecated))
* @type {import('svelte/store').Readable<import('@sveltejs/kit').Page>}
*/
var page = { subscribe(fn) {
	return getStores().page.subscribe(fn);
} };
//#endregion
//#region src/lib/components/Topbar.svelte
function Topbar($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var $$store_subs;
		const chains = [{
			id: "near",
			name: "NEAR",
			icon: "🌐",
			color: "#00C1DE"
		}, {
			id: "solana",
			name: "Solana",
			icon: "🟣",
			color: "#9945FF"
		}];
		const navLinks = [
			{
				href: "/",
				label: "Pools",
				icon: "📦"
			},
			{
				href: "/editor",
				label: "Editor",
				icon: "📝"
			},
			{
				href: "/profile",
				label: "Profile",
				icon: "👤"
			}
		];
		$$renderer.push(`<header class="topbar svelte-h6bux4"><div class="topbar-left svelte-h6bux4"><a href="/" class="brand svelte-h6bux4"><div class="brand-icon svelte-h6bux4">📄</div> <span class="brand-name svelte-h6bux4">DeFi.md</span></a> <nav class="nav-links svelte-h6bux4"><!--[-->`);
		const each_array = ensure_array_like(navLinks);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let link = each_array[$$index];
			$$renderer.push(`<a${attr("href", link.href)}${attr_class("nav-link svelte-h6bux4", void 0, { "active": store_get($$store_subs ??= {}, "$page", page).url.pathname === link.href })}><span>${escape_html(link.icon)}</span> <span>${escape_html(link.label)}</span></a>`);
		}
		$$renderer.push(`<!--]--></nav></div> <nav class="chain-selector svelte-h6bux4"><!--[-->`);
		const each_array_1 = ensure_array_like(chains);
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let chain = each_array_1[$$index_1];
			$$renderer.push(`<button${attr_class("chain-btn svelte-h6bux4", void 0, { "active": store_get($$store_subs ??= {}, "$wallet", wallet).chain === chain.id })}${attr_style(`--chain-color: ${stringify(chain.color)}`)}${attr("disabled", !store_get($$store_subs ??= {}, "$wallet", wallet).connected, true)}><span>${escape_html(chain.icon)}</span> <span>${escape_html(chain.name)}</span></button>`);
		}
		$$renderer.push(`<!--]--></nav> <div class="wallet-section svelte-h6bux4">`);
		if (store_get($$store_subs ??= {}, "$wallet", wallet).connected) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div class="wallet-info svelte-h6bux4"><div class="wallet-chain svelte-h6bux4"${attr_style(`background: ${stringify(chains.find((c) => c.id === store_get($$store_subs ??= {}, "$wallet", wallet).chain)?.color)}22; border-color: ${stringify(chains.find((c) => c.id === store_get($$store_subs ??= {}, "$wallet", wallet).chain)?.color)}55`)}><span class="dot svelte-h6bux4"${attr_style(`background: ${stringify(chains.find((c) => c.id === store_get($$store_subs ??= {}, "$wallet", wallet).chain)?.color)}`)}></span> <span>${escape_html(chains.find((c) => c.id === store_get($$store_subs ??= {}, "$wallet", wallet).chain)?.name)}</span></div> <button class="wallet-addr svelte-h6bux4" title="Click to disconnect">${escape_html(store_get($$store_subs ??= {}, "$shortAddress", shortAddress))}</button></div>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<button class="connect-btn svelte-h6bux4"><span class="connect-icon svelte-h6bux4">🔐</span> Connect Wallet</button>`);
		}
		$$renderer.push(`<!--]--></div></header>`);
		if ($$store_subs) unsubscribe_stores($$store_subs);
	});
}

export { Topbar as T, wallet as w };
//# sourceMappingURL=Topbar-Cx2Tiy9b.js.map
