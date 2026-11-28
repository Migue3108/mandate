/**
 * E2E helper for localnet (docker). Phases:
 *   prepare   -> creates keys (admin, relayer, approver, vendors, attacker), airdrops SOL,
 *                creates a local USDC mint and writes keys/e2e.env (public data + paths only).
 *   post-seed -> mints USDC into the company vault and writes invoices with real vendor wallets.
 *   pause | unpause -> toggles the company kill switch (signed by the approver/CFO).
 * Keys live in keys/ (gitignored). Never prints secrets.
 */
import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { createMint, getOrCreateAssociatedTokenAccount, mintTo, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import * as fs from "fs";
import * as path from "path";

const ROOT = path.resolve(__dirname, "..");
const KEYS = path.join(ROOT, "keys");
const RPC = process.env.SOLANA_RPC_URL || "http://127.0.0.1:8899";

function loadOrCreate(name: string): Keypair {
  const p = path.join(KEYS, name);
  fs.mkdirSync(KEYS, { recursive: true });
  if (fs.existsSync(p)) return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(p, "utf8"))));
  const kp = Keypair.generate();
  fs.writeFileSync(p, JSON.stringify(Array.from(kp.secretKey)), { mode: 0o600 });
  return kp;
}

async function airdrop(c: Connection, pk: PublicKey, sol: number) {
  const sig = await c.requestAirdrop(pk, sol * LAMPORTS_PER_SOL);
  const latest = await c.getLatestBlockhash();
  await c.confirmTransaction({ signature: sig, ...latest }, "confirmed");
}

async function main() {
  const phase = process.argv[2];
  const c = new Connection(RPC, "confirmed");
  const admin = loadOrCreate("admin.json");

  if (phase === "prepare") {
    const relayer = loadOrCreate("relayer.json");
    const approver = loadOrCreate("approver.json");
    const vApi = loadOrCreate("vendor-api.json");
    const vHost = loadOrCreate("vendor-hosting.json");
    const attacker = loadOrCreate("attacker.json");
    for (const k of [admin, relayer, approver]) await airdrop(c, k.publicKey, 20);
    const mint = await createMint(c, admin, admin.publicKey, null, 6);
    const lines = [
      `SOLANA_RPC_URL=${RPC}`,
      `NEXT_PUBLIC_SOLANA_RPC=${RPC}`,
      `USDC_MINT=${mint.toBase58()}`,
      `ADMIN_KEYPAIR_PATH=keys/admin.json`,
      `RELAYER_KEYPAIR_PATH=keys/relayer.json`,
      `COMPANY_ADMIN_PUBKEY=${admin.publicKey.toBase58()}`,
      `APPROVER_PUBKEY=${approver.publicKey.toBase58()}`,
      `VENDOR_API_PUBKEY=${vApi.publicKey.toBase58()}`,
      `VENDOR_HOSTING_PUBKEY=${vHost.publicKey.toBase58()}`,
      `ATTACKER_PUBKEY=${attacker.publicKey.toBase58()}`,
      `MANDATE_PROGRAM_ID=8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi`,
      `DEPARTMENT_NAMES=marketing,infra`,
      `RELAYER_SHARED_SECRET=localnet-e2e-shared-secret`,
    ];
    fs.writeFileSync(path.join(KEYS, "e2e.env"), lines.join("\n") + "\n");
    console.log("prepare ok; mint =", mint.toBase58());
    return;
  }

  const idl = JSON.parse(fs.readFileSync(path.join(ROOT, "packages/sdk/src/mandate.json"), "utf8"));
  const programId = new PublicKey(idl.address);
  const company = PublicKey.findProgramAddressSync([Buffer.from("company"), admin.publicKey.toBuffer()], programId)[0];

  if (phase === "post-seed") {
    const mint = new PublicKey(process.env.USDC_MINT!);
    const vault = getAssociatedTokenAddressSync(mint, company, true);
    await mintTo(c, admin, mint, vault, admin, 10_000n * 1_000_000n);
    const bal = await c.getTokenAccountBalance(vault);
    console.log("vault USDC:", bal.value.uiAmountString);
    // invoices with real vendor wallets
    const src = path.join(ROOT, "apps/agent/invoices");
    const dst = path.join(ROOT, "e2e-invoices");
    fs.mkdirSync(dst, { recursive: true });
    const map: Record<string, string> = {
      VENDOR_CLOUD_WALLET_PLACEHOLDER: process.env.VENDOR_API_PUBKEY!,
      VENDOR_HARDWARE_WALLET_PLACEHOLDER: process.env.VENDOR_API_PUBKEY!,
      VENDOR_HOSTING_WALLET_PLACEHOLDER: process.env.VENDOR_HOSTING_PUBKEY!,
      VENDOR_CONSULTORIA_WALLET_PLACEHOLDER: process.env.VENDOR_API_PUBKEY!,
      ATTACKER_WALLET: process.env.ATTACKER_PUBKEY!,
    };
    for (const f of fs.readdirSync(src).filter((x) => x.endsWith(".json"))) {
      let txt = fs.readFileSync(path.join(src, f), "utf8");
      for (const [k, v] of Object.entries(map)) txt = txt.split(k).join(v);
      fs.writeFileSync(path.join(dst, f), txt);
    }
    console.log("invoices written to e2e-invoices/");
    return;
  }

  if (phase === "pause" || phase === "unpause") {
    const approver = loadOrCreate("approver.json");
    const provider = new anchor.AnchorProvider(c, new anchor.Wallet(approver), { commitment: "confirmed" });
    const program = new Program(idl, provider);
    await program.methods
      .setPaused({ company: {} }, phase === "pause")
      .accountsPartial({ authority: approver.publicKey, company, department: null, agentPolicy: null } as never)
      .rpc();
    console.log("company paused =", phase === "pause");
    return;
  }
  throw new Error("fase desconocida: " + phase);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });