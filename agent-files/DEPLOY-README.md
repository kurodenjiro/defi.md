# 🚀 How to Deploy HeartbeatRegistry Contract

## ✅ Option 1: Remix IDE (Fastest - No Install Required!)

1. **Open Remix**: https://remix.ethereum.org
2. **Create New File**: Click `+` icon, name it `HeartbeatRegistry.sol`
3. **Copy & Paste** the contract code from: `./contracts/HeartbeatRegistry.sol`
4. **Compile**: 
   - Click the Solidity icon (left sidebar)
   - Click "Compile HeartbeatRegistry.sol"
5. **Deploy**:
   - Click the "Deploy & Run Transactions" icon
   - Select Environment: "Injected Provider" (MetaMask) or "Web3 Provider"
   - Connect to Sepolia testnet (switch network in MetaMask)
   - Click "Deploy"

**Done!** Your contract is live on Sepolia! 🎉

---

## ⚙️ Option 2: Local Hardhat (If You Want More Control)

```bash
# 1. Fix npm install
cd /home/agent/openclaw
rm -rf node_modules package-lock.json
npm install

# 2. Set your credentials
export SEPOLIA_RPC_URL="https://rpc.sepolia.org"
export PRIVATE_KEY="your-0x-prefixed-private-key"

# 3. Compile
npx hardhat compile

# 4. Deploy
npx hardhat run scripts/deploy-heartbeat.js --network sepolia

# 5. Verify (optional)
npx hardhat verify --network sepolia <DEPLOYED-ADDRESS>
```

---

## 📋 Contract Details

| Field | Value |
|-------|-------|
| **Name** | HeartbeatRegistry |
| **Version** | Solidity ^0.8.20 |
| **Network** | Sepolia Testnet (or any EVM chain) |
| **Initial Task** | "Convert markdown file to smart contract and deploy" |
| **Interval** | 7 days (604800 seconds) |

---

## 🔑 Getting Sepolia ETH & RPC

- **Sepolia Faucet** (free test ETH): https://sepoliafaucet.com/
- **Sepolia RPC URL**: `https://rpc.sepolia.org`
- **Chain ID**: `11155111`

---

## ✅ Weekhook Status

| Component | Status |
|-----------|--------|
| HEARTBEAT.md | ✅ Active |
| Contract Source | ✅ Ready (`contracts/HeartbeatRegistry.sol`) |
| Deployment Guide | ✅ This file |
| Next Execution | `2026-05-16 18:18:02 UTC` (7 days from now) |

---

**Start with Option 1 (Remix) - it takes 2 minutes!** 🚀
