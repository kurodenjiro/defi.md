---
spec: defi-md/v1

project:
  name: LuckyStake
  symbol: LUCK
  version: 0.1.0

  category:
    - staking
    - lottery
    - yield

  status: experimental

chains:

  primary: celo

  supported:
    - celo
    - near
    - base

tokens:

  deposit:
    - symbol: USDC
      decimals: 6

    - symbol: cUSD
      decimals: 18

  rewards:
    - symbol: WLD
      decimals: 18

    - symbol: LUCK
      decimals: 18

receipt_token:

  symbol: stLUCK

standards:

  vault: ERC4626

compiler:

  language: solidity

  framework:
    - foundry
    - openzeppelin

  generate:
    - vault
    - lottery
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

  lottery:
    enabled: true

  automation:
    enabled: true

  governance:
    enabled: false

---

# vault

vault:

  asset: USDC

  limits:

    min_deposit: 10

    max_wallet: 100000

  withdrawal:

    delay: 24h

    queue: true

  accounting:

    shares: proportional

    precision: 1e18

---

# strategy

strategy:

  type: yield_lottery

  execution:

    - lend
    - harvest
    - split_yield
    - distribute_rewards

  providers:

    lending:
      - aave
      - morpho

  allocation:

    aave: 70
    morpho: 30

---

# rewards

rewards:

  tokens:

    - token: WLD

      distribution:
        type: proportional

      source:
        - yield

    - token: LUCK

      distribution:
        type: emission

      emission:

        per_second: 0.25

---

# lottery

lottery:

  enabled: true

  frequency: weekly

  model:

    type: no_loss

    ticket_formula:

      1_USD: 1_ticket

  jackpot:

    sources:
      - yield
      - protocol_fees

    distribution:

      jackpot: 70
      treasury: 20
      reserve: 10

---

# randomness

randomness:

  provider:

    type: chainlink_vrf

  fallback:

    type: drand

---

# oracle

oracle:

  providers:

    - chainlink
    - pyth

  feeds:

    USDC/USD:
      provider: chainlink

    WLD/USD:
      provider: pyth

---

# apy

apy:

  dynamic: true

  update_interval: 1h

  components:

    lending_apy:

      source: lending_rewards

    reward_apy:

      source: token_emissions

    lottery_apy:

      source: expected_value

  formulas:

    total_apy:

      expression: |
        lending_apy
        + reward_apy
        + lottery_apy

    expected_lottery_apy:

      expression: |
        (
          jackpot_size
          * user_probability
          * draws_per_year
        )
        / total_user_deposit

---

# automation

automation:

  keeper:

    enabled: true

    jobs:

      - compound
      - rebalance
      - distribute_rewards
      - execute_lottery

---

# workflows

workflows:

  deposit:

    steps:

      - validate_asset
      - transfer_asset
      - mint_shares
      - allocate_capital
      - generate_tickets

  rewards:

    steps:

      - harvest_yield
      - calculate_rewards
      - distribute_rewards

  lottery:

    steps:

      - request_randomness
      - draw_winner
      - distribute_jackpot

  withdrawal:

    steps:

      - burn_shares
      - release_liquidity
      - transfer_assets

---

# functions

functions:

  deposit:

    visibility: external

    inputs:

      - name: asset
        type: address

      - name: amount
        type: uint256

    outputs:

      - name: shares
        type: uint256

  withdraw:

    visibility: external

    inputs:

      - name: shares
        type: uint256

    outputs:

      - name: assets
        type: uint256

  claim_rewards:

    visibility: external

    inputs:

      - name: wallet
        type: address

  draw_winner:

    visibility: public

    access:
      - automation_keeper

---

# permissions

permissions:

  admin:
    - pause
    - update_strategy
    - update_rewards

  automation_keeper:
    - compound
    - execute_lottery

---

# security

security:

  pausable: true

  reentrancy_guard: true

  multisig:

    enabled: true

    confirmations: 2

  emergency_mode:

    disable_deposits: true

    disable_lottery: true

    allow_withdrawals: true

---

# analytics

analytics:

  metrics:

    - tvl
    - active_users
    - realized_apy
    - expected_apy
    - jackpot_size

---

# intents

intents:

  safe_yield:

    risk: low

    strategy:
      stable_lending

  jackpot_hunter:

    risk: medium

    strategy:
      maximize_ticket_weight
