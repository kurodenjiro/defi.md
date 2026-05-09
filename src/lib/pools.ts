// Pool definitions parsed from DeFi.md
// Each pool maps to one of the DeFi.md `intents` + module configs

export type RiskLevel = 'low' | 'medium' | 'high';
export type Chain = 'near' | 'solana';

export type PoolId =
  // EVM
  | 'safe-yield' | 'jackpot-hunter' | 'yield-rewards' | 'wld-rewards'
  // Solana
  | 'sol-liquid-stake' | 'sol-kamino-lend' | 'sol-jupiter-dca'
  | 'sol-orca-lp'      | 'sol-drift-perp';

export interface PoolAllocation {
  // EVM
  aave?: number;
  morpho?: number;
  // Solana liquid staking
  jito?: number;
  marinade?: number;
  // Solana lending
  kamino?: number;
  marginfi?: number;
  solend?: number;
  // Solana DEX
  orca?: number;
  raydium?: number;
  jupiter?: number;
  // Solana perps
  drift?: number;
  [key: string]: number | undefined;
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
  // allocation
  allocation: PoolAllocation;
  providers: string[];

  // APY components included
  apyComponents: ('lending_apy' | 'reward_apy')[];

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
  ticketFormula?: string;

  // Chain
  chain?: Chain;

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
    description: 'Stable lending yield via Aave & Morpho. WLD + LUCK emissions. Principal always safe.',
    longDescription: `The Safe Yield pool is designed for capital-preservation-first depositors. 
Your USDC or cUSD is allocated to Aave (70%) and Morpho (30%) for stable lending yield. 
You earn proportional WLD rewards and LUCK emissions.
Withdrawals are queued with a 24-hour delay to protect the pool's liquidity allocation.`,

