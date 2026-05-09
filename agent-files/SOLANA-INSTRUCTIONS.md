# Solana Deployment Instructions

When requested to deploy to Solana (DevNet), follow these steps:

1. **Analyze the Protocol**: Read the provided markdown specification to understand the program logic.
2. **Generate Anchor Code**: Create the Rust program in a new directory under `contracts/` (e.g., `contracts/my-program`).
3. **Use Deployment Scripts**:
   - Prefer `deploy-solana-node.js` for programmatic deployment.
   - You can also use `deploy-solana.sh` if you prefer a bash script.
4. **Environment**:
   - The Solana CLI and Anchor are pre-installed.
   - Use DevNet (`https://api.devnet.solana.com`).
5. **Output**:
   - Ensure the final response is valid JSON containing:
     - `vaultAddress`: The Program ID.
     - `specUri`: The file path to the source code.
     - `registryTx`: The transaction signature.

Example result:
```json
{
  "vaultAddress": "LSTk1234567890123456789012345678901234567890",
  "specUri": "file:///home/agent/openclaw/contracts/my-program/programs/my-program/src/lib.rs",
  "registryTx": "5T1u..."
}
```
