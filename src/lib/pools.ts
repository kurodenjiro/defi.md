// Pool definitions parsed from DeFi.md
// Each pool maps to one of the DeFi.md `intents` + module configs

export type RiskLevel = 'low' | 'medium' | 'high';
export type PoolId = 'safe-yield' | 'jackpot-hunter' | 'yield-rewards' | 'wld-rewards';

export interface PoolAllocation {
  aave: number;
  morpho: number;
}

export interface PoolRewardToken {
  symbol: string;
  type: 'emission' | 'proportional';
  perSecond?: number;
}

export interface PoolWorkflow {
  name: string;
  steps: string[];
}

export interface Pool {
  id: PoolId;
  name: string;
  symbol: string;
  intent: string;
  risk: RiskLevel;
  strategy: string;
  description: string;
  longDescription: string;

  // vault config
  asset: string;
  acceptedAssets: string[];
  receiptToken: string;
  minDeposit: number;
  maxWallet: number;
  withdrawalDelay: string;
  vaultStandard: string;

  // strategy
  lotteryEnabled: boolean;
  lotteryFrequency?: string;
  lotteryModel?: string;
  ticketFormula?: string;

  // allocation
  allocation: PoolAllocation;
  providers: string[];

  // APY components included
  apyComponents: ('lending_apy' | 'reward_apy' | 'lottery_apy')[];

  // rewards
  rewardTokens: PoolRewardToken[];

  // security
  security: string[];

  // automation
  keeperJobs: string[];

  // workflows
  workflows: PoolWorkflow[];

  // defi.md sections to show in details modal
  defiFocus: string[];

  // display
  color: string;
  icon: string;
  badge?: string;

  // Hackathon Integration
  isHackathon?: boolean;
  hackathonTrack?: 'DeFi' | 'DePIN' | 'AI' | 'Consumer';
}

