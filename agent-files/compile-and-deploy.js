#!/usr/bin/env node
/**
 * Compile TestToken.sol and deploy to Avalanche Custom Chain
 * Uses solc-js for compilation and ethers.js for deployment
 */

const solc = require('solc');
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

async function main() {
    const RPC_URL = process.env.AVAX_CUSTOM_RPC_URL || "https://api.avax-test.network/ext/bc/C/rpc";
    const PRIVATE_KEY = process.env.AVAX_PRIVATE_KEY;
    const CONTRACT_SOURCE = "./contracts/TestTokenMinimal.sol";

    console.log("🔧 Compiling TestToken contract...\n");

    // Check private key
    if (!PRIVATE_KEY) {
        console.error("❌ AVAX_PRIVATE_KEY not set!");
        process.exit(1);
    }

    // Read source
    const source = fs.readFileSync(CONTRACT_SOURCE, "utf8");
    const input = {
        language: "Solidity",
        sources: {
            "contracts/TestTokenMinimal.sol": {
                content: source
            }
        },
        settings: {
            outputSelection: {
                "*": {
                    "*": ["abi", "evm.bytecode"]
                }
            }
        }
    };

    // Compile
    const compiled = JSON.parse(solc.compile(JSON.stringify(input)));
    
    if (compiled.errors) {
        compiled.errors.forEach(err => {
            if (err.severity === "error") {
                console.error(`❌ Compilation error: ${err.formattedMessage}`);
                process.exit(1);
            }
        });
    }

    const contract = compiled.contracts["contracts/TestTokenMinimal.sol"]["TestToken"];
    const bytecode = contract.evm.bytecode.object;
    const abi = contract.abi;

    console.log("✅ Compilation successful!");
    console.log(`   Bytecode size: ${bytecode.length / 2} bytes\n`);

    // Setup provider and wallet
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

    console.log(`👛 Deploying from: ${wallet.address}`);
    
    // Check balance
    const balance = await provider.getBalance(wallet.address);
    console.log(`   Balance: ${ethers.formatEther(balance)} AVAX\n`);

    if (balance < ethers.parseEther("0.01")) {
        console.error("❌ Insufficient balance for deployment");
        process.exit(1);
    }

    // Deploy
    console.log("🚀 Deploying contract...");
    const factory = new ethers.ContractFactory(abi, bytecode, wallet);
    
    try {
        const contractInstance = await factory.deploy(wallet.address);
        await contractInstance.waitForDeployment();
        
        const address = await contractInstance.getAddress();
        const deployTx = await contractInstance.deploymentTransaction();
        const receipt = await deployTx.wait();
        
        console.log("\n✅ Deployment successful!");
        console.log(`   Contract Address: ${address}`);
        console.log(`   Transaction Hash: ${receipt.hash}`);
        console.log(`   Gas Used: ${receipt.gasUsed}`);
        
        // Verify deployment
        console.log("\n🔍 Verifying deployment...");
        const deployedContract = new ethers.Contract(address, abi, provider);
        const name = await deployedContract.name();
        const symbol = await deployedContract.symbol();
        const totalSupply = await deployedContract.totalSupply();
        
        console.log(`   Name: ${name}`);
        console.log(`   Symbol: ${symbol}`);
        console.log(`   Total Supply: ${ethers.formatUnits(totalSupply, 18)} TT`);
        
        // Prepare result
        const result = {
            vaultAddress: address,
            specUri: `file://${path.resolve(CONTRACT_SOURCE)}`,
            registryTx: receipt.hash,
            chainId: "avax_custom",
            tokenName: name,
            tokenSymbol: symbol,
            initialSupply: ethers.formatUnits(totalSupply, 18),
            deploymentTime: new Date().toISOString(),
            blockNumber: receipt.blockNumber,
            gasUsed: receipt.gasUsed.toString()
        };
        
        // Save results
        fs.writeFileSync("deployment-results.json", JSON.stringify(result, null, 2));
        console.log("\n📋 Result saved to: deployment-results.json");
        console.log("\n" + JSON.stringify(result, null, 2));
        
        return result;
        
    } catch (error) {
        console.error("❌ Deployment failed:", error.message);
        process.exit(1);
    }
}

main();
