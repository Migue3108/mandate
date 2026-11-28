use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

use crate::errors::MandateError;
use crate::events::{PaymentApproved, PaymentExecuted, PaymentPending, PaymentRejected};
use crate::state::{
    AgentPolicy, Company, Department, PaymentRequest, PaymentStatus, RejectReason, VendorRule,
};

/// Transfiere USDC del vault firmando con el PDA de la empresa.
#[allow(deprecated)]
fn transfer_from_vault<'info>(
    token_program: &Program<'info, Token>,
    vault: &Account<'info, TokenAccount>,
    destination: &Account<'info, TokenAccount>,
    company: &Account<'info, Company>,
    amount: u64,
) -> Result<()> {
    let admin = company.admin;
    let bump = [company.bump];
    let seeds: &[&[u8]] = &[b"company", admin.as_ref(), &bump];
    let signer_seeds = &[seeds];
    token::transfer(
        CpiContext::new_with_signer(
            token_program.to_account_info(),
            Transfer {
                from: vault.to_account_info(),
                to: destination.to_account_info(),
                authority: company.to_account_info(),
            },
            signer_seeds,
        ),
        amount,
    )
}

/// Evalúa las reglas en orden. Devuelve RejectReason::None si el pago puede seguir.
/// Una violación NO revierte la transacción: queda registrada como Rejected.
fn check_rules(
    company: &Company,
    department: &Department,
    policy: &AgentPolicy,
    vendor_rule: Option<&VendorRule>,
    vault_balance: u64,
    amount: u64,
    now: i64,
) -> Result<RejectReason> {
    if company.paused || department.paused || policy.paused {
        return Ok(RejectReason::Paused);
    }

    let rule = match vendor_rule {
        Some(rule) if rule.enabled => rule,
        _ => return Ok(RejectReason::VendorNotAllowed),
    };

    if amount > policy.max_per_tx || (rule.max_per_tx > 0 && amount > rule.max_per_tx) {
        return Ok(RejectReason::OverPerTxLimit);
    }

    if !policy.within_hours(now) {
        return Ok(RejectReason::OutsideHours);
    }

    let day_total = policy
        .spent_today
        .checked_add(amount)
        .ok_or(MandateError::MathOverflow)?;
    if day_total > policy.max_per_day {
        return Ok(RejectReason::OverDailyLimit);
    }

    let period_total = department
        .spent_in_period
        .checked_add(amount)
        .ok_or(MandateError::MathOverflow)?;
    if period_total > department.budget_per_period {
        return Ok(RejectReason::InsufficientBudget);
    }

    // Los pagos que van a aprobación se revisan contra el vault al aprobar.
    if amount <= policy.approval_threshold && vault_balance < amount {
        return Ok(RejectReason::InsufficientFunds);
    }

    Ok(RejectReason::None)
}

fn add_spend(department: &mut Department, policy: &mut AgentPolicy, amount: u64) -> Result<()> {
    department.spent_in_period = department
        .spent_in_period
        .checked_add(amount)
        .ok_or(MandateError::MathOverflow)?;
    policy.spent_today = policy
        .spent_today
        .checked_add(amount)
        .ok_or(MandateError::MathOverflow)?;
    Ok(())
}

// ---------------------------------------------------------------------------
// request_payment: lo firma el agente; el relayer (payer) paga renta y fee.
// ---------------------------------------------------------------------------

#[derive(Accounts)]
#[instruction(invoice_hash: [u8; 32])]
pub struct RequestPayment<'info> {
    /// Relayer: paga la renta del PaymentRequest y el fee. No tiene autoridad sobre fondos.
    #[account(mut)]
    pub payer: Signer<'info>,

    pub agent: Signer<'info>,

    #[account(has_one = vault @ MandateError::AccountMismatch)]
    pub company: Box<Account<'info, Company>>,

    #[account(mut, has_one = company @ MandateError::AccountMismatch)]
    pub department: Box<Account<'info, Department>>,

    #[account(
        mut,
        seeds = [b"agent", department.key().as_ref(), agent.key().as_ref()],
        bump = agent_policy.bump,
        has_one = company @ MandateError::AccountMismatch,
        has_one = department @ MandateError::AccountMismatch,
        has_one = agent @ MandateError::Unauthorized
    )]
    pub agent_policy: Box<Account<'info, AgentPolicy>>,

    /// CHECK: wallet del proveedor. Solo se usa como llave para semillas y para
    /// validar el dueño de vendor_token.
    pub vendor: UncheckedAccount<'info>,

    /// Opcional: si el proveedor no está permitido no existe la cuenta y el pago
    /// se registra como Rejected(VendorNotAllowed).
    #[account(
        seeds = [b"vendor", department.key().as_ref(), vendor.key().as_ref()],
        bump = vendor_rule.bump
    )]
    pub vendor_rule: Option<Account<'info, VendorRule>>,

    #[account(
        init,
        payer = payer,
        space = 8 + PaymentRequest::INIT_SPACE,
        seeds = [b"invoice", company.key().as_ref(), invoice_hash.as_ref()],
        bump
    )]
    pub payment_request: Box<Account<'info, PaymentRequest>>,

    #[account(mut)]
    pub vault: Box<Account<'info, TokenAccount>>,

    /// Cuenta USDC del proveedor. El relayer agrega antes un
    /// createAssociatedTokenAccountIdempotent para que siempre exista.
    #[account(
        mut,
        token::mint = company.usdc_mint,
        token::authority = vendor
    )]
    pub vendor_token: Box<Account<'info, TokenAccount>>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

