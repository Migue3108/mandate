import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { AnchorProvider, BN, Program, type Idl } from "@coral-xyz/anchor";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import { MANDATE_IDL } from "@/lib/idl";
import { parseRelayerSecretKey } from "./relayer-keypair";

export const DEFAULT_USDC_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";
const USDC_DECIMALS = 6;

export class RelayerError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Repo root (apps/web/../..). Paths in env vars are relative to it. */
function repoRoot(): string {
  return path.resolve(process.cwd(), "..", "..");
}

export function getConnection(): Connection {
  const url =
    process.env.SOLANA_RPC_URL ??
    process.env.NEXT_PUBLIC_SOLANA_RPC ??
    "https://api.devnet.solana.com";
  return new Connection(url, "confirmed");
}

/**
 * Returns the statically bundled Mandate IDL from `apps/web/lib/idl/mandate.json`
 * so serverless deployments (Vercel Root Directory = `apps/web`) never read from disk outside `apps/web`.
 */
export function loadIdl(): Idl {
  return MANDATE_IDL;
}

export function requireProgram(connection: Connection): Program {
  const idl = loadIdl();
  // Read-only provider: the relayer signs by hand, never through Anchor.
  const provider = { connection } as unknown as AnchorProvider;
  return new Program(idl, provider);
}

/**
 * Loads the relayer signing keypair.
 * Priority:
 * 1. `RELAYER_SECRET_KEY` (JSON 64-byte array string or Base58 secret key) — serverless / Vercel.
 * 2. `RELAYER_KEYPAIR_PATH` (fallback for local development only).
 */
export function loadRelayerKeypair(): Keypair {
  const rawSecret = process.env.RELAYER_SECRET_KEY?.trim();
  if (rawSecret) {
    try {
      return parseRelayerSecretKey(rawSecret);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "RELAYER_SECRET_KEY inválido";
      throw new RelayerError(503, msg);
    }
  }

  const p = process.env.RELAYER_KEYPAIR_PATH?.trim();
  if (!p) {
    throw new RelayerError(
      503,
      "RELAYER_SECRET_KEY o RELAYER_KEYPAIR_PATH no configurado",
    );
  }
  const candidates = path.isAbsolute(p)
    ? [p]
    : [path.resolve(process.cwd(), p), path.join(repoRoot(), p)];
  const abs = candidates.find((c) => existsSync(c));
  if (!abs) throw new RelayerError(503, "Llave del relayer no encontrada");
  return parseRelayerSecretKey(readFileSync(abs, "utf8"));
}

export function parsePubkey(value: unknown, field: string): PublicKey {
  if (typeof value !== "string") throw new RelayerError(400, `${field} inválido`);
  try {
    return new PublicKey(value);
  } catch {
    throw new RelayerError(400, `${field} inválido`);
  }
}

/**
 * F-01: Constant-time verification of `x-mandate-agent-key` header against `RELAYER_SHARED_SECRET`.
 */
export function verifyAgentAuth(request: Request): void {
  const expected = process.env.RELAYER_SHARED_SECRET;
  if (!expected) {
    throw new RelayerError(503, "RELAYER_SHARED_SECRET no configurado");
  }
  const provided = request.headers.get("x-mandate-agent-key");
  if (!provided) {
    throw new RelayerError(401, "No autorizado: falta x-mandate-agent-key");
  }
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  const aDigest = createHash("sha256").update(a).digest();
  const bDigest = createHash("sha256").update(b).digest();
  const valid = timingSafeEqual(aDigest, bDigest) && a.length === b.length;
  if (!valid) {
    throw new RelayerError(401, "No autorizado: x-mandate-agent-key inválido");
  }
}

export function requireExpectedCompanyPda(programId: PublicKey): PublicKey {
  const adminRaw = process.env.COMPANY_ADMIN_PUBKEY;
  if (!adminRaw) {
    throw new RelayerError(503, "COMPANY_ADMIN_PUBKEY no configurado");
  }
  const admin = parsePubkey(adminRaw, "COMPANY_ADMIN_PUBKEY");
  return pda([Buffer.from("company"), admin.toBuffer()], programId);
}

/** USDC decimal string ("12.5") -> base units (12_500_000n). No floats. */
export function usdcToBaseUnits(raw: unknown): bigint {
  const text = typeof raw === "number" ? String(raw) : raw;
  if (typeof text !== "string" || !/^\d+(\.\d+)?$/.test(text.trim())) {
    throw new RelayerError(400, "amount inválido");
  }
  const [whole, frac = ""] = text.trim().split(".");
  if (frac.length > USDC_DECIMALS) {
    throw new RelayerError(400, "amount admite máximo 6 decimales");
  }
  const units =
    BigInt(whole) * BigInt(10 ** USDC_DECIMALS) +
    BigInt(frac.padEnd(USDC_DECIMALS, "0"));
  if (units <= BigInt(0)) throw new RelayerError(400, "amount debe ser mayor a 0");
  if (units > BigInt("18446744073709551615")) throw new RelayerError(400, "amount fuera de rango");
  return units;
}

export function invoiceHash(invoiceId: string): Buffer {
  return createHash("sha256").update(invoiceId, "utf8").digest();
}

