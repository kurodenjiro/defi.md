import { g as getDb } from './database-Jp99Qb_C.js';
import { j as json } from './index-CLnuRv4X.js';
import './private-B6WYqN7R.js';
import 'postgres';
import './index-DBqjc0Yf.js';

//#region src/routes/api/stake/+server.ts
var POST = async ({ request }) => {
	const sql = await getDb();
	const { wallet, type, asset, amount, chain, txHash } = await request.json();
	if (!wallet || !type || !asset || !amount || !chain) return json({ error: "Missing required fields" }, { status: 400 });
	let user = (await sql`SELECT * FROM users WHERE wallet = ${wallet}`)[0];
	if (!user) {
		const userId = crypto.randomUUID();
		await sql`INSERT INTO users (id, wallet, chain) VALUES (${userId}, ${wallet}, ${chain})`;
		user = { id: userId };
	}
	const txId = crypto.randomUUID();
	await sql`
    INSERT INTO transactions (id, user_id, type, asset, amount, shares, tx_hash, chain, status)
    VALUES (${txId}, ${user.id}, ${type}, ${asset}, ${amount}, ${amount * .9998}, ${txHash || null}, ${chain}, 'pending')
  `;
	if (type === "deposit") {
		const existing = (await sql`SELECT * FROM positions WHERE user_id = ${user.id} AND chain = ${chain} AND asset = ${asset}`)[0];
		if (existing) await sql`
        UPDATE positions SET shares = ${existing.shares + amount * .9998}, deposit_usd = ${existing.deposit_usd + amount}, updated_at = EXTRACT(EPOCH FROM NOW())
        WHERE id = ${existing.id}
      `;
		else await sql`
        INSERT INTO positions (id, user_id, chain, asset, shares, deposit_usd)
        VALUES (${crypto.randomUUID()}, ${user.id}, ${chain}, ${asset}, ${amount * .9998}, ${amount})
      `;
	} else if (type === "withdraw") {
		const position = (await sql`SELECT * FROM positions WHERE user_id = ${user.id} AND chain = ${chain} AND asset = ${asset}`)[0];
		if (position) {
			const ratio = Math.min(1, amount / position.deposit_usd);
			const newShares = position.shares * (1 - ratio);
			const newDeposit = position.deposit_usd - amount;
			if (newDeposit <= 0) await sql`DELETE FROM positions WHERE id = ${position.id}`;
			else await sql`UPDATE positions SET shares=${newShares}, deposit_usd=${newDeposit}, updated_at=EXTRACT(EPOCH FROM NOW()) WHERE id=${position.id}`;
		}
	}
	await sql`UPDATE transactions SET status = 'confirmed' WHERE id = ${txId}`;
	return json({
		success: true,
		txId,
		userId: user.id
	});
};
var GET = async ({ url }) => {
	const sql = await getDb();
	const wallet = url.searchParams.get("wallet");
	if (!wallet) return json({ error: "Missing wallet" }, { status: 400 });
	const user = (await sql`SELECT * FROM users WHERE wallet = ${wallet}`)[0];
	if (!user) return json({
		positions: [],
		transactions: []
	});
	return json({
		positions: await sql`SELECT * FROM positions WHERE user_id = ${user.id}`,
		transactions: await sql`SELECT * FROM transactions WHERE user_id = ${user.id} ORDER BY created_at DESC LIMIT 50`
	});
};

export { GET, POST };
//# sourceMappingURL=_server.ts-DKP_iYvu.js.map