pub fn request_payment_handler(
    ctx: Context<RequestPayment>,
    invoice_hash: [u8; 32],
    amount: u64,
) -> Result<()> {
    require!(amount > 0, MandateError::InvalidAmount);
    let now = Clock::get()?.unix_timestamp;

    ctx.accounts.department.roll_period(now);
    ctx.accounts.agent_policy.roll_day(now);

    let reason = check_rules(
        &ctx.accounts.company,
        &ctx.accounts.department,
        &ctx.accounts.agent_policy,
        ctx.accounts.vendor_rule.as_deref(),
        ctx.accounts.vault.amount,
        amount,
        now,
    )?;

    let payment_key = ctx.accounts.payment_request.key();
    let agent_key = ctx.accounts.agent.key();
    let vendor_key = ctx.accounts.vendor.key();

    {
        let request = &mut ctx.accounts.payment_request;
        request.company = ctx.accounts.company.key();
        request.department = ctx.accounts.department.key();
        request.agent_policy = ctx.accounts.agent_policy.key();
        request.agent = agent_key;
        request.vendor = vendor_key;
        request.invoice_hash = invoice_hash;
        request.amount = amount;
        request.created_at = now;
        request.resolved_at = 0;
        request.reason = reason;
        request.bump = ctx.bumps.payment_request;
    }

    if reason != RejectReason::None {
        let request = &mut ctx.accounts.payment_request;
        request.status = PaymentStatus::Rejected;
        request.resolved_at = now;
        emit!(PaymentRejected {
            payment: payment_key,
            agent: agent_key,
            vendor: vendor_key,
            amount,
            reason,
        });
        return Ok(());
    }

    if amount > ctx.accounts.agent_policy.approval_threshold {
        ctx.accounts.payment_request.status = PaymentStatus::PendingApproval;
        emit!(PaymentPending {
            payment: payment_key,
            agent: agent_key,
            vendor: vendor_key,
            amount,
        });
        return Ok(());
    }

    // F-08 (Checks-Effects-Interactions): actualizar gasto y estado antes de la CPI.
    add_spend(
        &mut ctx.accounts.department,
        &mut ctx.accounts.agent_policy,
        amount,
    )?;

    let company_key = ctx.accounts.payment_request.company;
    {
        let request = &mut ctx.accounts.payment_request;
        request.status = PaymentStatus::Executed;
        request.resolved_at = now;
    }

    transfer_from_vault(
        &ctx.accounts.token_program,
        &ctx.accounts.vault,
        &ctx.accounts.vendor_token,
        &ctx.accounts.company,
        amount,
    )?;

    emit!(PaymentExecuted {
        payment: payment_key,
        company: company_key,
        agent: agent_key,
        vendor: vendor_key,
        amount,
        invoice_hash,
    });
    Ok(())
}

// ---------------------------------------------------------------------------
// approve_payment: lo firma el CFO (approver) desde Phantom.
// ---------------------------------------------------------------------------

