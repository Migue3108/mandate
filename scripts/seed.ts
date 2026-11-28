import * as anchor from "@coral-xyz/anchor";
import { BN, Idl, Program } from "@coral-xyz/anchor";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

const DEFAULT_RPC_URL = "https://api.devnet.solana.com";
const DEFAULT_USDC_MINT = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";
const USDC_DECIMALS = 1_000_000;
const DAYS_30_SECS = 30 * 86_400;

const ROOT_DIR = path.resolve(__dirname, "..");
const IDL_PATH = path.join(ROOT_DIR, "packages", "sdk", "src", "mandate.json");
const KEYS_DIR = path.join(ROOT_DIR, "keys");
const OUTPUT_PATH = path.join(ROOT_DIR, "scripts", "seed-output.json");

interface DepartmentConfig {
  name: string;
  budgetUsdc: number;
  periodDays: number;
  agentKeyFile: string;
}

interface VendorConfig {
  key: string;
  label: string;
  envVar: string;
}

const DEPARTMENTS: DepartmentConfig[] = [
  {
    name: "marketing",
    budgetUsdc: 5_000,
    periodDays: 30,
    agentKeyFile: "agent-marketing.json",
  },
  {
    name: "infra",
    budgetUsdc: 5_000,
    periodDays: 30,
    agentKeyFile: "agent-infra.json",
  },
];

const AGENT_LIMITS = {
  maxPerTxUsdc: 1_000,
  maxPerDayUsdc: 2_000,
  approvalThresholdUsdc: 100,
  hourStartUtc: 0,
  hourEndUtc: 0, // inicio == fin => 24 horas
};

const VENDORS: VendorConfig[] = [
  { key: "api", label: "API de datos", envVar: "VENDOR_API_PUBKEY" },
  { key: "hosting", label: "Hosting", envVar: "VENDOR_HOSTING_PUBKEY" },
];

function usdcToBaseUnits(amountUsdc: number): BN {
  return new BN(amountUsdc).mul(new BN(USDC_DECIMALS));
}

function loadDotEnv(envPath: string): void {
  if (!fs.existsSync(envPath)) {
    return;
  }
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function requirePubkeyEnv(envVar: string): PublicKey {
  const raw = process.env[envVar]?.trim();
  if (!raw) {
    throw new Error(
      `Falta la variable de entorno requerida: ${envVar}. Configúrala en .env (consulta .env.example).`
    );
  }
  try {
    return new PublicKey(raw);
  } catch {
    throw new Error(
      `La variable de entorno ${envVar} no es una dirección Solana válida.`
    );
  }
}

function resolveKeypairPath(rawPath: string): string {
  if (rawPath.startsWith("~/") || rawPath.startsWith("~\\")) {
    return path.join(os.homedir(), rawPath.slice(2));
  }
  return path.isAbsolute(rawPath) ? rawPath : path.resolve(ROOT_DIR, rawPath);
}

function loadKeypair(filePath: string): Keypair {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `No se encontró el keypair en ${filePath}. Configura ADMIN_KEYPAIR_PATH o ANCHOR_WALLET.`
    );
  }
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (!Array.isArray(raw)) {
    throw new Error(`Formato inválido en keypair: ${filePath}`);
  }
  return Keypair.fromSecretKey(Uint8Array.from(raw));
}

function loadOrCreateAgentKeypair(fileName: string): {
  keypair: Keypair;
  relPath: string;
  created: boolean;
} {
  fs.mkdirSync(KEYS_DIR, { recursive: true });
  const absPath = path.join(KEYS_DIR, fileName);
  const relPath = path.join("keys", fileName).replace(/\\/g, "/");

  if (fs.existsSync(absPath)) {
    return { keypair: loadKeypair(absPath), relPath, created: false };
  }

  const keypair = Keypair.generate();
  fs.writeFileSync(absPath, JSON.stringify(Array.from(keypair.secretKey)), {
    encoding: "utf8",
    mode: 0o600,
  });
  return { keypair, relPath, created: true };
}

function derivePda(
  seeds: (Buffer | Uint8Array)[],
  programId: PublicKey
): PublicKey {
  return PublicKey.findProgramAddressSync(seeds, programId)[0];
}

async function accountExists(
  connection: Connection,
  address: PublicKey
): Promise<boolean> {
  const info = await connection.getAccountInfo(address);
  return info !== null;
}

