import qrcode from 'qrcode-terminal';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import chalk from 'chalk';

export interface FundingWallet {
  privateKey: `0x${string}`;
  address: `0x${string}`;
}

/**
 * Creates a fresh ephemeral wallet for receiving gas funding.
 */
export function createFundingWallet(): FundingWallet {
  const privateKey = generatePrivateKey();
  const account = privateKeyToAccount(privateKey);
  return { privateKey, address: account.address };
}

/**
 * Displays a QR code in the terminal for the funding address
 * and prints clear instructions for the user.
 */
export function showFundingQR(
  address: string,
  chain: string,
  requiredAmount: string,
  token: string
): void {
  console.log('\n' + chalk.bold.cyan('━'.repeat(60)));
  console.log(chalk.bold.yellow('  💰 Deposit Required to Deploy'));
  console.log(chalk.bold.cyan('━'.repeat(60)));

  console.log(chalk.gray('\n  Scan QR code or copy address below:\n'));

  // Generate QR code in terminal
  qrcode.generate(address, { small: true }, (qr: string) => {
    // Indent the QR code
    const indented = qr.split('\n').map(l => '  ' + l).join('\n');
    console.log(indented);
  });

  console.log(chalk.bold.white('  Address:'));
  console.log(chalk.green('  ' + address));
  console.log();
  console.log(chalk.bold.white('  Required Amount:'));
  console.log(chalk.yellow(`  ${requiredAmount} ${token}`));
  console.log();
  console.log(chalk.bold.white('  Chain:'));
  console.log(chalk.cyan('  ' + chain));
  console.log();
  console.log(chalk.gray('  This wallet is used only for deploying your contracts.'));
  console.log(chalk.gray('  Any remaining balance can be swept after deployment.'));
  console.log(chalk.bold.cyan('━'.repeat(60)) + '\n');
}

/**
 * Returns the required gas estimate for deploying on a given chain.
 */
export function estimateGasRequired(chain: string): { amount: string; token: string } {
  const gasMap: Record<string, { amount: string; token: string }> = {
    celo:          { amount: '0.5',   token: 'CELO'  },
    alfajores:     { amount: '0.5',   token: 'CELO'  },
    base:          { amount: '0.002', token: 'ETH'   },
    base_sepolia:  { amount: '0.002', token: 'ETH'   },
    solana:        { amount: '0.05',  token: 'SOL'   },
    solana_devnet: { amount: '0.05',  token: 'SOL'   },
    near:          { amount: '1.0',   token: 'NEAR'  },
  };
  return gasMap[chain] ?? { amount: '0.01', token: 'ETH' };
}
