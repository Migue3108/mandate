import { PublicKey } from "@solana/web3.js";

export const USDC_DECIMALS = 6;
const USDC_SCALE = BigInt(1_000_000);
const MAX_U64 = BigInt("18446744073709551615");

export interface SendFormInput {
  destination: string;
  amount: string;
  /** Spendable USDC balance as a decimal string (e.g. "12.50"), or null if unknown. */
  balance: string | null;
  /** Sender address; sending to oneself is rejected. */
  ownAddress?: string | null;
}

export interface SendFormErrors {
  destination?: string;
  amount?: string;
}

export type SendFormResult =
  | { ok: true; destination: string; baseUnits: bigint }
  | { ok: false; errors: SendFormErrors };

/** Decimal string ("12.5") -> USDC base units. No floats. Null when malformed. */
export function parseUsdcToBaseUnits(raw: string): bigint | null {
  const text = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const [whole, frac = ""] = text.split(".");
  if (frac.length > USDC_DECIMALS) return null;
  return BigInt(whole) * USDC_SCALE + BigInt(frac.padEnd(USDC_DECIMALS, "0"));
}

export function isSolanaPubkey(value: string): boolean {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return false;
  try {
    return new PublicKey(value).toBytes().length === 32;
  } catch {
    return false;
  }
}

function validateDestination(destination: string, own?: string | null) {
  if (!destination) return "Ingresa la dirección de destino.";
  if (!isSolanaPubkey(destination)) {
    return "La dirección no es una clave pública de Solana válida.";
  }
  if (own && destination === own) return "No puedes enviarte USDC a ti mismo.";
  return undefined;
}

function validateAmount(amount: string, balance: string | null) {
  if (!amount) return { error: "Ingresa el monto en USDC.", units: null };
  const units = parseUsdcToBaseUnits(amount);
  if (units === null) {
    return {
      error: "Monto inválido: usa números con máximo 6 decimales.",
      units: null,
    };
  }
  if (units <= BigInt(0)) {
    return { error: "El monto debe ser mayor a 0.", units: null };
  }
  const available = balance === null ? null : parseUsdcToBaseUnits(balance);
  if (available === null) {
    return { error: "No se pudo verificar tu saldo disponible.", units: null };
  }
  if (units > available || units > MAX_U64) {
    return { error: "El monto excede tu saldo disponible.", units: null };
  }
  return { error: undefined, units };
}

export function validateSendForm(input: SendFormInput): SendFormResult {
  const destination = input.destination.trim();
  const amount = input.amount.trim();
  const errors: SendFormErrors = {};

  const destinationError = validateDestination(destination, input.ownAddress);
  if (destinationError) errors.destination = destinationError;

  const { error: amountError, units } = validateAmount(amount, input.balance);
  if (amountError) errors.amount = amountError;

  if (errors.destination || errors.amount || units === null) {
    return { ok: false, errors };
  }
  return { ok: true, destination, baseUnits: units };
}
