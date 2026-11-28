//! Mandate: tesorería on-chain para agentes de IA.
//!
//! Los fondos viven en un vault (ATA de USDC del PDA de la empresa). Un agente solo
//! puede *pedir* pagos; el programa decide si se ejecutan, quedan pendientes de
//! aprobación del CFO o se rechazan con motivo. Cada intento queda registrado.

use anchor_lang::prelude::*;

pub mod errors;
pub mod events;
pub mod instructions;
pub mod state;

pub use instructions::*;
pub use state::{AgentLimits, PauseTarget};

// Placeholder: `anchor keys sync` lo reemplaza con el ID real del programa.
declare_id!("8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi");

#[program]
pub mod mandate {
    use super::*;

    // ----- Administración (admin de la empresa) -----

    pub fn init_company(ctx: Context<InitCompany>, approver: Pubkey) -> Result<()> {
        instructions::admin::init_company_handler(ctx, approver)
    }

    pub fn set_approver(ctx: Context<SetApprover>, approver: Pubkey) -> Result<()> {
        instructions::admin::set_approver_handler(ctx, approver)
    }

    pub fn create_department(
        ctx: Context<CreateDepartment>,
        name: String,
        budget_per_period: u64,
        period_secs: i64,
    ) -> Result<()> {
        instructions::admin::create_department_handler(ctx, name, budget_per_period, period_secs)
    }

    pub fn register_agent(
        ctx: Context<RegisterAgent>,
        agent: Pubkey,
        limits: AgentLimits,
    ) -> Result<()> {
        instructions::admin::register_agent_handler(ctx, agent, limits)
    }

    pub fn update_agent_limits(ctx: Context<UpdateAgentLimits>, limits: AgentLimits) -> Result<()> {
        instructions::admin::update_agent_limits_handler(ctx, limits)
    }

    pub fn set_vendor_rule(
        ctx: Context<SetVendorRule>,
        vendor: Pubkey,
        max_per_tx: u64,
        enabled: bool,
    ) -> Result<()> {
        instructions::admin::set_vendor_rule_handler(ctx, vendor, max_per_tx, enabled)
    }

    // ----- Pagos -----

    /// La firma el agente; el relayer va como `payer` (renta + fee).
    pub fn request_payment(
        ctx: Context<RequestPayment>,
        invoice_hash: [u8; 32],
        amount: u64,
    ) -> Result<()> {
        instructions::payments::request_payment_handler(ctx, invoice_hash, amount)
    }

    /// La firma el CFO (approver), p. ej. desde Phantom vía Pollar SIWS.
    pub fn approve_payment(ctx: Context<ApprovePayment>) -> Result<()> {
        instructions::payments::approve_payment_handler(ctx)
    }

    pub fn reject_payment(ctx: Context<RejectPayment>) -> Result<()> {
        instructions::payments::reject_payment_handler(ctx)
    }

    // ----- Kill switch -----

    pub fn set_paused(ctx: Context<SetPaused>, target: PauseTarget, paused: bool) -> Result<()> {
        instructions::pause::set_paused_handler(ctx, target, paused)
    }
}
