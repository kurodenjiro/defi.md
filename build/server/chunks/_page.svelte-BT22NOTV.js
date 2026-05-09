import { w as writable, e as escape_html, a as store_get, c as ensure_array_like, b as attr_class, d as attr, f as unsubscribe_stores } from './dev-BM1A5JAD.js';
import './client-CWAWgBqz.js';
import { T as Topbar } from './Topbar-Cx2Tiy9b.js';
import './internal-B53DEEgr.js';
import '@solana/web3.js';
import './index-DBqjc0Yf.js';

//#region src/lib/stores/contracts.ts
var generatedContracts = writable([]);

//#region src/routes/editor/contracts/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		var $$store_subs;
		let activeContract = 0;
		let deploying = false;
		$$renderer.push(`<div class="app svelte-zinequ">`);
		Topbar($$renderer);
		$$renderer.push(`<!----> <main class="main svelte-zinequ"><div class="editor-header"><div class="header-left svelte-zinequ"><button class="btn-back svelte-zinequ">← Back to Editor</button> <h1>⚡ Smart Contracts &amp; Deployment</h1></div> <div class="header-actions svelte-zinequ"><div class="status-badge svelte-zinequ">✅ Registered on OpenClaw</div> <span class="count">${escape_html(store_get($$store_subs ??= {}, "$generatedContracts", generatedContracts).length)} files generated</span></div></div> <div class="content svelte-zinequ"><div class="tabs svelte-zinequ"><!--[-->`);
		const each_array = ensure_array_like(store_get($$store_subs ??= {}, "$generatedContracts", generatedContracts));
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			let c = each_array[i];
			$$renderer.push(`<button${attr_class("tab svelte-zinequ", void 0, { "active": activeContract === i })}><span class="icon">${escape_html(c.type === "test" ? "🧪" : c.type === "deploy" ? "🚀" : "📜")}</span> ${escape_html(c.filename)}</button>`);
		}
		$$renderer.push(`<!--]--></div> <div class="viewer svelte-zinequ">`);
		if (store_get($$store_subs ??= {}, "$generatedContracts", generatedContracts)[activeContract]) {
			$$renderer.push("<!--[0-->");
			const c = store_get($$store_subs ??= {}, "$generatedContracts", generatedContracts)[activeContract];
			$$renderer.push(`<div class="viewer-header svelte-zinequ"><div class="type-badge" style="color:#35D07F">${escape_html(c.type)}</div> <div class="actions svelte-zinequ"><button class="btn svelte-zinequ">⬇ Download</button> <button class="btn btn-primary svelte-zinequ"${attr("disabled", deploying, true)}>${escape_html("🚀 Create via OpenClaw")}</button></div></div> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <pre class="code svelte-zinequ"><code>${escape_html(c.content)}</code></pre>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div></main></div>`);
		if ($$store_subs) unsubscribe_stores($$store_subs);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-BT22NOTV.js.map