export const POOLS: Pool[] = [
  {
    id: 'safe-yield' as PoolId,
    name: 'Safe Yield',
    symbol: 'stMD-SY',
    intent: 'safe_yield',
    risk: 'low',
    strategy: 'stable_lending',
    description: 'Stable lending yield via Aave & Morpho. WLD + LUCK emissions. No lottery exposure. Principal always safe.',
    longDescription: `The Safe Yield pool is designed for capital-preservation-first depositors. 
Your USDC or cUSD is allocated to Aave (70%) and Morpho (30%) for stable lending yield. 
You earn proportional WLD rewards and LUCK emissions without participating in the weekly lottery draw. 
Withdrawals are queued with a 24-hour delay to protect the pool's liquidity allocation.`,

    asset: 'USDC',
    acceptedAssets: ['USDC', 'cUSD'],
    receiptToken: 'stMD',
    minDeposit: 10,
    maxWallet: 100_000,
    withdrawalDelay: '24h',
    vaultStandard: 'ERC4626',

    lotteryEnabled: false,
    allocation: { aave: 70, morpho: 30 },
    providers: ['Aave', 'Morpho'],

    apyComponents: ['lending_apy', 'reward_apy'],
    rewardTokens: [
      { symbol: 'WLD', type: 'proportional' },
      { symbol: 'LUCK', type: 'emission', perSecond: 0.25 }
    ],

    security: ['Pausable', 'ReentrancyGuard', '2-of-N Multisig', 'Emergency withdrawal'],
    keeperJobs: ['compound', 'rebalance', 'distribute_rewards'],

    workflows: [
      { name: 'Deposit', steps: ['validate_asset', 'transfer_asset', 'mint_shares', 'allocate_capital'] },
      { name: 'Withdraw', steps: ['burn_shares', 'release_liquidity', 'transfer_assets'] },
      { name: 'Rewards', steps: ['harvest_yield', 'calculate_rewards', 'distribute_rewards'] }
    ],

    defiFocus: ['vault', 'strategy', 'rewards', 'security', 'automation'],
    color: '#35D07F',
    icon: '🏦',
    badge: 'Lowest Risk'
  },

  {
    id: 'jackpot-hunter' as PoolId,
    name: 'High-Yield Spec',
    symbol: 'stMD-HY',
    intent: 'high_yield',
    risk: 'medium',
    strategy: 'maximize_yield_compounding',
    description: 'Aggressive yield compounding via Morpho and Aave rewards. Optimized for maximum token accumulation.',
    longDescription: `The High-Yield Spec pool maximizes yield through aggressive compounding of protocol rewards. 
Your principal is deployed to high-utilization lending markets, and all rewards (WLD, LUCK) are auto-compounded back into the vault.`,

    asset: 'USDC',
    acceptedAssets: ['USDC', 'cUSD'],
    receiptToken: 'stMD',
    minDeposit: 10,
    maxWallet: 100_000,
    withdrawalDelay: '24h',
    vaultStandard: 'ERC4626',

    lotteryEnabled: false,
    lotteryFrequency: 'Weekly',
    lotteryModel: 'No-Loss',
    ticketFormula: '$1 deposited = 1 ticket',

    allocation: { aave: 70, morpho: 30 },
    providers: ['Aave', 'Morpho', 'Chainlink VRF', 'drand'],

    apyComponents: ['lending_apy', 'reward_apy'],
    rewardTokens: [
      { symbol: 'WLD', type: 'proportional' },
      { symbol: 'LUCK', type: 'emission', perSecond: 0.25 }
    ],

    security: ['Pausable', 'ReentrancyGuard', '2-of-N Multisig', 'Emergency withdrawal'],
    keeperJobs: ['compound', 'rebalance', 'distribute_rewards'],

    workflows: [
      { name: 'Deposit', steps: ['validate_asset', 'transfer_asset', 'mint_shares', 'allocate_capital'] },
      { name: 'Withdraw', steps: ['burn_shares', 'release_liquidity', 'transfer_assets'] },
      { name: 'Rewards', steps: ['harvest_yield', 'calculate_rewards', 'distribute_rewards'] }
    ],

    defiFocus: ['vault', 'strategy', 'rewards', 'apy', 'security'],
    color: '#fbbf24',
    icon: '📈',
    badge: 'High Yield'
  },

  {
    id: 'yield-rewards' as PoolId,
    name: 'Balanced Spec',
    symbol: 'stMD-BS',
    intent: 'balanced_yield',
    risk: 'low',
    strategy: 'balanced_strategy',
    description: 'A balanced protocol strategy optimized for stable lending yield and reward emissions. Best for long-term growth.',
    longDescription: `The Balanced Spec pool deploys the core DeFi.md protocol strategy with a focus on risk-adjusted returns.
Capital is distributed across Aave and Morpho, while LUCK and WLD rewards provide a steady APY boost.`,

    asset: 'USDC',
    acceptedAssets: ['USDC', 'cUSD'],
    receiptToken: 'stMD',
    minDeposit: 10,
    maxWallet: 100_000,
    withdrawalDelay: '24h',
    vaultStandard: 'ERC4626',

    lotteryEnabled: false,
    lotteryFrequency: 'Weekly',
    lotteryModel: 'No-Loss',
    ticketFormula: '$1 deposited = 1 ticket',

    allocation: { aave: 70, morpho: 30 },
    providers: ['Aave', 'Morpho', 'Chainlink VRF'],

    apyComponents: ['lending_apy', 'reward_apy'],
    rewardTokens: [
      { symbol: 'WLD', type: 'proportional' },
      { symbol: 'LUCK', type: 'emission', perSecond: 0.25 }
    ],

    security: ['Pausable', 'ReentrancyGuard', '2-of-N Multisig'],
    keeperJobs: ['compound', 'rebalance', 'distribute_rewards'],

    workflows: [
      { name: 'Deposit', steps: ['validate_asset', 'transfer_asset', 'mint_shares', 'allocate_capital'] },
      { name: 'Rewards', steps: ['harvest_yield', 'calculate_rewards', 'distribute_rewards'] },
      { name: 'Withdraw', steps: ['burn_shares', 'release_liquidity', 'transfer_assets'] }
    ],

    defiFocus: ['vault', 'strategy', 'rewards', 'apy', 'automation', 'security'],
    color: '#a78bfa',
    icon: '⚖️',
    badge: 'Optimized'
  },

  {
    id: 'wld-rewards' as PoolId,
    name: 'WLD Boost',
    symbol: 'stMD-WB',
    intent: 'safe_yield',
    risk: 'low',
    strategy: 'stable_lending',
    description: 'Optimized for WLD reward accumulation. Lending yield with proportional WLD distribution sourced directly from yield harvest.',
    longDescription: `The WLD Boost pool is designed for stakers who want to accumulate WLD tokens.
WLD rewards are distributed proportionally to all stakers based on their share of the vault.
The yield harvest pipeline (lend → harvest → split_yield → distribute_rewards) runs via the automation keeper.
Capital allocation: Aave 70%, Morpho 30%. Pyth oracle for WLD/USD pricing.`,

    asset: 'USDC',
    acceptedAssets: ['USDC', 'cUSD'],
    receiptToken: 'stMD',
    minDeposit: 10,
    maxWallet: 100_000,
    withdrawalDelay: '24h',
    vaultStandard: 'ERC4626',

    lotteryEnabled: false,
    allocation: { aave: 70, morpho: 30 },
    providers: ['Aave', 'Morpho', 'Pyth'],

    apyComponents: ['lending_apy', 'reward_apy'],
    rewardTokens: [
      { symbol: 'WLD', type: 'proportional' }
    ],

    security: ['Pausable', 'ReentrancyGuard', '2-of-N Multisig'],
    keeperJobs: ['compound', 'distribute_rewards'],

    workflows: [
      { name: 'Deposit', steps: ['validate_asset', 'transfer_asset', 'mint_shares', 'allocate_capital'] },
      { name: 'Rewards', steps: ['harvest_yield', 'calculate_rewards', 'distribute_rewards'] },
      { name: 'Withdraw', steps: ['burn_shares', 'release_liquidity', 'transfer_assets'] }
    ],

    defiFocus: ['vault', 'rewards', 'oracle', 'strategy', 'security'],
    color: '#00C1DE',
    icon: '🌐',
    badge: 'WLD Focus'
  },

  {
    id: 'sol-yield' as any,
    name: 'SOL-Yield (Colosseum)',
    symbol: 'SOL',
    intent: 'liquid_staking',
    risk: 'medium',
    strategy: 'liquid_staking',
    description: 'High-performance liquid staking strategy built for the Colosseum Solana Hackathon.',
    longDescription: 'This vault optimizes SOL staking rewards by dynamically allocating between Jito and Marinade, while providing liquid stSOL to the depositor.',
    asset: 'SOL',
    acceptedAssets: ['SOL'],
    receiptToken: 'stMD-SOL',
    minDeposit: 0.1,
    maxWallet: 5000,
    withdrawalDelay: '0h',
    vaultStandard: 'Token-2022',
    lotteryEnabled: false,
    allocation: { jito: 60, marinade: 40 },
    providers: ['Jito', 'Marinade'],
    apyComponents: ['lending_apy', 'reward_apy'],
    rewardTokens: [
      { symbol: 'SOL', type: 'proportional' },
      { symbol: 'LUCK', type: 'emission', perSecond: 0.1 }
    ],
    security: ['PDA Validation', 'Owner Only'],
    keeperJobs: ['rebalance', 'harvest'],
    workflows: [],
    defiFocus: ['vault', 'strategy', 'solana'],
    color: '#9945FF',
    icon: '🟣',
    badge: 'COLOSSEUM',
    isHackathon: true,
    hackathonTrack: 'DeFi'
  }
];

// APY weight per pool: what portion of each APY component applies
export const POOL_APY_WEIGHT: Record<string, Record<string, number>> = {
  'safe-yield':     { lending_apy: 1.0, reward_apy: 0.8, lottery_apy: 0 },
  'jackpot-hunter': { lending_apy: 1.0, reward_apy: 1.2, lottery_apy: 0 },
  'yield-rewards':  { lending_apy: 1.0, reward_apy: 1.0, lottery_apy: 0 },
  'wld-rewards':    { lending_apy: 0.9, reward_apy: 1.2, lottery_apy: 0 },
  'sol-yield':      { lending_apy: 1.0, reward_apy: 1.0, lottery_apy: 0 }
};

export function calcPoolApy(
  poolId: string,
  lendingApy: number,
  rewardApy: number,
  lotteryApy: number
): number {
  const w = POOL_APY_WEIGHT[poolId] || { lending_apy: 1, reward_apy: 1, lottery_apy: 0 };
  return +(
    lendingApy * w.lending_apy +
    rewardApy  * w.reward_apy  +
    lotteryApy * w.lottery_apy
  ).toFixed(2);
}
