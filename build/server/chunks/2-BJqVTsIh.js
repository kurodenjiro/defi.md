import { g as getDb } from './database-Jp99Qb_C.js';
import './private-B6WYqN7R.js';
import 'postgres';

//#region src/routes/+page.server.ts
var load = async () => {
	const sql = await getDb();
	const chains = ["solana", "near"];
	const apyRows = {};
	for (const chain of chains) {
		const row = (await sql`
      SELECT * FROM apy_snapshots 
      WHERE chain = ${chain} 
      ORDER BY snapped_at DESC LIMIT 1
    `)[0];
		if (row) apyRows[chain] = {
			chain: row.chain,
			lendingApy: row.lending_apy,
			rewardApy: row.reward_apy,
			totalApy: row.total_apy,
			tvl: row.tvl,
			activeUsers: row.active_users
		};
		else apyRows[chain] = {
			chain,
			lendingApy: chain === "solana" ? 8.5 : 6.5,
			rewardApy: chain === "solana" ? 12 : 8,
			totalApy: chain === "solana" ? 20.5 : 14.5,
			tvl: chain === "solana" ? 125e5 : 42e5,
			activeUsers: chain === "solana" ? 8400 : 1200
		};
	}
	return { apyRows };
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 2;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-EWV2ijic.js')).default;
const server_id = "src/routes/+page.server.ts";
const imports = ["_app/immutable/nodes/2.BnaKmapZ.js","_app/immutable/chunks/DF4YQPBj.js","_app/immutable/chunks/B-6-4p41.js","_app/immutable/chunks/DryiEZtn.js","_app/immutable/chunks/C4_56FU0.js","_app/immutable/chunks/Cfug8aQt.js","_app/immutable/chunks/CZnkJx_-.js","_app/immutable/chunks/C7R8LP55.js"];
const stylesheets = ["_app/immutable/assets/Topbar.-vODMizQ.css","_app/immutable/assets/FavoriteButton.DpqhhU1A.css","_app/immutable/assets/2.BWKQsIf8.css"];
const fonts = [];

export { component, fonts, imports, index, _page_server_ts as server, server_id, stylesheets };
//# sourceMappingURL=2-BJqVTsIh.js.map
