import { ComputeBudgetProgram, PublicKey, Transaction } from "@solana/web3.js";

export class CfoValidationError extends Error {
  public status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const MAX_SOLANA_TX_BYTES = 1232;
export const MAX_CFO_TX_BASE64_LENGTH = 2048;

/**
 * Mandate instruction discriminators allowed for CFO gasless signing:
 * - approve_payment: [21, 123, 195, 139, 107, 141, 34, 187]
 * - reject_payment:  [199, 215, 82, 136, 197, 236, 68, 26]
 * - set_paused:      [91, 60, 125, 192, 176, 225, 166, 218]
 */
export const CFO_ALLOWED_DISCRIMINATORS: Readonly<Record<string, Buffer>> = {
  approve_payment: Buffer.from([21, 123, 195, 139, 107, 141, 34, 187]),
  reject_payment: Buffer.from([199, 215, 82, 136, 197, 236, 68, 26]),
  set_paused: Buffer.from([91, 60, 125, 192, 176, 225, 166, 218]),
};

export type AllowedCfoInstructionName = keyof typeof CFO_ALLOWED_DISCRIMINATORS;

export interface ValidateCfoTxInput {
  txBase64: string;
  relayerPubkey: PublicKey;
  expectedApprover: PublicKey;
  expectedCompany: PublicKey;
  programId: PublicKey;
}

export interface ValidatedCfoTx {
  tx: Transaction;
  instructionName: AllowedCfoInstructionName;
  recentBlockhash: string;
}

const BASE58_BLOCKHASH_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/**
 * Strictly validates a partially-signed CFO transaction before the relayer co-signs as feePayer:
 * 1. Raw serialized byte length <= 1232 bytes.
 * 2. Valid legacy Transaction with `feePayer == relayerPubkey` and non-empty recentBlockhash.
 * 3. Only ComputeBudgetProgram instructions + EXACTLY 1 instruction to `programId`.
 * 4. The single Mandate instruction discriminator is in the CFO allowlist
 *    (`approve_payment`, `reject_payment`, `set_paused`).
 * 5. The instruction's authority/approver (account[0]) equals `expectedApprover` (on-chain `company.approver`)
 *    and its company (account[1]) equals `expectedCompany`.
 * 6. `expectedApprover` signature is present and cryptographically valid across the transaction message.
 */
export function validateCfoTransaction(input: ValidateCfoTxInput): ValidatedCfoTx {
  const {
    txBase64,
    relayerPubkey,
    expectedApprover,
    expectedCompany,
    programId,
  } = input;

  if (
    typeof txBase64 !== "string" ||
    txBase64.trim().length === 0 ||
    txBase64.length > MAX_CFO_TX_BASE64_LENGTH
  ) {
    throw new CfoValidationError(400, "Transacción requerida o excede el tamaño permitido");
  }

  let rawBytes: Buffer;
  try {
    rawBytes = Buffer.from(txBase64, "base64");
  } catch {
    throw new CfoValidationError(400, "Formato base64 inválido");
  }

  if (rawBytes.length === 0 || rawBytes.length > MAX_SOLANA_TX_BYTES) {
    throw new CfoValidationError(400, "La transacción excede el límite de 1232 bytes de Solana");
  }

  let tx: Transaction;
  try {
    tx = Transaction.from(rawBytes);
  } catch {
    throw new CfoValidationError(400, "Transacción inválida (se requiere formato legacy de Solana)");
  }

  if (!tx.feePayer || !tx.feePayer.equals(relayerPubkey)) {
    throw new CfoValidationError(400, "El feePayer de la transacción debe ser el relayer autorizado");
  }

  if (
    typeof tx.recentBlockhash !== "string" ||
    !BASE58_BLOCKHASH_RE.test(tx.recentBlockhash)
  ) {
    throw new CfoValidationError(400, "recentBlockhash ausente o inválido");
  }

  if (tx.instructions.length === 0) {
    throw new CfoValidationError(400, "La transacción no contiene instrucciones");
  }

  let mandateIx: (typeof tx.instructions)[number] | null = null;
  let matchedName: AllowedCfoInstructionName | null = null;

  for (const ix of tx.instructions) {
    if (ix.programId.equals(ComputeBudgetProgram.programId)) {
      continue;
    }

    if (!ix.programId.equals(programId)) {
      throw new CfoValidationError(
        400,
        "Programa no permitido: el relayer del CFO solo acepta ComputeBudget y Mandate",
      );
    }

    if (mandateIx !== null) {
      throw new CfoValidationError(
        400,
        "Solo se permite exactamente una instrucción al programa Mandate por transacción",
      );
    }

    if (ix.data.length < 8) {
      throw new CfoValidationError(400, "Instrucción de Mandate truncada");
    }

    const disc = ix.data.subarray(0, 8);
    for (const [name, allowedDisc] of Object.entries(CFO_ALLOWED_DISCRIMINATORS) as [
      AllowedCfoInstructionName,
      Buffer,
    ][]) {
      if (disc.equals(allowedDisc)) {
        matchedName = name;
        break;
      }
    }

    if (!matchedName) {
      throw new CfoValidationError(
        400,
        "Instrucción de Mandate no autorizada para firma del CFO",
      );
    }

    mandateIx = ix;
  }

  if (!mandateIx || !matchedName) {
    throw new CfoValidationError(
      400,
      "Se requiere exactamente una instrucción autorizada del programa Mandate",
    );
  }

  const ixApproverKey = mandateIx.keys[0]?.pubkey;
  const ixCompanyKey = mandateIx.keys[1]?.pubkey;

  if (!ixApproverKey || !ixApproverKey.equals(expectedApprover)) {
    throw new CfoValidationError(
      403,
      "El firmante no coincide con el approver (CFO) registrado on-chain",
    );
  }

  if (!ixCompanyKey || !ixCompanyKey.equals(expectedCompany)) {
    throw new CfoValidationError(
      400,
      "La cuenta Company de la instrucción no coincide con la empresa activa",
    );
  }

  // Ensure the relayer is not asked to sign any instruction account as authority/approver.
  if (expectedApprover.equals(relayerPubkey)) {
    throw new CfoValidationError(400, "Configuración inválida: el relayer no puede ser approver");
  }

  const approverSigEntry = tx.signatures.find((s) =>
    s.publicKey.equals(expectedApprover),
  );
  if (!approverSigEntry || !approverSigEntry.signature) {
    throw new CfoValidationError(400, "Falta la firma del CFO (approver) en la transacción");
  }

  if (!tx.verifySignatures(false)) {
    throw new CfoValidationError(400, "La firma criptográfica en la transacción es inválida");
  }

  return {
    tx,
    instructionName: matchedName,
    recentBlockhash: tx.recentBlockhash,
  };
}

export interface RateLimiter {
  check(key: string): void;
  reset(): void;
}

/**
 * Simple in-memory sliding-window rate limiter to protect `/api/cfo/submit` from abuse.
 */
export function createInMemoryRateLimiter(
  maxRequests = 15,
  windowMs = 60_000,
  now: () => number = () => Date.now(),
): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    check(key: string): void {
      const current = now();
      const cutoff = current - windowMs;
      const prev = hits.get(key) ?? [];
      const recent = prev.filter((ts) => ts > cutoff);
      if (recent.length >= maxRequests) {
        throw new CfoValidationError(
          429,
          "Demasiadas solicitudes de firma. Espera unos segundos e inténtalo de nuevo.",
        );
      }
      recent.push(current);
      hits.set(key, recent);
    },
    reset(): void {
      hits.clear();
    },
  };
}
