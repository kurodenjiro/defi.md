use anchor_lang::prelude::*;
use anchor_spl::{
    token::{self, Token, TokenAccount, Mint},
    associated_token::AssociatedToken,
};

declare_id!("LSTk1234567890123456789012345678901234567890"); // Placeholder ID

#[program]
pub mod lucky_stake {
    use super::*;

    /// Initialize the protocol with admin settings
    pub fn initialize(ctx: Context<Initialize>, admin: Pubkey) -> Result<()> {
        let protocol = &mut ctx.accounts.protocol;
        protocol.admin = admin;
        protocol.usdc_mint = ctx.accounts.usdc_mint.key();
        protocol.lst_mint = ctx.accounts.lst_mint.key();
        protocol.min_stake = 10; // 10 USDC minimum
        protocol.max_stake = 500_000; // 500,000 USDC maximum
        protocol.withdrawal_lock = 12 * 3600; // 12 hours in seconds
        protocol.fee_rate = 100; // 0.1% (1/1000)
        protocol.cap = 10_000_000; // 10M USDC cap
        protocol.vault = *ctx.accounts.vault.to_account_info().key;
        protocol.strategy = *ctx.accounts.strategy.to_account_info().key;
        
        emit!(ProtocolInitialized {
            protocol: protocol.key(),
            admin,
            usdc_mint: protocol.usdc_mint,
            lst_mint: protocol.lst_mint,
        });
        
        Ok(())
    }

    /// Stake USDC in the vault
    pub fn stake(ctx: Context<Stake>, amount: u64) -> Result<()> {
        require!(amount >= ctx.accounts.protocol.min_stake, CustomErrorCode::BelowMinimum);
        require!(amount <= ctx.accounts.protocol.max_stake, CustomErrorCode::AboveMaximum);
        
        let protocol = &mut ctx.accounts.protocol;
        let vault = &mut ctx.accounts.vault;
        
        // Transfer USDC from user to vault
        token::transfer(
            ctx.accounts.transfer_usdc_ctxsigner,
            amount,
        )?;
        
        // Mint stLST to user
        token::mint_to(
            ctx.accounts.mint_lst_ctx.clone(),
            ctx.accounts.user_lst_account.to_account_info(),
            amount,
            ctx.accounts.vault_to_account_info(),
            &[&[b"stLST", vault.as_ref()], &[0]],
        )?;
        
        // Update vault total
        vault.total_staked = vault.total_staked.checked_add(amount).unwrap();
        vault.last_update = Clock::get()?.unix_timestamp;
        
        emit!(UserStaked {
            user: ctx.accounts.user.key(),
            vault: vault.key(),
            amount,
            stLST_minted: amount,
        });
        
        Ok(())
    }

    /// Withdraw staked USDC (after lock period)
    pub fn withdraw(ctx: Context<Withdraw>, amount: u64) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        let user = &ctx.accounts.user;
        
        // Check lock period
        require!(
            vault.last_withdrawal[user.key()] + ctx.accounts.protocol.withdrawal_lock <= Clock::get()?.unix_timestamp,
            CustomErrorCode::WithdrawalLocked,
        );
        
        // Burn stLST
        token::burn(
            ctx.accounts.burn_ctx.clone(),
            ctx.accounts.user_lst_account.to_account_info(),
            amount,
        )?;
        
        // Transfer USDC from vault to user
        token::transfer(
            ctx.accounts.transfer_usdc_ctx.clone(),
            amount,
        )?;
        
        vault.total_staked = vault.total_staked.checked_sub(amount).unwrap();
        vault.last_withdrawal.insert(user.key(), Clock::get()?.unix_timestamp);
        
        emit!(UserWithdrew {
            user: user.key(),
            vault: vault.key(),
            amount,
        });
        
        Ok(())
    }

    /// Rebalance strategy allocation (admin only)
    pub fn rebalance(
        ctx: Context<Rebalance>,
        allocation: Vec<(Pubkey, u8)>, // (protocol_id, percentage)
    ) -> Result<()> {
        require!(ctx.accounts.admin.admin == ctx.accounts.admin_authority.key(), CustomErrorCode::Unauthorized);
        
        let strategy = &mut ctx.accounts.strategy;
        strategy.allocation = allocation;
        strategy.last_rebalance = Clock::get()?.unix_timestamp;
        
        emit!(StrategyRebalanced {
            strategy: strategy.key(),
            admin: ctx.accounts.admin_authority.key(),
            new_allocation: allocation,
        });
        
        Ok(())
    }

    /// Harvest rewards from yield strategies
    pub fn harvest(ctx: Context<Harvest>) -> Result<()> {
        require!(ctx.accounts.admin.admin == ctx.accounts.admin_authority.key(), CustomErrorCode::Unauthorized);
        
        let vault = &mut ctx.accounts.vault;
        let rewards = vault.rewards_accumulated + ctx.accounts.yield_amount;
        vault.rewards_accumulated = rewards;
        vault.last_harvest = Clock::get()?.unix_timestamp;
        
        emit!(RewardsHarvested {
            vault: vault.key(),
            amount: ctx.accounts.yield_amount,
            timestamp: Clock::get()?.unix_timestamp,
        });
        
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(init, payer = user, space = 8 + Protocol::LEN)]
    pub protocol: Account<'info, Protocol>,
    #[account(init, payer = user, space = 8 + Vault::LEN)]
    pub vault: Account<'info, Vault>,
    #[account(init, payer = user, space = 8 + Strategy::LEN)]
    pub strategy: Account<'info, Strategy>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub usdc_mint: Account<'info, Mint>,
    pub lst_mint: Account<'info, Mint>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
}