    asset: 'USDC',
    acceptedAssets: ['USDC', 'cUSD'],
    receiptToken: 'stMD',
    minDeposit: 10,
    maxWallet: 100_000,
    withdrawalDelay: '24h',
    vaultStandard: 'ERC4626',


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
    badge: 'Lowest Risk',
    chain: 'near'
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
    badge: 'High Yield',
    chain: 'solana'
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
    badge: 'Optimized',
    chain: 'near'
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
    badge: 'WLD Focus',
    chain: 'solana'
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
    hackathonTrack: 'DeFi',
    chain: 'solana'
  },

  // ── Solana Ecosystem Pools ────────────────────────────────────────────────

  {
    id: 'sol-liquid-stake' as PoolId,
    name: 'SOL Liquid Stake',
    symbol: 'stMD-LST',
    intent: 'safe_yield',
    risk: 'low',
    strategy: 'liquid_staking',
    description: 'Earn MEV-boosted SOL staking rewards via Jito (60%) and Marinade (40%). Instant liquidity via mSOL.',
    longDescription: `Deposits are split between Jito (JitoSOL) and Marinade (mSOL) for diversified liquid staking yield.
Jito captures MEV rewards on top of base staking APY (~7-9% combined). Marinade provides instant unstaking via its liquidity pool.
Receipt token stMD-LST (Token-2022) accrues value automatically as staking rewards compound.`,
    asset: 'SOL',
    acceptedAssets: ['SOL'],
    receiptToken: 'stMD-LST',
    minDeposit: 0.1,
    maxWallet: 5000,
    withdrawalDelay: '0h',
    vaultStandard: 'Token-2022',

    allocation: { jito: 60, marinade: 40 },
    providers: ['Jito', 'Marinade', 'Pyth'],
    apyComponents: ['lending_apy', 'reward_apy'],
    rewardTokens: [
      { symbol: 'JitoSOL', type: 'proportional' },
      { symbol: 'LUCK', type: 'emission', perSecond: 0.15 }
    ],
    security: ['PDA Validation', 'Owner Checks', 'Pausable'],
    keeperJobs: ['rebalance_staking', 'compound'],
    workflows: [
      { name: 'Deposit', steps: ['validate_sol', 'stake_jito_60pct', 'stake_marinade_40pct', 'mint_shares'] },
      { name: 'Withdraw', steps: ['burn_shares', 'instant_unstake_marinade', 'queue_unstake_jito', 'transfer_sol'] }
    ],
    defiFocus: ['vault', 'strategy', 'solana', 'liquid_staking'],
    color: '#9945FF',
    icon: '🟣',
    badge: 'MEV Boosted',
    chain: 'solana'
  },

  {
    id: 'sol-kamino-lend' as PoolId,
    name: 'Kamino Lend',
    symbol: 'stMD-KL',
    intent: 'safe_yield',
    risk: 'low',
    strategy: 'lending',
    description: 'USDC/SOL lending yield via Kamino V3 (60%) and Marginfi (40%). Pyth oracle pricing.',
    longDescription: `Deposits are routed to Kamino Finance V3 (60%) and Marginfi (40%) for lending yield.
Kamino automatically manages concentrated liquidity positions to maximise capital efficiency.
Marginfi provides cross-margin lending with deep liquidity. Pyth oracles power all price feeds.`,
    asset: 'USDC',
    acceptedAssets: ['USDC', 'SOL'],
    receiptToken: 'stMD-KL',
    minDeposit: 1,
    maxWallet: 100_000,
    withdrawalDelay: '0h',
    vaultStandard: 'Token-2022',

    allocation: { kamino: 60, marginfi: 40 },
    providers: ['Kamino', 'Marginfi', 'Pyth'],
    apyComponents: ['lending_apy', 'reward_apy'],
    rewardTokens: [
      { symbol: 'KMNO', type: 'proportional' },
      { symbol: 'LUCK', type: 'emission', perSecond: 0.1 }
    ],
    security: ['PDA Validation', 'Pyth Oracle', 'Pausable'],
    keeperJobs: ['rebalance_lending', 'compound', 'distribute_rewards'],
    workflows: [
      { name: 'Deposit', steps: ['validate_asset', 'lend_kamino_60pct', 'lend_marginfi_40pct', 'mint_shares'] },
      { name: 'Rewards', steps: ['harvest_kamino_yield', 'harvest_marginfi_yield', 'distribute_rewards'] },
      { name: 'Withdraw', steps: ['burn_shares', 'withdraw_kamino', 'withdraw_marginfi', 'transfer_assets'] }
    ],
    defiFocus: ['vault', 'strategy', 'solana', 'lending'],
    color: '#14F195',
    icon: '🏦',
    badge: 'Kamino V3',
    chain: 'solana'
  },

  {
    id: 'sol-jupiter-dca' as PoolId,
    name: 'Jupiter DCA',
    symbol: 'stMD-JUP',
    intent: 'balanced_yield',
    risk: 'medium',
    strategy: 'dca_accumulation',
    description: 'Dollar-cost average into SOL/JUP using Jupiter DCA. Yield from lending is auto-swapped via Jupiter routing.',
    longDescription: `Harvested yield is automatically dollar-cost averaged into SOL and JUP tokens via Jupiter's on-chain DCA program.
Jupiter routes swaps across Raydium, Orca, and Meteora for best execution price.
Ideal for long-term token accumulation with reduced timing risk.`,
    asset: 'USDC',
    acceptedAssets: ['USDC'],
    receiptToken: 'stMD-JUP',
    minDeposit: 5,
    maxWallet: 50_000,
    withdrawalDelay: '0h',
    vaultStandard: 'Token-2022',

    allocation: { kamino: 50, jupiter: 50 },
    providers: ['Jupiter', 'Kamino', 'Pyth', 'Raydium', 'Orca'],
    apyComponents: ['lending_apy', 'reward_apy'],
    rewardTokens: [
      { symbol: 'JUP', type: 'proportional' },
      { symbol: 'LUCK', type: 'emission', perSecond: 0.1 }
    ],
    security: ['PDA Validation', 'Jupiter Slippage Guard', 'Pausable'],
    keeperJobs: ['harvest_yield', 'jupiter_dca_swap', 'distribute_rewards'],
    workflows: [
      { name: 'Deposit', steps: ['validate_usdc', 'lend_kamino', 'mint_shares'] },
      { name: 'DCA', steps: ['harvest_yield', 'jupiter_swap_to_sol_jup', 'distribute_tokens'] },
      { name: 'Withdraw', steps: ['burn_shares', 'withdraw_kamino', 'transfer_usdc'] }
    ],
    defiFocus: ['vault', 'strategy', 'solana', 'dex'],
    color: '#C7F284',
    icon: '🪐',
    badge: 'Jupiter DCA',
    chain: 'solana'
  },

  {
    id: 'sol-orca-lp' as PoolId,
    name: 'Orca Whirlpool LP',
    symbol: 'stMD-OLP',
    intent: 'high_yield',
    risk: 'medium',
    strategy: 'concentrated_liquidity',
    description: 'Provide concentrated liquidity to Orca Whirlpools (SOL/USDC). Auto-rebalanced by keeper.',
    longDescription: `Deposits enter the SOL/USDC Orca Whirlpool as concentrated liquidity positions.
The keeper automatically rebalances the price range to keep positions in-range and maximise fee collection.
Trading fees + ORCA emissions combine for competitive yield. Pyth oracles trigger rebalancing.`,
    asset: 'USDC',
    acceptedAssets: ['USDC', 'SOL'],
    receiptToken: 'stMD-OLP',
    minDeposit: 10,
    maxWallet: 200_000,
    withdrawalDelay: '0h',
    vaultStandard: 'Token-2022',

    allocation: { orca: 100 },
    providers: ['Orca', 'Pyth', 'Jupiter'],
    apyComponents: ['lending_apy', 'reward_apy'],
    rewardTokens: [
      { symbol: 'ORCA', type: 'proportional' },
      { symbol: 'LUCK', type: 'emission', perSecond: 0.12 }
    ],
    security: ['PDA Validation', 'Pyth Oracle', 'Slippage Guard'],
    keeperJobs: ['rebalance_lp_range', 'compound_fees', 'distribute_rewards'],
    workflows: [
      { name: 'Deposit', steps: ['validate_asset', 'open_whirlpool_position', 'mint_shares'] },
      { name: 'Rebalance', steps: ['pyth_price_check', 'close_position', 'open_new_range'] },
      { name: 'Withdraw', steps: ['burn_shares', 'close_position', 'transfer_assets'] }
    ],
    defiFocus: ['vault', 'strategy', 'solana', 'dex'],
    color: '#FF6B6B',
    icon: '🌀',
    badge: 'Whirlpool LP',
    chain: 'solana'
  },

  {
    id: 'sol-drift-perp' as PoolId,
    name: 'Drift Leveraged Yield',
    symbol: 'stMD-DFT',
    intent: 'high_yield',
    risk: 'high',
    strategy: 'leveraged_yield',
    description: 'Leveraged SOL yield via Drift Protocol perpetuals. High APY, delta-neutral hedging strategy.',
    longDescription: `Advanced strategy: deposits SOL as collateral on Drift Protocol, opens delta-neutral perpetual positions to earn funding rates.
Funding rates on Drift can exceed 20% APY in volatile markets. Pyth feeds trigger auto-deleveraging at configurable thresholds.
For experienced DeFi users only — liquidation risk exists at extreme leverage levels.`,
    asset: 'SOL',
    acceptedAssets: ['SOL', 'USDC'],
    receiptToken: 'stMD-DFT',
    minDeposit: 1,
    maxWallet: 10_000,
    withdrawalDelay: '0h',
    vaultStandard: 'Token-2022',

    allocation: { drift: 80, kamino: 20 },
    providers: ['Drift', 'Kamino', 'Pyth'],
    apyComponents: ['lending_apy', 'reward_apy'],
    rewardTokens: [
      { symbol: 'DRIFT', type: 'proportional' },
      { symbol: 'LUCK', type: 'emission', perSecond: 0.2 }
    ],
    security: ['PDA Validation', 'Auto-Deleverage', 'Pyth Oracle', 'Pausable'],
    keeperJobs: ['monitor_leverage', 'auto_deleverage', 'compound', 'distribute_rewards'],
    workflows: [
      { name: 'Deposit', steps: ['validate_sol', 'deposit_drift_collateral', 'open_perp_position', 'mint_shares'] },
      { name: 'Harvest', steps: ['collect_funding_rates', 'collect_drift_rewards', 'distribute_rewards'] },
      { name: 'Withdraw', steps: ['burn_shares', 'close_position', 'withdraw_collateral', 'transfer_sol'] }
    ],
    defiFocus: ['vault', 'strategy', 'solana', 'perpetuals'],
    color: '#FF4500',
    icon: '⚡',
    badge: 'High Risk',
    chain: 'solana'
  }
];

