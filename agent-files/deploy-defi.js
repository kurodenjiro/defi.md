// deploy-defi.js - Deploy TestToken to Avalanche Custom RPC
const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

// Configuration
const AVAX_CUSTOM_RPC = process.env.AVAX_CUSTOM_RPC_URL || "https://api.avax-test.network/ext/bc/C/rpc";
const PRIVATE_KEY = process.env.AVAX_PRIVATE_KEY;

// Contract source (will be compiled and loaded)
const CONTRACT_ARTIFACT_PATH = "./artifacts/contracts/TestToken.sol/TestToken.json";

async function main() {
    console.log("🚀 Deploying TestToken to Avalanche Custom RPC...");
    
    if (!PRIVATE_KEY) {
        console.error("❌ AVAX_PRIVATE_KEY environment variable not set");
        process.exit(1);
    }
    
    // Setup provider and wallet
    const provider = new ethers.JsonRpcProvider(AVAX_CUSTOM_RPC);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
    
    console.log(`   Wallet: ${wallet.address}`);
    const balance = await provider.getBalance(wallet.address);
    console.log(`   Balance: ${ethers.formatEther(balance)} AVAX`);
    
    // Load contract bytecode and ABI
    let contractBytecode, contractAbi;
    
    try {
        const artifact = JSON.parse(fs.readFileSync(CONTRACT_ARTIFACT_PATH, "utf8"));
        contractBytecode = artifact.bytecode;
        contractAbi = artifact.abi;
        console.log("✅ Contract artifact loaded");
    } catch (err) {
        console.log("⚠️  Contract not compiled. Using inline contract...");
        // Fallback: inline minimal ERC20 deployment
        contractBytecode = "0x608060405234801561001057600080fd5b50"; // Placeholder
        throw new Error("Contract artifact not found. Run: npx hardhat compile");
    }
    
    const factory = new ethers.ContractFactory(contractAbi, contractBytecode, wallet);
    
    console.log("📡 Deploying contract...");
    const contract = await factory.deploy(wallet.address);
    await contract.waitForDeployment();
    
    const contractAddress = await contract.getAddress();
    console.log(`✅ TestToken deployed at: ${contractAddress}`);
    console.log(`   Chain: Avalanche Custom`);
    console.log(`   Initial Supply: 1,000,000 TT`);
    
    // Get transaction hash
    const deployTx = await contract.deploymentTransaction();
    const receipt = await deployTx.wait();
    
    const registryTx = receipt.hash;
    
    return {
        vaultAddress: contractAddress,
        specUri: `https://raw.githubusercontent.com/openclaw/defi-spec/main/TestToken.md`,
        registryTx: registryTx,
        chainId: "avax_custom",
        tokenName: "TestToken",
        tokenSymbol: "TT",
        initialSupply: "1000000"
    };
}

main()
    .then(result => {
        console.log("\n📋 Deployment Results:");
        console.log(JSON.stringify(result, null, 2));
        
        // Save results to file
        const output = {
            ...result,
            deploymentTime: new Date().toISOString(),
            specUri: "file:///home/agent/openclaw/contracts/DeFi.md"
        };
        fs.writeFileSync("/home/agent/openclaw/deployment-results.json", JSON.stringify(output, null, 2));
        
        process.exit(0);
    })
    .catch(error => {
        console.error("❌ Deployment failed:", error);
        process.exit(1);
    });
