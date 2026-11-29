use anchor_lang::prelude::*;

#[error_code]
pub enum MandateError {
    #[msg("Firmante no autorizado")]
    Unauthorized,
    #[msg("El monto debe ser mayor a cero")]
    InvalidAmount,
    #[msg("El nombre debe tener entre 1 y 32 bytes")]
    InvalidName,
    #[msg("Límites inválidos: revisa topes, umbral y horas (0-23)")]
    InvalidLimits,
    #[msg("El pago no está pendiente de aprobación")]
    NotPending,
    #[msg("La empresa o el departamento están en pausa")]
    Paused,
    #[msg("Fondos insuficientes en el vault")]
    InsufficientFunds,
    #[msg("Presupuesto del departamento insuficiente")]
    InsufficientBudget,
    #[msg("La cuenta no pertenece a esta empresa")]
    AccountMismatch,
    #[msg("Desbordamiento aritmético")]
    MathOverflow,
    #[msg("Falta la cuenta del objetivo de pausa")]
    MissingPauseTarget,
    #[msg("Colisión de llaves: admin, approver y agent deben ser distintos y válidos")]
    KeyRoleCollision,
}