// APY weight per pool: what portion of each APY component applies
export const POOL_APY_WEIGHT: Record<string, Record<string, number>> = {
  'safe-yield':     { lending_apy: 1.0, reward_apy: 0.8 },
  'jackpot-hunter': { lending_apy: 1.0, reward_apy: 1.2 },
  'yield-rewards':  { lending_apy: 1.0, reward_apy: 1.0 },
  'wld-rewards':    { lending_apy: 0.9, reward_apy: 1.2 },
  'sol-yield':          { lending_apy: 1.0, reward_apy: 1.0 },
  // Solana ecosystem pools
  'sol-liquid-stake':   { lending_apy: 1.0, reward_apy: 1.1 },
  'sol-kamino-lend':    { lending_apy: 1.0, reward_apy: 0.9 },
  'sol-jupiter-dca':    { lending_apy: 0.8, reward_apy: 1.2 },
  'sol-orca-lp':        { lending_apy: 1.1, reward_apy: 1.0 },
  'sol-drift-perp':     { lending_apy: 0.5, reward_apy: 1.5 }
};

export function calcPoolApy(
  poolId: string,
  lendingApy: number,
  rewardApy: number
): number {
  const w = POOL_APY_WEIGHT[poolId] || { lending_apy: 1, reward_apy: 1 };
  return +(
    lendingApy * w.lending_apy +
    rewardApy  * w.reward_apy
  ).toFixed(2);
}
