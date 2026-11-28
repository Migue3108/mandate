use anchor_lang::prelude::*;

use crate::state::{PauseTarget, RejectReason};

#[event]
pub struct PaymentExecuted {
    pub payment: Pubkey,
    pub company: Pubkey,
    pub agent: Pubkey,
    pub vendor: Pubkey,
    pub amount: u64,
    pub invoice_hash: [u8; 32],
}

#[event]
pub struct PaymentRejected {
    pub payment: Pubkey,
    pub agent: Pubkey,
    pub vendor: Pubkey,
    pub amount: u64,
    pub reason: RejectReason,
}

#[event]
pub struct PaymentPending {
    pub payment: Pubkey,
    pub agent: Pubkey,
    pub vendor: Pubkey,
    pub amount: u64,
}

#[event]
pub struct PaymentApproved {
    pub payment: Pubkey,
    pub approver: Pubkey,
    pub amount: u64,
}

#[event]
pub struct PauseChanged {
    pub company: Pubkey,
    pub target: PauseTarget,
    pub account: Pubkey,
    pub paused: bool,
}