#[derive(Accounts)]
pub struct Stake<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut)]
    pub protocol: Account<'info, Protocol>,
    #[account(mut)]
    pub vault: Account<'info, Vault>,
    #[account(
        mut,
        token::mint = protocol.usdc_mint,
        token::authority = user,
    )]
    pub user_usdc_account: Account<'info, TokenAccount>,
    #[account(
        init_if_needed,
        payer = user,
        associated_token::mint = protocol.usdc_mint,
        associated_token::authority = vault,
        associated_token::token_program = token_program,
    )]
    pub vault_usdc_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        mint::authority = vault,
        mint::decimals = 6, // USDC decimals
    )]
    pub lst_mint: Account<'info, Mint>,
    #[account(
        init_if_needed,
        payer = user,
        associated_token::mint = lst_mint,
        associated_token::authority = user,
        associated_token::token_program = token_program,
    )]
    pub user_lst_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        mint::authority = vault,
    )]
    pub vault: Account<'info, Vault>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(mut)]
    pub user:Signer<'info>,
    #[account(mut)]
    pub vault: Account<'info, Vault>,
    #[account(
        mut,
        associated_token::mint = protocol.usdc_mint,
        associated_token::authority = vault,
    )]
    pub vault_usdc_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = protocol.usdc_mint,
        token::authority = user,
    )]
    pub user_usdc_account: Account<'info, TokenAccount>,
    #[account(
        mint::decimals = 6,
        mint::authority = vault,
    )]
    pub lst_mint: Account<'info, Mint>,
    #[account(
        mut,
        token::mint = lst_mint,
        token::authority = user,
    )]
    pub user_lst_account: Account<'info, TokenAccount>,
    pub protocol: Account<'info, Protocol>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct Rebalance<'info> {
    #[account(mut)]
    pub strategy: Account<'info, Strategy>,
    pub admin_authority: Signer<'info>,
    pub admin: Account<'info, AdminConfig>,
}

#[derive(Accounts)]
pub struct Harvest<'info> {
    #[account(mut)]
    pub vault: Account<'info, Vault>,
    pub admin_authority: Signer<'info>,
    #[account(has_one = admin)]
    pub admin: Account<'info, AdminConfig>,
    pub yield_amount: u64,
}

#[account]
pub struct Protocol {
    pub admin: Pubkey,
    pub usdc_mint: Pubkey,
    pub lst_mint: Pubkey,
    pub min_stake: u64,
    pub max_stake: u64,
    pub withdrawal_lock: i64,
    pub fee_rate: u16,
    pub cap: u64,
    pub vault: Pubkey,
    pub strategy: Pubkey,
}

impl Protocol {
    pub const LEN: usize = 8 + 32 + 32 + 32 + 8 + 8 + 8 + 16 + 8 + 32 + 32;
}

#[account]
pub struct Vault {
    pub total_staked: u64,
    pub rewards_accumulated: u64,
    pub last_update: i64,
    pub last_harvest: i64,
    pub last_withdrawal: Box<Collection < Pubkey, i64>>,
}

impl Vault {
    pub const LEN: usize = 8 + 8 + 8 + 8 + 8 + 1000; // Approximate for collection
}

#[account]
pub struct Strategy {
    pub allocation: Vec<(Pubkey, u8)>,
    pub last_rebalance: i64,
    pub target_apy: u16,
    pub rebalance_threshold: u8,
}

impl Strategy {
    pub const LEN: usize = 8 + 1000 + 8 + 2 + 1;
}

#[account]
pub struct AdminConfig {
    pub admin: Pubkey,
}

impl AdminConfig {
    pub const LEN: usize = 8 + 32;
}

#[error_code]
pub enum CustomErrorCode {
    #[msg("Amount below minimum stake")]
    BelowMinimum,
    #[msg("Amount above maximum stake")]
    AboveMaximum,
    #[msg("Withdrawal is locked")]
    WithdrawalLocked,
    #[msg("Unauthorized")]
    Unauthorized,
}

// Events
#[event]
pub struct ProtocolInitialized {
    pub protocol: Pubkey,
    pub admin: Pubkey,
    pub usdc_mint: Pubkey,
    pub lst_mint: Pubkey,
}

#[event]
pub struct UserStaked {
    pub user: Pubkey,
    pub vault: Pubkey,
    pub amount: u64,
    pub stLST_minted: u64,
}

#[event]
pub struct UserWithdrew {
    pub user: Pubkey,
    pub vault: Pubkey,
    pub amount: u64,
}

#[event]
pub struct StrategyRebalanced {
    pub strategy: Pubkey,
    pub admin: Pubkey,
    pub new_allocation: Vec<(Pubkey, u8)>,
}

#[event]
pub struct RewardsHarvested {
    pub vault: Pubkey,
    pub amount: u64,
    pub timestamp: i64,
}
