use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token::{Mint, Token, TokenAccount};

use crate::errors::MandateError;
use crate::state::{AgentLimits, AgentPolicy, Company, Department, VendorRule, MAX_DEPT_NAME_LEN};

// ---------------------------------------------------------------------------
// init_company
// ---------------------------------------------------------------------------

#[derive(Accounts)]
pub struct InitCompany<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(
        init,
        payer = admin,
        space = 8 + Company::INIT_SPACE,
        seeds = [b"company", admin.key().as_ref()],
        bump
    )]
    pub company: Account<'info, Company>,

    pub usdc_mint: Account<'info, Mint>,

    /// Vault = ATA de USDC del PDA de la empresa. Al ser una ATA, cualquiera
    /// (incluido Pollar sendPayment) puede fondearla enviando USDC al PDA.
    #[account(
        init,
        payer = admin,
        associated_token::mint = usdc_mint,
        associated_token::authority = company
    )]
    pub vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

pub fn init_company_handler(ctx: Context<InitCompany>, approver: Pubkey) -> Result<()> {
    require!(approver != Pubkey::default(), MandateError::KeyRoleCollision);
    let company = &mut ctx.accounts.company;
    company.admin = ctx.accounts.admin.key();
    company.approver = approver;
    company.usdc_mint = ctx.accounts.usdc_mint.key();
    company.vault = ctx.accounts.vault.key();
    company.paused = false;
    company.bump = ctx.bumps.company;
    Ok(())
}

// ---------------------------------------------------------------------------
// set_approver (cambiar la llave del CFO)
// ---------------------------------------------------------------------------

#[derive(Accounts)]
pub struct SetApprover<'info> {
    pub admin: Signer<'info>,

    #[account(mut, has_one = admin @ MandateError::Unauthorized)]
    pub company: Account<'info, Company>,
}

pub fn set_approver_handler(ctx: Context<SetApprover>, approver: Pubkey) -> Result<()> {
    require!(approver != Pubkey::default(), MandateError::KeyRoleCollision);
    ctx.accounts.company.approver = approver;
    Ok(())
}

// ---------------------------------------------------------------------------
// create_department
// ---------------------------------------------------------------------------

#[derive(Accounts)]
#[instruction(name: String)]
pub struct CreateDepartment<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(has_one = admin @ MandateError::Unauthorized)]
    pub company: Account<'info, Company>,

    #[account(
        init,
        payer = admin,
        space = 8 + Department::INIT_SPACE,
        seeds = [b"dept", company.key().as_ref(), name.as_bytes()],
        bump
    )]
    pub department: Account<'info, Department>,

    pub system_program: Program<'info, System>,
}

pub fn create_department_handler(
    ctx: Context<CreateDepartment>,
    name: String,
    budget_per_period: u64,
    period_secs: i64,
) -> Result<()> {
    require!(
        !name.is_empty() && name.len() <= MAX_DEPT_NAME_LEN,
        MandateError::InvalidName
    );
    require!(period_secs >= 0, MandateError::InvalidLimits);

    let now = Clock::get()?.unix_timestamp;
    let department = &mut ctx.accounts.department;
    department.company = ctx.accounts.company.key();
    department.name = name;
    department.budget_per_period = budget_per_period;
    department.period_secs = period_secs;
    department.period_start = now;
    department.spent_in_period = 0;
    department.paused = false;
    department.bump = ctx.bumps.department;
    Ok(())
}

// ---------------------------------------------------------------------------
// register_agent / update_agent_limits
// ---------------------------------------------------------------------------

fn validate_limits(limits: &AgentLimits) -> Result<()> {
    require!(
        limits.max_per_tx > 0
            && limits.max_per_day >= limits.max_per_tx
            && limits.approval_threshold <= limits.max_per_tx
            && limits.hour_start_utc < 24
            && limits.hour_end_utc < 24,
        MandateError::InvalidLimits
    );
    Ok(())
}

fn apply_limits(policy: &mut AgentPolicy, limits: &AgentLimits) {
    policy.max_per_tx = limits.max_per_tx;
    policy.max_per_day = limits.max_per_day;
    policy.approval_threshold = limits.approval_threshold;
    policy.hour_start_utc = limits.hour_start_utc;
    policy.hour_end_utc = limits.hour_end_utc;
}

#[derive(Accounts)]
#[instruction(agent: Pubkey)]
pub struct RegisterAgent<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(has_one = admin @ MandateError::Unauthorized)]
    pub company: Account<'info, Company>,

    #[account(has_one = company @ MandateError::AccountMismatch)]
    pub department: Account<'info, Department>,

    #[account(
        init,
        payer = admin,
        space = 8 + AgentPolicy::INIT_SPACE,
        seeds = [b"agent", department.key().as_ref(), agent.as_ref()],
        bump
    )]
    pub agent_policy: Account<'info, AgentPolicy>,

    pub system_program: Program<'info, System>,
}

pub fn register_agent_handler(
    ctx: Context<RegisterAgent>,
    agent: Pubkey,
    limits: AgentLimits,
) -> Result<()> {
    require!(
        agent != ctx.accounts.company.approver && agent != ctx.accounts.company.admin,
        MandateError::KeyRoleCollision
    );
    validate_limits(&limits)?;
    let now = Clock::get()?.unix_timestamp;
    let policy = &mut ctx.accounts.agent_policy;
    policy.company = ctx.accounts.company.key();
    policy.department = ctx.accounts.department.key();
    policy.agent = agent;
    apply_limits(policy, &limits);
    policy.day_start = now;
    policy.spent_today = 0;
    policy.paused = false;
    policy.bump = ctx.bumps.agent_policy;
    Ok(())
}

#[derive(Accounts)]
pub struct UpdateAgentLimits<'info> {
    pub admin: Signer<'info>,

    #[account(has_one = admin @ MandateError::Unauthorized)]
    pub company: Account<'info, Company>,

    #[account(mut, has_one = company @ MandateError::AccountMismatch)]
    pub agent_policy: Account<'info, AgentPolicy>,
}

pub fn update_agent_limits_handler(
    ctx: Context<UpdateAgentLimits>,
    limits: AgentLimits,
) -> Result<()> {
    validate_limits(&limits)?;
    apply_limits(&mut ctx.accounts.agent_policy, &limits);
    Ok(())
}

// ---------------------------------------------------------------------------
// set_vendor_rule (crea o actualiza)
// ---------------------------------------------------------------------------

#[derive(Accounts)]
#[instruction(vendor: Pubkey)]
pub struct SetVendorRule<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,

    #[account(has_one = admin @ MandateError::Unauthorized)]
    pub company: Account<'info, Company>,

    #[account(has_one = company @ MandateError::AccountMismatch)]
    pub department: Account<'info, Department>,

    #[account(
        init_if_needed,
        payer = admin,
        space = 8 + VendorRule::INIT_SPACE,
        seeds = [b"vendor", department.key().as_ref(), vendor.as_ref()],
        bump
    )]
    pub vendor_rule: Account<'info, VendorRule>,

    pub system_program: Program<'info, System>,
}

pub fn set_vendor_rule_handler(
    ctx: Context<SetVendorRule>,
    vendor: Pubkey,
    max_per_tx: u64,
    enabled: bool,
) -> Result<()> {
    let rule = &mut ctx.accounts.vendor_rule;
    rule.department = ctx.accounts.department.key();
    rule.vendor = vendor;
    rule.max_per_tx = max_per_tx;
    rule.enabled = enabled;
    rule.bump = ctx.bumps.vendor_rule;
    Ok(())
}
