import { getAssociatedTokenAddressSync, transferChecked } from "@solana/spl-token";
import { Connection, PublicKey } from "@solana/web3.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { loadDotEnv, loadKeypair, resolveKeypairPath } from "./seed";
import { assertSameAddress } from "./lib/security";

const DEFAULT_RPC_URL = "https://api.devnet.solana.com";
const USDC_DECIMALS = 6;
const USDC_BASE_UNITS = 1_000_000n;
const DEFAULT_AMOUNT_USDC = "18";

const ROOT_DIR = path.resolve(__dirname, "..");
const SEED_OUTPUT_PATH = path.join(ROOT_DIR, "scripts", "seed-output.json");

interface SeedOutputFile {
  rpcUrl?: string;
  usdcMint: string;
  admin: string;
  company: string;
  vault: string;
}

function resolveProgramId(): PublicKey {
  const fromEnv =
    process.env.MANDATE_PROGRAM_ID?.trim() ||
    process.env.NEXT_PUBLIC_MANDATE_PROGRAM_ID?.trim();
  if (fromEnv) return new PublicKey(fromEnv);
  const idlPath = path.join(ROOT_DIR, "packages", "sdk", "src", "mandate.json");
  const idl = JSON.parse(fs.readFileSync(idlPath, "utf8")) as {
    address?: string;
    metadata?: { address?: string };
  };
  const address = idl.address ?? idl.metadata?.address;
  if (!address) throw new Error("No se pudo resolver el Program ID (MANDATE_PROGRAM_ID).");
  return new PublicKey(address);
}

export function parseUsdcBaseUnits(rawAmount: string): bigint {
  const trimmed = rawAmount.trim();
  if (!/^\d+(?:\.\d{1,6})?$/.test(trimmed)) {
    throw new Error(
      `Monto USDC inválido "${rawAmount}". Usa un número positivo con hasta 6 decimales.`
    );
  }
  const [wholePart, fracPart = ""] = trimmed.split(".");
  const paddedFrac = (fracPart + "000000").slice(0, USDC_DECIMALS);
  const total =
    BigInt(wholePart) * USDC_BASE_UNITS + BigInt(paddedFrac);
  if (total <= 0n) {
    throw new Error("El monto a transferir debe ser mayor que 0 USDC.");
  }
  return total;
}

export function formatBaseUnitsAsUsdc(baseUnits: bigint): string {
  const whole = baseUnits / USDC_BASE_UNITS;
  const frac = baseUnits % USDC_BASE_UNITS;
  if (frac === 0n) {
    return `${whole}.000000`;
  }
  return `${whole}.${frac.toString().padStart(USDC_DECIMALS, "0")}`;
}

async function main(): Promise<void> {
  loadDotEnv(path.join(ROOT_DIR, ".env"));

  if (!fs.existsSync(SEED_OUTPUT_PATH)) {
    throw new Error(
      "No se encontró scripts/seed-output.json. Ejecuta primero scripts/seed.ts."
    );
  }

  const seedData = JSON.parse(
    fs.readFileSync(SEED_OUTPUT_PATH, "utf8")
  ) as SeedOutputFile;

  const rawArg = process.argv[2]?.trim() || DEFAULT_AMOUNT_USDC;
  const amountBaseUnits = parseUsdcBaseUnits(rawArg);

  const seedRpc = seedData.rpcUrl?.includes("<redacted>") ? undefined : seedData.rpcUrl;
  const rpcUrl = process.env.SOLANA_RPC_URL?.trim() || seedRpc || DEFAULT_RPC_URL;
  const usdcMint = new PublicKey(
    process.env.USDC_MINT?.trim() || seedData.usdcMint
  );
  const vaultAta = new PublicKey(seedData.vault);

  const adminKeypairEnv =
    process.env.ADMIN_KEYPAIR_PATH?.trim() ||
    process.env.ANCHOR_WALLET?.trim() ||
    path.join(os.homedir(), ".config", "solana", "id.json");
  const adminKeypair = loadKeypair(resolveKeypairPath(adminKeypairEnv));

  // S-04: never trust seed-output.json for the destination; re-derive it.
  assertSameAddress("usdcMint", usdcMint.toBase58(), seedData.usdcMint);
  assertSameAddress("admin", adminKeypair.publicKey.toBase58(), seedData.admin);
  const expectedCompany = PublicKey.findProgramAddressSync(
    [Buffer.from("company"), adminKeypair.publicKey.toBuffer()],
    resolveProgramId()
  )[0];
  assertSameAddress("company", expectedCompany.toBase58(), seedData.company);
  assertSameAddress(
    "vault",
    getAssociatedTokenAddressSync(usdcMint, expectedCompany, true).toBase58(),
    vaultAta.toBase58()
  );

  const adminAta = getAssociatedTokenAddressSync(
    usdcMint,
    adminKeypair.publicKey,
    false
  );

  const connection = new Connection(rpcUrl, "confirmed");

  const [adminBefore, vaultBefore] = await Promise.all([
    connection.getTokenAccountBalance(adminAta),
    connection.getTokenAccountBalance(vaultAta),
  ]);

  const adminBalanceBefore = BigInt(adminBefore.value.amount);
  const vaultBalanceBefore = BigInt(vaultBefore.value.amount);

  if (adminBalanceBefore < amountBaseUnits) {
    throw new Error(
      `Saldo insuficiente en ATA del admin (${formatBaseUnitsAsUsdc(
        adminBalanceBefore
      )} USDC < ${formatBaseUnitsAsUsdc(amountBaseUnits)} USDC).`
    );
  }

  const signature = await transferChecked(
    connection,
    adminKeypair,
    adminAta,
    usdcMint,
    vaultAta,
    adminKeypair,
    amountBaseUnits,
    USDC_DECIMALS
  );

  const [adminAfter, vaultAfter] = await Promise.all([
    connection.getTokenAccountBalance(adminAta),
    connection.getTokenAccountBalance(vaultAta),
  ]);

  console.log(`Signature: ${signature}`);
  console.log(
    `Admin ATA (${adminAta.toBase58()}): ${formatBaseUnitsAsUsdc(
      adminBalanceBefore
    )} -> ${formatBaseUnitsAsUsdc(BigInt(adminAfter.value.amount))} USDC`
  );
  console.log(
    `Vault ATA (${vaultAta.toBase58()}): ${formatBaseUnitsAsUsdc(
      vaultBalanceBefore
    )} -> ${formatBaseUnitsAsUsdc(BigInt(vaultAfter.value.amount))} USDC`
  );
}

if (require.main === module) {
  main().catch((err) => {
    console.error(
      "Error en scripts/fund-vault.ts:",
      err instanceof Error ? err.message : err
    );
    process.exit(1);
  });
}
