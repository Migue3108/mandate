use anchor_lang::prelude::*;

pub const SECONDS_PER_DAY: i64 = 86_400;
pub const MAX_DEPT_NAME_LEN: usize = 32;

/// Empresa: dueña del vault de USDC. El vault es la ATA de USDC cuyo authority es este PDA,
/// así que solo el programa puede firmar salidas.
/// Semillas: ["company", admin]
#[account]
#[derive(InitSpace)]
pub struct Company {
    pub admin: Pubkey,
    /// Llave del CFO (Phantom) que aprueba pagos grandes.
    pub approver: Pubkey,
    pub usdc_mint: Pubkey,
    pub vault: Pubkey,
    pub paused: bool,
    pub bump: u8,
}

/// Departamento con presupuesto por periodo.
/// Semillas: ["dept", company, name]
#[account]
#[derive(InitSpace)]
pub struct Department {
    pub company: Pubkey,
    #[max_len(32)]
    pub name: String,
    pub budget_per_period: u64,
    /// Duración del periodo en segundos (0 = el presupuesto nunca se reinicia).
    pub period_secs: i64,
    pub period_start: i64,
    pub spent_in_period: u64,
    pub paused: bool,
    pub bump: u8,
}

impl Department {
    pub fn roll_period(&mut self, now: i64) {
        if self.period_secs > 0 && now.saturating_sub(self.period_start) >= self.period_secs {
            self.period_start = now;
            self.spent_in_period = 0;
        }
    }
}

/// Permisos de un agente de IA. El agente solo tiene esta llave; nunca tiene USDC.
/// Semillas: ["agent", department, agent]
#[account]
#[derive(InitSpace)]
pub struct AgentPolicy {
    pub company: Pubkey,
    pub department: Pubkey,
    pub agent: Pubkey,
    pub max_per_tx: u64,
    pub max_per_day: u64,
    /// Montos mayores a este valor quedan en PendingApproval.
    pub approval_threshold: u64,
    /// Ventana horaria en UTC [inicio, fin). Si inicio == fin, opera las 24 horas.
    pub hour_start_utc: u8,
    pub hour_end_utc: u8,
    pub day_start: i64,
    pub spent_today: u64,
    pub paused: bool,
    pub bump: u8,
}

impl AgentPolicy {
    pub fn roll_day(&mut self, now: i64) {
        if now.saturating_sub(self.day_start) >= SECONDS_PER_DAY {
            self.day_start = now;
            self.spent_today = 0;
        }
    }

    pub fn within_hours(&self, now: i64) -> bool {
        if self.hour_start_utc == self.hour_end_utc {
            return true;
        }
        let hour = (now.rem_euclid(SECONDS_PER_DAY) / 3_600) as u8;
        if self.hour_start_utc < self.hour_end_utc {
            hour >= self.hour_start_utc && hour < self.hour_end_utc
        } else {
            hour >= self.hour_start_utc || hour < self.hour_end_utc
        }
    }
}

/// Proveedor permitido para un departamento.
/// Semillas: ["vendor", department, vendor]
#[account]
#[derive(InitSpace)]
pub struct VendorRule {
    pub department: Pubkey,
    pub vendor: Pubkey,
    /// Tope propio por pago (0 = sin tope adicional al del agente).
    pub max_per_tx: u64,
    pub enabled: bool,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum PaymentStatus {
    Executed,
    Rejected,
    PendingApproval,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum RejectReason {
    None,
    Paused,
    VendorNotAllowed,
    OverPerTxLimit,
    OverDailyLimit,
    OutsideHours,
    InsufficientBudget,
    InsufficientFunds,
    RejectedByApprover,
}

/// Registro de cada intento de pago. El PDA sale del hash de la factura,
/// así que la misma factura no se puede registrar (ni pagar) dos veces.
/// Semillas: ["invoice", company, sha256(invoice_id)]
#[account]
#[derive(InitSpace)]
pub struct PaymentRequest {
    pub company: Pubkey,
    pub department: Pubkey,
    pub agent_policy: Pubkey,
    pub agent: Pubkey,
    pub vendor: Pubkey,
    pub invoice_hash: [u8; 32],
    pub amount: u64,
    pub status: PaymentStatus,
    pub reason: RejectReason,
    pub created_at: i64,
    pub resolved_at: i64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub enum PauseTarget {
    Company,
    Department,
    Agent,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug)]
pub struct AgentLimits {
    pub max_per_tx: u64,
    pub max_per_day: u64,
    pub approval_threshold: u64,
    pub hour_start_utc: u8,
    pub hour_end_utc: u8,
}
