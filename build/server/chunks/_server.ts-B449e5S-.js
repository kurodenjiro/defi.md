import { g as getDb } from './database-Jp99Qb_C.js';
import { j as json } from './index-CLnuRv4X.js';
import './private-B6WYqN7R.js';
import 'postgres';
import './index-DBqjc0Yf.js';

//#region src/routes/api/apy/+server.ts
var GET = async ({ url }) => {
	const sql = await getDb();
	const chain = url.searchParams.get("chain") || "solana";
	const snapshot = (await sql`
    SELECT * FROM apy_snapshots WHERE chain = ${chain} ORDER BY snapped_at DESC LIMIT 1
  `)[0];
	if (snapshot) return json({
		chain,
		lendingApy: snapshot.lending_apy,
		rewardApy: snapshot.reward_apy,
		totalApy: snapshot.total_apy,
		tvl: snapshot.tvl,
		activeUsers: snapshot.active_users,
		snappedAt: snapshot.snapped_at
	});
	const mockData = {
		solana: {
			chain: "solana",
			lendingApy: 8.5,
			rewardApy: 12,
			totalApy: 20.5,
			tvl: 125e5,
			activeUsers: 8400,
			snappedAt: (/* @__PURE__ */ new Date()).toISOString(),
			source: "mock"
		},
		near: {
			chain: "near",
			lendingApy: 6.1,
			rewardApy: 7.2,
			totalApy: 13.3,
			tvl: 89e4,
			activeUsers: 341,
			snappedAt: (/* @__PURE__ */ new Date()).toISOString(),
			source: "mock"
		}
	};
	return json(mockData[chain] ?? mockData["solana"]);
};

export { GET };
//# sourceMappingURL=_server.ts-B449e5S-.js.map
