import { writable, derived } from 'svelte/store';

export type Chain = 'solana' | 'near';

export interface WalletState {
  connected: boolean;
  address: string | null;
  chain: Chain;
  privyReady: boolean;
  balance: Record<string, number>;
}

const initialState: WalletState = {
  connected: false,
  address: null,
  chain: 'solana',
  privyReady: false,
  balance: { SOL: 0, USDC: 0, NEAR: 0, stLUCK: 0 }
};

function createWalletStore() {
  const { subscribe, set, update } = writable<WalletState>(initialState);

  return {
    subscribe,
    connect: (address: string) => {
      update(s => ({
        ...s,
        connected: true,
        address,
        privyReady: true,
        balance: {
          SOL: 2.5 + Math.random() * 10,
          USDC: 2500 + Math.random() * 5000,
          NEAR: 100 + Math.random() * 500,
          stLUCK: 0
        }
      }));
    },
    disconnect: () => set(initialState),
    switchChain: (chain: Chain) => update(s => ({ ...s, chain })),
    setReady: () => update(s => ({ ...s, privyReady: true }))
  };
}

export const wallet = createWalletStore();
export const isConnected = derived(wallet, $w => $w.connected);
export const shortAddress = derived(wallet, $w =>
  $w.address ? `${$w.address.slice(0, 6)}...${$w.address.slice(-4)}` : null
);
