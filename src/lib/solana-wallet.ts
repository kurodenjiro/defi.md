import { wallet } from './stores/wallet';
import { browser } from '$app/environment';
import { 
  Connection, 
  PublicKey, 
  Transaction, 
  TransactionInstruction,
  clusterApiUrl 
} from '@solana/web3.js';

export async function connectSolana() {
  if (!browser) return;

  const solana = (window as any).solana;

  if (solana?.isPhantom) {
    try {
      const resp = await solana.connect();
      const address = resp.publicKey.toString();
      wallet.connect(address);
      wallet.switchChain('solana');
      return address;
    } catch (err) {
      console.error("Solana connection failed", err);
    }
  } else {
    // Fallback Mock Connection for testing environments
    console.warn("No Solana extension found. Using mock wallet for testing.");
    const mockAddr = 'sol' + Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    wallet.connect(mockAddr);
    wallet.switchChain('solana');
    return mockAddr;
  }
}

export async function disconnectSolana() {
  if (!browser) return;
  const solana = (window as any).solana;
  if (solana) {
    await solana.disconnect();
    wallet.disconnect();
  }
}

/**
 * Sends a real on-chain transaction to the Solana Memo Program
 * to "stamp" the protocol registration.
 */
export async function sendRegistryTransaction(specHash: string, projectName: string) {
  if (!browser) return;
  const solana = (window as any).solana;
  if (!solana?.isConnected) throw new Error("Wallet not connected");

  // Connect to Devnet
  const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');
  const userPublicKey = new PublicKey(solana.publicKey.toString());

  // Memo Program ID
  const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABmAn9BnziPrH9X9x57K6d95SUpG8C3p3z');

  const message = `IronClaw Registry: ${projectName} | Spec: ${specHash}`;
  
  const instruction = new TransactionInstruction({
    keys: [{ pubkey: userPublicKey, isSigner: true, isWritable: true }],
    programId: MEMO_PROGRAM_ID,
    data: Buffer.from(message, 'utf-8'),
  });

  const transaction = new Transaction().add(instruction);
  transaction.feePayer = userPublicKey;
  
  const { blockhash } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;

  try {
    const signed = await solana.signAndSendTransaction(transaction);
    console.log("On-chain Registry Transaction Sent:", signed.signature);
    return signed.signature;
  } catch (err) {
    console.error("Failed to send on-chain transaction", err);
    throw err;
  }
}