export function programIdOf(program: Program): PublicKey {
  return program.programId;
}

function pda(seeds: (Buffer | Uint8Array)[], programId: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(seeds, programId)[0];
}

export interface BuildInput {
  agent: PublicKey;
  invoiceId: string;
  vendor: PublicKey;
  amount: bigint;
}

/** Builds the unsigned (by agent) tx: [idempotent ATA, request_payment]. */
export async function buildPaymentTx(input: BuildInput): Promise<string> {
  const connection = getConnection();
  const program = requireProgram(connection);
  const programId = program.programId;
  const relayer = loadRelayerKeypair();

  const company = requireExpectedCompanyPda(programId);
  const mint = new PublicKey(process.env.USDC_MINT ?? DEFAULT_USDC_MINT);

  // The contract does not carry the department: find the one where the agent is registered.
  const deptNames = (process.env.DEPARTMENT_NAMES ?? "marketing,infra")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean);
  let department: PublicKey | null = null;
  let agentPolicy: PublicKey | null = null;
  for (const name of deptNames) {
    const dept = pda([Buffer.from("dept"), company.toBuffer(), Buffer.from(name)], programId);
    const policy = pda([Buffer.from("agent"), dept.toBuffer(), input.agent.toBuffer()], programId);
    if (await connection.getAccountInfo(policy)) {
      department = dept;
      agentPolicy = policy;
      break;
    }
  }
  if (!department || !agentPolicy) {
    throw new RelayerError(404, "Agente no registrado en ningún departamento");
  }

  const vendorRulePda = pda(
    [Buffer.from("vendor"), department.toBuffer(), input.vendor.toBuffer()],
    programId,
  );
  const vendorRuleExists = (await connection.getAccountInfo(vendorRulePda)) !== null;

  const hash = invoiceHash(input.invoiceId);
  const paymentRequest = pda([Buffer.from("invoice"), company.toBuffer(), hash], programId);
  const vault = getAssociatedTokenAddressSync(mint, company, true);
  const vendorToken = getAssociatedTokenAddressSync(mint, input.vendor, true);

  const ataIx = createAssociatedTokenAccountIdempotentInstruction(
    relayer.publicKey,
    vendorToken,
    input.vendor,
    mint,
  );

  const paymentIx = await program.methods
    .requestPayment(Array.from(hash), new BN(input.amount.toString()))
    // vendorRule is optional: null = account absent (cast: Anchor typings omit null).
    .accountsPartial({
      payer: relayer.publicKey,
      agent: input.agent,
      company,
      department,
      agentPolicy,
      vendor: input.vendor,
      vendorRule: vendorRuleExists ? vendorRulePda : null,
      paymentRequest,
      vault,
      vendorToken,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    } as never)
    .instruction();

  const { blockhash } = await connection.getLatestBlockhash("confirmed");
  const tx = new Transaction({ feePayer: relayer.publicKey, recentBlockhash: blockhash });
  tx.add(ataIx, paymentIx);
  // Signed by nobody: the agent signs next, the relayer signs in /submit.
  return tx
    .serialize({ requireAllSignatures: false, verifySignatures: false })
    .toString("base64");
}

function requestPaymentDiscriminator(program: Program): Buffer {
  const ix = program.idl.instructions.find((i) => i.name === "requestPayment" || i.name === "request_payment");
  if (!ix) throw new RelayerError(503, "IDL sin request_payment");
  return Buffer.from(ix.discriminator);
}

export interface SubmitResult {
  signature: string;
  status: string;
  reason: string;
}

const pascal = (obj: unknown): string => {
  if (obj && typeof obj === "object") {
    const key = Object.keys(obj)[0];
    if (key) return key.charAt(0).toUpperCase() + key.slice(1);
  }
  return "None";
};

