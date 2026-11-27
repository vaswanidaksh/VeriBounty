use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};

declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

#[program]
pub mod veribounty {
    use super::*;

    pub fn create_bounty(
        ctx: Context<CreateBounty>,
        bounty_id: String,
        repo_url: String,
        reward_lamports: u64,
        verifier: Pubkey,
    ) -> Result<()> {
        require!(bounty_id.len() <= 32, BountyError::StringTooLong);
        require!(repo_url.len() <= 128, BountyError::StringTooLong);
        require!(reward_lamports > 0, BountyError::InvalidAmount);

        // Transfer reward SOL from maintainer into the PDA escrow
        let cpi_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            Transfer {
                from: ctx.accounts.maintainer.to_account_info(),
                to: ctx.accounts.bounty_escrow.to_account_info(),
            },
        );
        transfer(cpi_ctx, reward_lamports)?;

        let bounty = &mut ctx.accounts.bounty_escrow;
        bounty.maintainer = ctx.accounts.maintainer.key();
        bounty.verifier = verifier;
        bounty.bounty_id = bounty_id;
        bounty.repo_url = repo_url;
        bounty.reward_lamports = reward_lamports;
        bounty.is_settled = false;
        bounty.bump = ctx.bumps.bounty_escrow;

        Ok(())
    }

    pub fn verify_and_release(
        ctx: Context<VerifyAndRelease>,
        pr_url: String,
    ) -> Result<()> {
        require!(pr_url.len() <= 128, BountyError::StringTooLong);
        let bounty = &mut ctx.accounts.bounty_escrow;
        require!(!bounty.is_settled, BountyError::AlreadySettled);

        let payout = bounty.reward_lamports;
        bounty.is_settled = true;

        // Direct lamport transfer from program-owned PDA to contributor
        **bounty.to_account_info().try_borrow_mut_lamports()? -= payout;
        **ctx.accounts.contributor.try_borrow_mut_lamports()? += payout;

        // Note: `close = maintainer` automatically refunds account rent to maintainer
        Ok(())
    }

    pub fn cancel_bounty(ctx: Context<CancelBounty>) -> Result<()> {
        let bounty = &mut ctx.accounts.bounty_escrow;
        require!(!bounty.is_settled, BountyError::AlreadySettled);

        let refund = bounty.reward_lamports;
        bounty.is_settled = true;

        **bounty.to_account_info().try_borrow_mut_lamports()? -= refund;
        **ctx.accounts.maintainer.try_borrow_mut_lamports()? += refund;

        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(bounty_id: String)]
pub struct CreateBounty<'info> {
    #[account(mut)]
    pub maintainer: Signer<'info>,

    #[account(
        init,
        payer = maintainer,
        space = 8 + BountyEscrow::INIT_SPACE,
        seeds = [b"bounty", maintainer.key().as_ref(), bounty_id.as_bytes()],
        bump
    )]
    pub bounty_escrow: Account<'info, BountyEscrow>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct VerifyAndRelease<'info> {
    #[account(
        mut,
        has_one = verifier @ BountyError::UnauthorizedVerifier,
        has_one = maintainer @ BountyError::UnauthorizedMaintainer,
        close = maintainer
    )]
    pub bounty_escrow: Account<'info, BountyEscrow>,

    pub verifier: Signer<'info>,

    /// CHECK: Contributor wallet receiving the escrowed SOL payout
    #[account(mut)]
    pub contributor: UncheckedAccount<'info>,

    /// CHECK: Maintainer wallet receiving reclaimed PDA rent
    #[account(mut)]
    pub maintainer: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct CancelBounty<'info> {
    #[account(
        mut,
        has_one = maintainer @ BountyError::UnauthorizedMaintainer,
        close = maintainer
    )]
    pub bounty_escrow: Account<'info, BountyEscrow>,

    #[account(mut)]
    pub maintainer: Signer<'info>,
}

#[account]
#[derive(InitSpace)]
pub struct BountyEscrow {
    pub maintainer: Pubkey,       // 32
    pub verifier: Pubkey,         // 32
    #[max_len(32)]
    pub bounty_id: String,        // 4 + 32
    #[max_len(128)]
    pub repo_url: String,         // 4 + 128
    pub reward_lamports: u64,     // 8
    pub is_settled: bool,         // 1
    pub bump: u8,                 // 1
}

#[error_code]
pub enum BountyError {
    #[msg("String exceeds maximum allowed length")]
    StringTooLong,
    #[msg("Reward amount must be greater than zero")]
    InvalidAmount,
    #[msg("Bounty has already been settled or cancelled")]
    AlreadySettled,
    #[msg("Caller is not the authorized oracle verifier")]
    UnauthorizedVerifier,
    #[msg("Caller is not the bounty maintainer")]
    UnauthorizedMaintainer,
}
