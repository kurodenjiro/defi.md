// deploy-heartbeat.js - Deploy HeartbeatRegistry to Sepolia
// Usage: npx hardhat run scripts/deploy-heartbeat.js --network sepolia

const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying HeartbeatRegistry contract...");

  const HeartbeatRegistry = await hre.ethers.getContractFactory("HeartbeatRegistry");
  const contract = await HeartbeatRegistry.deploy();

  await contract.waitForDeployment();
  
  const contractAddress = await contract.getAddress();
  
  console.log("✅ HeartbeatRegistry deployed to:", contractAddress);
  console.log("\n📝 Deployment complete!");
  console.log("   Contract Address:", contractAddress);
  console.log("   Network:", hre.network.name);
  console.log("\n🔍 Verify on Etherscan:");
  console.log("   npx hardhat verify --network", hre.network.name, contractAddress);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