async function main(): Promise<void> {
  loadDotEnv(path.join(ROOT_DIR, ".env"));

  if (!fs.existsSync(IDL_PATH)) {
    console.error(
      `Error: No se encontró el IDL en ${IDL_PATH}.\n` +
        "Compila primero el programa Anchor (`anchor build`) y copia target/idl/mandate.json a packages/sdk/src/mandate.json."
    );
    process.exit(1);
  }

  const idl = JSON.parse(fs.readFileSync(IDL_PATH, "utf8")) as Idl & {
    address?: string;
    metadata?: { address?: string };
  };

  const programIdOverride =
    process.env.MANDATE_PROGRAM_ID?.trim() ||
    process.env.NEXT_PUBLIC_MANDATE_PROGRAM_ID?.trim();

  if (programIdOverride) {
    // Validar formato antes de sobreescribir
    new PublicKey(programIdOverride);
    idl.address = programIdOverride;
  } else if (!idl.address && idl.metadata?.address) {
    idl.address = idl.metadata.address;
  }

  if (!idl.address) {
    throw new Error(
      "El IDL no contiene `address`. Define MANDATE_PROGRAM_ID en .env o ejecuta `anchor keys sync` + `anchor build`."
    );
  }

  const rpcUrl = process.env.SOLANA_RPC_URL?.trim() || DEFAULT_RPC_URL;
  const usdcMint = new PublicKey(
    process.env.USDC_MINT?.trim() || DEFAULT_USDC_MINT
  );
  const approverPubkey = requirePubkeyEnv("APPROVER_PUBKEY");

  const vendorPubkeys: Record<string, PublicKey> = {};
  for (const vendor of VENDORS) {
    vendorPubkeys[vendor.key] = requirePubkeyEnv(vendor.envVar);
  }

  const adminKeypairEnv =
    process.env.ADMIN_KEYPAIR_PATH?.trim() ||
    process.env.ANCHOR_WALLET?.trim() ||
    path.join(os.homedir(), ".config", "solana", "id.json");
  const adminKeypair = loadKeypair(resolveKeypairPath(adminKeypairEnv));

  const connection = new Connection(rpcUrl, "confirmed");
  const wallet = new anchor.Wallet(adminKeypair);
  const provider = new anchor.AnchorProvider(connection, wallet, {
    commitment: "confirmed",
  });
  anchor.setProvider(provider);

  const program = new Program(idl, provider);
  const programId = program.programId;

  console.log(`Cluster RPC: ${rpcUrl}`);
  console.log(`Program ID:  ${programId.toBase58()}`);
  console.log(`Admin:       ${adminKeypair.publicKey.toBase58()}`);
  console.log(`Approver:    ${approverPubkey.toBase58()}`);
  console.log(`USDC Mint:   ${usdcMint.toBase58()}`);

  // 1. init_company
  const companyPda = derivePda(
    [Buffer.from("company"), adminKeypair.publicKey.toBuffer()],
    programId
  );
  const vaultAta = getAssociatedTokenAddressSync(usdcMint, companyPda, true);

  if (await accountExists(connection, companyPda)) {
    console.log(`[skip] Company ya existe: ${companyPda.toBase58()}`);
  } else {
    const sig = await program.methods
      .initCompany(approverPubkey)
      .accountsPartial({
        admin: adminKeypair.publicKey,
        company: companyPda,
        usdcMint,
        vault: vaultAta,
      })
      .rpc();
    console.log(`[ok]   Company creada: ${companyPda.toBase58()} (tx: ${sig})`);
  }

  // 2. create_department ("marketing", "infra")
  const departmentPdas: Record<string, PublicKey> = {};
  for (const dept of DEPARTMENTS) {
    const deptPda = derivePda(
      [Buffer.from("dept"), companyPda.toBuffer(), Buffer.from(dept.name)],
      programId
    );
    departmentPdas[dept.name] = deptPda;

    if (await accountExists(connection, deptPda)) {
      console.log(
        `[skip] Department "${dept.name}" ya existe: ${deptPda.toBase58()}`
      );
    } else {
      const sig = await program.methods
        .createDepartment(
          dept.name,
          usdcToBaseUnits(dept.budgetUsdc),
          new BN(DAYS_30_SECS)
        )
        .accountsPartial({
          admin: adminKeypair.publicKey,
          company: companyPda,
          department: deptPda,
        })
        .rpc();
      console.log(
        `[ok]   Department "${dept.name}" creado: ${deptPda.toBase58()} (tx: ${sig})`
      );
    }
  }

  // 3. register_agent (agent-marketing, agent-infra)
  const agentsOutput: Record<
    string,
    {
      department: string;
      publicKey: string;
      policyPda: string;
      keypairPath: string;
      limits: typeof AGENT_LIMITS;
    }
  > = {};

  for (const dept of DEPARTMENTS) {
    const deptPda = departmentPdas[dept.name];
    const { keypair, relPath, created } = loadOrCreateAgentKeypair(
      dept.agentKeyFile
    );
    console.log(
      created
        ? `[new]  Keypair generado en ${relPath} (pubkey: ${keypair.publicKey.toBase58()})`
        : `[load] Keypair cargado desde ${relPath} (pubkey: ${keypair.publicKey.toBase58()})`
    );

    const agentPolicyPda = derivePda(
      [
        Buffer.from("agent"),
        deptPda.toBuffer(),
        keypair.publicKey.toBuffer(),
      ],
      programId
    );

    if (await accountExists(connection, agentPolicyPda)) {
      console.log(
        `[skip] AgentPolicy para "${dept.name}" ya existe: ${agentPolicyPda.toBase58()}`
      );
    } else {
      const sig = await program.methods
        .registerAgent(keypair.publicKey, {
          maxPerTx: usdcToBaseUnits(AGENT_LIMITS.maxPerTxUsdc),
          maxPerDay: usdcToBaseUnits(AGENT_LIMITS.maxPerDayUsdc),
          approvalThreshold: usdcToBaseUnits(
            AGENT_LIMITS.approvalThresholdUsdc
          ),
          hourStartUtc: AGENT_LIMITS.hourStartUtc,
          hourEndUtc: AGENT_LIMITS.hourEndUtc,
        })
        .accountsPartial({
          admin: adminKeypair.publicKey,
          company: companyPda,
          department: deptPda,
          agentPolicy: agentPolicyPda,
        })
        .rpc();
      console.log(
        `[ok]   Agente "${dept.name}" registrado: ${agentPolicyPda.toBase58()} (tx: ${sig})`
      );
    }

    agentsOutput[dept.name] = {
      department: dept.name,
      publicKey: keypair.publicKey.toBase58(),
      policyPda: agentPolicyPda.toBase58(),
      keypairPath: relPath,
      limits: AGENT_LIMITS,
    };
  }

  // 4. set_vendor_rule para los 2 proveedores en cada departamento
  const vendorsOutput: Record<
    string,
    {
      label: string;
      publicKey: string;
      rules: Record<string, string>;
    }
  > = {};

  for (const vendor of VENDORS) {
    const vendorPubkey = vendorPubkeys[vendor.key];
    const rules: Record<string, string> = {};

    for (const dept of DEPARTMENTS) {
      const deptPda = departmentPdas[dept.name];
      const vendorRulePda = derivePda(
        [Buffer.from("vendor"), deptPda.toBuffer(), vendorPubkey.toBuffer()],
        programId
      );
      rules[dept.name] = vendorRulePda.toBase58();

      if (await accountExists(connection, vendorRulePda)) {
        console.log(
          `[skip] VendorRule "${vendor.label}" en "${dept.name}" ya existe: ${vendorRulePda.toBase58()}`
        );
      } else {
        const sig = await program.methods
          .setVendorRule(vendorPubkey, new BN(0), true)
          .accountsPartial({
            admin: adminKeypair.publicKey,
            company: companyPda,
            department: deptPda,
            vendorRule: vendorRulePda,
          })
          .rpc();
        console.log(
          `[ok]   VendorRule "${vendor.label}" en "${dept.name}" creada: ${vendorRulePda.toBase58()} (tx: ${sig})`
        );
      }
    }

    vendorsOutput[vendor.key] = {
      label: vendor.label,
      publicKey: vendorPubkey.toBase58(),
      rules,
    };
  }

  // 5. Escribir scripts/seed-output.json (SOLO direcciones públicas, nunca llaves privadas)
  const output = {
    seededAt: new Date().toISOString(),
    rpcUrl,
    programId: programId.toBase58(),
    usdcMint: usdcMint.toBase58(),
    admin: adminKeypair.publicKey.toBase58(),
    approver: approverPubkey.toBase58(),
    company: companyPda.toBase58(),
    vault: vaultAta.toBase58(),
    departments: Object.fromEntries(
      DEPARTMENTS.map((dept) => [
        dept.name,
        {
          name: dept.name,
          address: departmentPdas[dept.name].toBase58(),
          budgetUsdc: dept.budgetUsdc,
          periodDays: dept.periodDays,
        },
      ])
    ),
    agents: agentsOutput,
    vendors: vendorsOutput,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2) + "\n", "utf8");
  console.log(`\nSeed completado. Direcciones guardadas en scripts/seed-output.json`);
}

main().catch((err) => {
  console.error("Error en scripts/seed.ts:", err instanceof Error ? err.message : err);
  process.exit(1);
});