#[derive(Accounts)]
pub struct ApprovePayment<'info> {
    #[account(mut)]
    pub approver: Signer<'info>,

    #[account(
        has_one = approver @ MandateError::Unauthorized,
        has_one = vault @ MandateError::AccountMismatch
    )]
    pub company: Box<Account<'info, Company>>,

    #[account(mut, has_one = company @ MandateError::AccountMismatch)]
    pub department: Box<Account<'info, Department>>,

    #[account(
        mut,
        has_one = company @ MandateError::AccountMismatch,
        has_one = department @ MandateError::AccountMismatch
    )]
    pub agent_policy: Box<Account<'info, AgentPolicy>>,

    #[account(
        mut,
        seeds = [b"invoice", company.key().as_ref(), payment_request.invoice_hash.as_ref()],
        bump = payment_request.bump,
        has_one = company @ MandateError::AccountMismatch,
        has_one = department @ MandateError::AccountMismatch,
        has_one = agent_policy @ MandateError::AccountMismatch,
        has_one = vendor @ MandateError::AccountMismatch
    )]
    pub payment_request: Box<Account<'info, PaymentRequest>>,

    /// CHECK: validado contra payment_request.vendor (has_one) y como dueño de vendor_token.
    pub vendor: UncheckedAccount<'info>,

    #[account(mut)]
    pub vault: Box<Account<'info, TokenAccount>>,

    #[account(
        mut,
        token::mint = company.usdc_mint,
        token::authority = vendor
    )]
    pub vendor_token: Box<Account<'info, TokenAccount>>,

    pub token_program: Program<'info, Token>,
}

pub fn approve_payment_handler(ctx: Context<ApprovePayment>) -> Result<()> {
    require!(
        ctx.accounts.payment_request.status == PaymentStatus::PendingApproval,
        MandateError::NotPending
    );
    // F-03: también se verifica !agent_policy.paused.
    // Decisión de diseño: la aprobación explícita del CFO sí puede rebasar agent_policy.max_per_day
    // (solo queda sujeta al presupuesto del departamento y saldo del vault).
    require!(
        !ctx.accounts.company.paused
            && !ctx.accounts.department.paused
            && !ctx.accounts.agent_policy.paused,
        MandateError::Paused
    );

    let now = Clock::get()?.unix_timestamp;
    let amount = ctx.accounts.payment_request.amount;

    ctx.accounts.department.roll_period(now);
    ctx.accounts.agent_policy.roll_day(now);

    let period_total = ctx
        .accounts
        .department
        .spent_in_period
        .checked_add(amount)
        .ok_or(MandateError::MathOverflow)?;
    require!(
        period_total <= ctx.accounts.department.budget_per_period,
        MandateError::InsufficientBudget
    );
    require!(
        ctx.accounts.vault.amount >= amount,
        MandateError::InsufficientFunds
    );

    // F-08 (Checks-Effects-Interactions): actualizar gasto y estado antes de la CPI.
    add_spend(
        &mut ctx.accounts.department,
        &mut ctx.accounts.agent_policy,
        amount,
    )?;

    let payment_key = ctx.accounts.payment_request.key();
    let (company_key, agent_key, vendor_key, invoice_hash) = {
        let request = &mut ctx.accounts.payment_request;
        request.status = PaymentStatus::Executed;
        request.resolved_at = now;
        (
            request.company,
            request.agent,
            request.vendor,
            request.invoice_hash,
        )
    };

    transfer_from_vault(
        &ctx.accounts.token_program,
        &ctx.accounts.vault,
        &ctx.accounts.vendor_token,
        &ctx.accounts.company,
        amount,
    )?;

    emit!(PaymentApproved {
        payment: payment_key,
        approver: ctx.accounts.approver.key(),
        amount,
    });
    emit!(PaymentExecuted {
        payment: payment_key,
        company: company_key,
        agent: agent_key,
        vendor: vendor_key,
        amount,
        invoice_hash,
    });
    Ok(())
}

// ---------------------------------------------------------------------------
// reject_payment: el CFO rechaza un pago pendiente.
// ---------------------------------------------------------------------------

#[derive(Accounts)]
pub struct RejectPayment<'info> {
    pub approver: Signer<'info>,

    #[account(has_one = approver @ MandateError::Unauthorized)]
    pub company: Account<'info, Company>,

    #[account(
        mut,
        seeds = [b"invoice", company.key().as_ref(), payment_request.invoice_hash.as_ref()],
        bump = payment_request.bump,
        has_one = company @ MandateError::AccountMismatch
    )]
    pub payment_request: Account<'info, PaymentRequest>,
}

pub fn reject_payment_handler(ctx: Context<RejectPayment>) -> Result<()> {
    require!(
        ctx.accounts.payment_request.status == PaymentStatus::PendingApproval,
        MandateError::NotPending
    );
    let now = Clock::get()?.unix_timestamp;
    let payment_key = ctx.accounts.payment_request.key();
    let request = &mut ctx.accounts.payment_request;
    request.status = PaymentStatus::Rejected;
    request.reason = RejectReason::RejectedByApprover;
    request.resolved_at = now;

    emit!(PaymentRejected {
        payment: payment_key,
        agent: request.agent,
        vendor: request.vendor,
        amount: request.amount,
        reason: RejectReason::RejectedByApprover,
    });
    Ok(())
}