/** Verifies the tx is only [ATA idempotent | Mandate request_payment], adds relayer signature and sends it. */
export async function submitPaymentTx(txBase64: string): Promise<SubmitResult> {
  const connection = getConnection();
  const program = requireProgram(connection);
  const relayer = loadRelayerKeypair();
  const discriminator = requestPaymentDiscriminator(program);

  let tx: Transaction;
  try {
    tx = Transaction.from(Buffer.from(txBase64, "base64"));
  } catch {
    throw new RelayerError(400, "tx inválida (se espera una transacción legacy en base64)");
  }
  if (!tx.feePayer || !tx.feePayer.equals(relayer.publicKey)) {
    throw new RelayerError(400, "feePayer debe ser el relayer");
  }
  if (tx.instructions.length < 1 || tx.instructions.length > 2) {
    throw new RelayerError(400, "Instrucciones no reconocidas");
  }

  const expectedCompany = requireExpectedCompanyPda(program.programId);
  const mint = new PublicKey(process.env.USDC_MINT ?? DEFAULT_USDC_MINT);

  let paymentIxs = 0;
  let ataIxs = 0;
  let paymentIx: (typeof tx.instructions)[number] | null = null;
  let ataIx: (typeof tx.instructions)[number] | null = null;
  for (const ix of tx.instructions) {
    if (ix.programId.equals(ASSOCIATED_TOKEN_PROGRAM_ID)) {
      // CreateIdempotent = discriminator byte 1.
      if (ix.data.length !== 1 || ix.data[0] !== 1) {
        throw new RelayerError(400, "Instrucción ATA no permitida");
      }
      ataIxs += 1;
      ataIx = ix;
    } else if (ix.programId.equals(program.programId)) {
      if (ix.data.length < 8 || !ix.data.subarray(0, 8).equals(discriminator)) {
        throw new RelayerError(400, "Instrucción del programa no permitida");
      }
      paymentIxs += 1;
      paymentIx = ix;
    } else {
      throw new RelayerError(400, "Instrucción no reconocida: el relayer no firma");
    }
  }
  if (paymentIxs !== 1 || !paymentIx || ataIxs > 1) {
    throw new RelayerError(400, "Se requiere exactamente un request_payment");
  }

  // F-01: Validate request_payment accounts (payer = relayer, company = expectedCompany, vendor/vendorToken).
  const payerKey = paymentIx.keys[0]?.pubkey;
  const agentKey = paymentIx.keys[1]?.pubkey;
  const companyKey = paymentIx.keys[2]?.pubkey;
  const vendorKey = paymentIx.keys[5]?.pubkey;
  const vendorTokenKey = paymentIx.keys[9]?.pubkey;

  if (!payerKey || !payerKey.equals(relayer.publicKey)) {
    throw new RelayerError(400, "payer de request_payment debe ser el relayer");
  }
  if (!companyKey || !companyKey.equals(expectedCompany)) {
    throw new RelayerError(400, "company de request_payment no coincide con COMPANY_ADMIN_PUBKEY");
  }
  if (!vendorKey || !vendorTokenKey) {
    throw new RelayerError(400, "Cuentas vendor/vendor_token faltantes en request_payment");
  }
  const expectedVendorToken = getAssociatedTokenAddressSync(mint, vendorKey, true);
  if (!vendorTokenKey.equals(expectedVendorToken)) {
    throw new RelayerError(400, "vendor_token no coincide con la ATA de USDC del vendor");
  }

  // F-01: Validate exact accounts of CreateAssociatedTokenAccountIdempotent if present.
  if (ataIx) {
    const ataPayer = ataIx.keys[0]?.pubkey;
    const ataAddress = ataIx.keys[1]?.pubkey;
    const ataOwner = ataIx.keys[2]?.pubkey;
    const ataMint = ataIx.keys[3]?.pubkey;
    const ataSystem = ataIx.keys[4]?.pubkey;
    const ataTokenProg = ataIx.keys[5]?.pubkey;
    if (
      !ataPayer?.equals(relayer.publicKey) ||
      !ataAddress?.equals(expectedVendorToken) ||
      !ataOwner?.equals(vendorKey) ||
      !ataMint?.equals(mint) ||
      !ataSystem?.equals(SystemProgram.programId) ||
      !ataTokenProg?.equals(TOKEN_PROGRAM_ID)
    ) {
      throw new RelayerError(400, "Cuentas de instrucción ATA no coinciden con el pago");
    }
  }

  // The relayer must never appear as agent, and the agent must have signed.
  if (!agentKey || agentKey.equals(relayer.publicKey)) {
    throw new RelayerError(400, "Agente inválido");
  }
  const agentSig = tx.signatures.find((s) => s.publicKey.equals(agentKey));
  if (!agentSig?.signature) {
    throw new RelayerError(400, "Falta la firma del agente");
  }
  if (!tx.verifySignatures(false)) {
    throw new RelayerError(400, "Firma del agente inválida");
  }

  // Double payment: the PaymentRequest PDA ["invoice", company, sha256(invoice_id)] already exists.
  // Answer like the program would (Rejected / DuplicateInvoice) instead of failing at simulation.
  const existingRequest = paymentIx.keys[7]?.pubkey;
  if (existingRequest && (await connection.getAccountInfo(existingRequest))) {
    return { signature: "", status: "Rejected", reason: "DuplicateInvoice" };
  }

  tx.partialSign(relayer);
  let signature: string;
  try {
    signature = await connection.sendRawTransaction(tx.serialize(), {
      skipPreflight: false,
    });
    const latest = await connection.getLatestBlockhash("confirmed");
    const res = await connection.confirmTransaction({ signature, ...latest }, "confirmed");
    if (res.value.err) {
      throw new RelayerError(422, `Transacción fallida: ${JSON.stringify(res.value.err)}`);
    }
  } catch (err) {
    if (err instanceof RelayerError) throw err;
    // e.g. duplicate invoice (PaymentRequest PDA already exists) fails at simulation.
    throw new RelayerError(422, "La transacción fue rechazada por la red (¿factura duplicada?)");
  }

  const requestPda = paymentIx.keys[7].pubkey;
  const accountsNs = program.account as Record<
    string,
    {
      fetch: (pk: PublicKey) => Promise<{ status: unknown; reason: unknown }>;
    }
  >;
  const record = await accountsNs.paymentRequest.fetch(requestPda);
  return { signature, status: pascal(record.status), reason: pascal(record.reason) };
}