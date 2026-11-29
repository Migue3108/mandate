use anchor_lang::prelude::*;

use crate::errors::MandateError;
use crate::events::PauseChanged;
use crate::state::{AgentPolicy, Company, Department, PauseTarget};

/// Kill switch jerárquico. Lo puede usar el admin o el CFO (approver).
#[derive(Accounts)]
pub struct SetPaused<'info> {
    pub authority: Signer<'info>,

    #[account(
        mut,
        constraint = authority.key() == company.admin
            || authority.key() == company.approver @ MandateError::Unauthorized
    )]
    pub company: Account<'info, Company>,

    #[account(mut, has_one = company @ MandateError::AccountMismatch)]
    pub department: Option<Account<'info, Department>>,

    #[account(mut, has_one = company @ MandateError::AccountMismatch)]
    pub agent_policy: Option<Account<'info, AgentPolicy>>,
}

pub fn set_paused_handler(
    ctx: Context<SetPaused>,
    target: PauseTarget,
    paused: bool,
) -> Result<()> {
    let company_key = ctx.accounts.company.key();
    let account = match target {
        PauseTarget::Company => {
            ctx.accounts.company.paused = paused;
            company_key
        }
        PauseTarget::Department => {
            let department = ctx
                .accounts
                .department
                .as_mut()
                .ok_or(MandateError::MissingPauseTarget)?;
            department.paused = paused;
            department.key()
        }
        PauseTarget::Agent => {
            let policy = ctx
                .accounts
                .agent_policy
                .as_mut()
                .ok_or(MandateError::MissingPauseTarget)?;
            policy.paused = paused;
            policy.key()
        }
    };

    emit!(PauseChanged {
        company: company_key,
        target,
        account,
        paused,
    });
    Ok(())
}
