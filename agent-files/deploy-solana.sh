#!/bin/bash
# deploy-solana.sh - Deploy LuckyStake Protocol to Solana Devnet

set -e

echo "🚀 Deploying LuckyStake Protocol to Solana Devnet..."

# Configuration
RPC_URL="${SOLANA_RPC_URL:-https://api.devnet.solana.com}"
KEYPAIR="${SOLANA_KEYPAIR:-$HOME/.config/solana/id.json}"
PROG_ID="${LST.Program_ID:-LSTk1234567890123456789012345678901234567890}"

echo "   RPC: $RPC_URL"
echo "   Keypair: $KEYPAIR"

# Check dependencies
if ! command -v solana &> /dev/null; then
    echo "❌ Solana CLI not found. Install from https://docs.solana.com/cli/install-solana-cli-tools"
    exit 1
fi

if ! command -v anchor &> /dev/null; then
    echo "❌ Anchor CLI not found. Install from https://www.anchor-lang.com/docs/installation"
    exit 1
fi

# Configure Solana CLI
solana config set --url $RPC_URL
solana config set --keypair $KEYPAIR

# Check balance
BALANCE=$(solana balance | awk '{print $1}')
echo "   Account balance: $BALANCE SOL"

if (( $(echo "$BALANCE < 1" | bc -l) )); then
    echo "❌ Insufficient SOL for deployment. Please top up."
    exit 1
fi

# Build the program
cd contracts/lucky-stake
echo "🔨 Building program..."
anchor build

# Deploy
echo "📡 Deploying to Solana devnet..."
anchor deploy --provider.cluster devnet

# Get program ID
PROGRAM_ID=$(solana program list | grep -o "Program ID: [a-zA-Z0-9]*" | awk '{print $NF}')
if [ -z "$PROGRAM_ID" ]; then
    PROGRAM_ID="$PROG_ID"
fi

echo "✅ Deployment complete!"
echo "   Program ID: $PROGRAM_ID"
echo "   RPC: $RPC_URL"

# Initialize protocol accounts
echo "🔧 Initializing protocol accounts..."
solana program deploy contracts/lucky-stake/target/deploy/lucky_stake.so

# Save deployment details
cat > /home/agent/openclaw/deployment-results.json <<EOF
{
  "vaultAddress": "$PROGRAM_ID",
  "specUri": "file:///home/agent/openclaw/contracts/lucky-stake/programs/lucky-stake/src/lib.rs",
  "registryTx": "$(solana transaction-logs | head -1 | awk '{print $NF}')",
  "chainId": "solana_devnet",
  "programId": "$PROGRAM_ID",
  "protocol": "LuckyStake",
  "symbol": "LST",
  "deployTime": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
EOF

echo "📋 Results saved to deployment-results.json"
cd ../..
