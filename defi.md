---
spec: defi-md/v1

project:
  name: LuckyStake
  symbol: LUCK
  version: 0.2.0

  category:
    - staking
    - yield
    - liquid-staking

  status: experimental

chains:

  primary: solana

  supported:
    - solana
    - solana_devnet
    - celo
    - base

tokens:

  deposit:
    - symbol: SOL
      decimals: 9

    - symbol: USDC
      decimals: 6

    - symbol: cUSD
      decimals: 18

  rewards:
    - symbol: WLD
      decimals: 18

    - symbol: LUCK
      decimals: 18

    - symbol: JitoSOL
      decimals: 9

    - symbol: mSOL
      decimals: 9

receipt_token:

  symbol: stLUCK
  standard: Token-2022

standards:

  vault: ERC4626        # EVM
  solana_vault: PDA     # Solana (Anchor)

compiler:

  language: rust

  framework:
    - anchor
    - spl-token-2022
    - foundry           # EVM fallback

  generate:
    - vault
    - rewards
    - automation
    - tests

---

# modules

modules:

  vault:
    enabled: true

  rewards:
    enabled: true

  automation:
    enabled: true

  liquid_staking:
    enabled: true

  governance:
    enabled: false

---

# vault

vault:

  asset: SOL

  limits:

    min_deposit: 0.1

    max_wallet: 5000

  withdrawal:

    delay: 0h

    queue: false

  accounting:

    shares: proportional

    precision: 1e9

---

# strategy

strategy:

  type: yield_optimiser

  execution:

    - stake            # liquid stake SOL via Jito / Marinade
    - lend             # lend USDC via Kamino / Marginfi
    - harvest          # collect staking rewards + lending interest
    - swap             # Jupiter: convert rewards to target token
    - split_yield      # split: treasury | depositors
    - distribute_rewards

  providers:

    liquid_staking:
      - jito           # primary: 60% of SOL deposits → JitoSOL (MEV rewards)
      - marinade       # secondary: 40% of SOL deposits → mSOL

    lending:
      - kamino         # primary: USDC lending (Kamino V3)
      - marginfi       # secondary: cross-margin lending
      - solend         # fallback: broad asset support

    dex:
      - jupiter        # swap / DCA / limit orders
      - orca           # concentrated liquidity (Whirlpools)
      - raydium        # AMM + CLOB, liquidity pools
      - meteora        # DLMM dynamic pools

    perpetuals:
      - drift          # leveraged yield / hedging strategies

    mev:
      - jito_block_engine  # capture MEV tips for vault

  allocation:

    # SOL deposit routing
    jito: 60
    marinade: 40

    # USDC deposit routing (when USDC deposited)
    kamino: 60
    marginfi: 40

---

# oracle

oracle:

  providers:
    - pyth

  feeds:

    SOL/USD:
      provider: pyth
      feed_id: "0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d"

    USDC/USD:
      provider: pyth
      feed_id: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"

    JitoSOL/SOL:
      provider: pyth

    mSOL/SOL:
      provider: pyth

    WLD/USD:
      provider: pyth



---

# automation

automation:

  keeper:

    enabled: true

    jobs:

      - rebalance_staking     # rebalance Jito/Marinade allocation
      - compound              # auto-compound staking rewards
      - rebalance_lending     # rebalance Kamino/Marginfi
      - distribute_rewards
      - jupiter_swap          # swap harvested yield via Jupiter

---

# workflows

workflows:

  deposit:

    steps:

      - validate_asset
      - transfer_asset
      - route_to_strategy     # Jito/Marinade for SOL | Kamino for USDC
      - mint_shares

  rewards:

    steps:

      - harvest_staking_yield
      - harvest_lending_yield
      - harvest_mev_rewards
      - jupiter_swap_to_reward_token
      - calculate_rewards
      - distribute_rewards



  withdrawal:

    steps:

      - burn_shares
      - unstake_or_release    # instant unstake (Marinade) or Jito queue
      - transfer_assets

---

# functions

functions:

  deposit:

    visibility: external

    inputs:

      - name: asset
        type: Pubkey

      - name: amount
        type: u64

    outputs:

      - name: shares
        type: u64

  withdraw:

    visibility: external

    inputs:

      - name: shares
        type: u64

    outputs:

      - name: assets
        type: u64

  claim_rewards:

    visibility: external

    inputs:

      - name: wallet
        type: Pubkey



---

# permissions

permissions:

  admin:
    - pause
    - update_strategy
    - update_rewards
    - update_allocation

  automation_keeper:
    - compound
    - rebalance_staking
    - rebalance_lending
    - jupiter_swap

---

# security

security:

  pausable: true

  pda_validation: true

  owner_checks: true

  multisig:

    enabled: true

    confirmations: 2

  emergency_mode:

    disable_deposits: true

    allow_withdrawals: true

---

# analytics

analytics:

  metrics:

    - tvl
    - active_users
    - realized_apy
    - expected_apy
    - jito_mev_captured
    - marinade_sol_staked

---

# intents

intents:

  safe_yield:

    risk: low

    strategy:
      liquid_staking_stable



  high_yield:

    risk: high

    strategy:
      drift_leveraged_yield
