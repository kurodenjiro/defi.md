# OpenClaw Deployment Agent Configuration

This directory contains the source code and configuration for the **OpenClaw Deployment Agent**, specialized for multi-chain (EVM & Solana) smart contract generation and deployment.

## 🛠 Setup Instructions

### 1. File Structure
The agent expects to run in a workspace where the following files are present:
- `SOUL.md`: Core personality and behavior.
- `SOLANA-INSTRUCTIONS.md`: Specific procedures for Solana DevNet.
- `TOOLS.md`: Local environment and tool usage notes.
- `deploy-solana-node.js`: Main deployment script for Solana.
- `compile-and-deploy.js`: Main deployment script for EVM.

### 2. OpenClaw Configuration (`openclaw.json`)
Configure your OpenClaw instance to point to this agent. Ensure the gateway is in `token` mode for backend authentication.

```json
{
  "gateway": {
    "mode": "local",
    "auth": {
      "mode": "token",
      "token": "YOUR_SECURE_TOKEN"
    },
    "bind": "lan",
    "port": 18789
  },
  "agents": {
    "defaults": {
      "model": "gpt-4-turbo"
    }
  }
}
```

### 3. Environment Variables
The following environment variables must be set on the host running the OpenClaw gateway:

**EVM Configuration:**
- `AVAX_CUSTOM_RPC_URL`: RPC endpoint for Avalanche custom networks.
- `AVAX_PRIVATE_KEY`: Private key for EVM deployments.
- `SEPOLIA_RPC_URL`: RPC endpoint for Sepolia testnet.

**Solana Configuration:**
- `SOLANA_RPC_URL`: Defaults to `https://api.devnet.solana.com`.
- `SOLANA_KEYPAIR`: Path to the Solana keypair JSON file (defaults to `~/.config/solana/id.json`).

### 4. Solana Dependencies
Ensure the following are installed in the agent's environment:
- **Solana CLI**: `sh -c "$(curl -sSfL https://release.solana.com/stable/install)"`
- **Anchor CLI**: `cargo install --git https://github.com/coral-xyz/anchor avm --locked --force && avm install latest && avm use latest`

---

## 🚀 How it Works
When a deployment request is received via the SvelteKit backend:
1. The backend establishes a WebSocket connection to the gateway.
2. It sends the `defi.md` specification in a `chat.send` request.
3. The agent analyzes the spec, generates the code (Solidity or Rust), and executes the corresponding deployment script.
4. The result (Address/Program ID, TX Hash) is returned as a JSON object.

## 📦 Local Agent Files
The files for this agent are stored in the `/agent-files` directory of this repository. To update the live agent, copy these files to the agent's home directory on the server.
