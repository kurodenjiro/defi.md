# TestToken Deployment Guide

## Prerequisites
1. Set environment variables:
   ```bash
   export AVAX_CUSTOM_RPC_URL="https://api.avax-test.network/ext/bc/C/rpc"
   export AVAX_PRIVATE_KEY="your-private-key-here"
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Deploy
```bash
npm run deploy
```

## Outputs
- `deployment-results.json` - Contains the deployment details

## Expected JSON Output
```json
{
  "vaultAddress": "0x...",
  "specUri": "file:///home/agent/openclaw/contracts/TestTokenMinimal.sol",
  "registryTx": "0x...",
  "chainId": "avax_custom",
  "tokenName": "TestToken",
  "tokenSymbol": "TT",
  "initialSupply": "1000000",
  "deploymentTime": "ISO-8601-timestamp",
  "blockNumber": 12345,
  "gasUsed": "123456"
}
```
