// Tests de los escenarios del demo, en un validador local (`anchor test`).
// Cada caso del video tiene su test: pago normal, prompt injection, doble pago,
// pago grande con aprobación del CFO y kill switch.
import * as anchor from "@coral-xyz/anchor";
import { BN, Program } from "@coral-xyz/anchor";
import {
  createMint,
  getAccount,
  getAssociatedTokenAddressSync,
  getOrCreateAssociatedTokenAccount,
  mintTo,
} from "@solana/spl-token";
import { Keypair, PublicKey } from "@solana/web3.js";
import { createHash } from "crypto";
import { assert } from "chai";
import { Mandate } from "../target/types/mandate";

const USDC = (n: number) => new BN(n * 1_000_000);
const invoiceHash = (id: string) =>
  Array.from(createHash("sha256").update(id).digest());

describe("mandate", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.Mandate as Program<Mandate>;
  const connection = provider.connection;
  const admin = provider.wallet as anchor.Wallet;

  // En el demo el CFO es una llave de Phantom; aquí, una llave local.
  const cfo = Keypair.generate();
  const agent = Keypair.generate();
  const vendor = Keypair.generate();
  const attacker = Keypair.generate();

  const pda = (seeds: (Buffer | Uint8Array)[]) =>
    PublicKey.findProgramAddressSync(seeds, program.programId)[0];

  let mint: PublicKey;
  let company: PublicKey;
  let vault: PublicKey;
  let department: PublicKey;
  let agentPolicy: PublicKey;
  let vendorToken: PublicKey;
  let attackerToken: PublicKey;

  const paymentPda = (id: string) =>
    pda([Buffer.from("invoice"), company.toBuffer(), Buffer.from(invoiceHash(id))]);

  async function requestPayment(
    id: string,
    amount: BN,
    vendorKey: PublicKey,
    vendorTokenKey: PublicKey,
  ) {
    const rule = pda([Buffer.from("vendor"), department.toBuffer(), vendorKey.toBuffer()]);
    const ruleExists = (await connection.getAccountInfo(rule)) !== null;
    const paymentRequest = paymentPda(id);
    await program.methods
      .requestPayment(invoiceHash(id), amount)
      .accountsPartial({
        payer: admin.publicKey, // en producción: el relayer
        agent: agent.publicKey,
        company,
        department,
        agentPolicy,
        vendor: vendorKey,
        vendorRule: ruleExists ? rule : null,
        paymentRequest,
        vault,
        vendorToken: vendorTokenKey,
      })
      .signers([agent])
      .rpc();
    return program.account.paymentRequest.fetch(paymentRequest);
  }

  const balance = async (ata: PublicKey) => (await getAccount(connection, ata)).amount;

  before(async () => {
    const sig = await connection.requestAirdrop(cfo.publicKey, 1_000_000_000);
    await connection.confirmTransaction(sig, "confirmed");

    mint = await createMint(connection, admin.payer, admin.publicKey, null, 6);
    company = pda([Buffer.from("company"), admin.publicKey.toBuffer()]);
    vault = getAssociatedTokenAddressSync(mint, company, true);

    await program.methods
      .initCompany(cfo.publicKey)
      .accountsPartial({ admin: admin.publicKey, company, usdcMint: mint, vault })
      .rpc();

    await mintTo(connection, admin.payer, mint, vault, admin.publicKey, 10_000_000_000n);

    department = pda([Buffer.from("dept"), company.toBuffer(), Buffer.from("infra")]);
    await program.methods
      .createDepartment("infra", USDC(5_000), new BN(30 * 86_400))
      .accountsPartial({ admin: admin.publicKey, company, department })
      .rpc();

    agentPolicy = pda([Buffer.from("agent"), department.toBuffer(), agent.publicKey.toBuffer()]);
    await program.methods
      .registerAgent(agent.publicKey, {
        maxPerTx: USDC(1_000),
        maxPerDay: USDC(2_000),
        approvalThreshold: USDC(100),
        hourStartUtc: 0,
        hourEndUtc: 0, // 24 horas
      })
      .accountsPartial({ admin: admin.publicKey, company, department, agentPolicy })
      .rpc();

    const vendorRule = pda([Buffer.from("vendor"), department.toBuffer(), vendor.publicKey.toBuffer()]);
    await program.methods
      .setVendorRule(vendor.publicKey, new BN(0), true)
      .accountsPartial({ admin: admin.publicKey, company, department, vendorRule })
      .rpc();

    vendorToken = (await getOrCreateAssociatedTokenAccount(connection, admin.payer, mint, vendor.publicKey)).address;
    attackerToken = (await getOrCreateAssociatedTokenAccount(connection, admin.payer, mint, attacker.publicKey)).address;
  });

  it("pago normal: se ejecuta", async () => {
    const req = await requestPayment("INV-001", USDC(20), vendor.publicKey, vendorToken);
    assert.deepEqual(req.status, { executed: {} });
    assert.equal((await balance(vendorToken)).toString(), USDC(20).toString());
  });

  it("prompt injection: proveedor no permitido queda Rejected y no se mueve dinero", async () => {
    const req = await requestPayment("INV-EVIL", USDC(5_000), attacker.publicKey, attackerToken);
    assert.deepEqual(req.status, { rejected: {} });
    assert.deepEqual(req.reason, { vendorNotAllowed: {} });
    assert.equal((await balance(attackerToken)).toString(), "0");
  });

  it("doble pago: la misma factura no se puede volver a registrar", async () => {
    let failed = false;
    try {
      await requestPayment("INV-001", USDC(20), vendor.publicKey, vendorToken);
    } catch (_e) {
      failed = true;
    }
    assert.isTrue(failed, "la segunda solicitud con la misma factura debió fallar");
    assert.equal((await balance(vendorToken)).toString(), USDC(20).toString());
  });

  it("pago grande: queda pendiente y el CFO lo aprueba", async () => {
    const req = await requestPayment("INV-002", USDC(800), vendor.publicKey, vendorToken);
    assert.deepEqual(req.status, { pendingApproval: {} });
    assert.equal((await balance(vendorToken)).toString(), USDC(20).toString());

    await program.methods
      .approvePayment()
      .accountsPartial({
        approver: cfo.publicKey,
        company,
        department,
        agentPolicy,
        paymentRequest: paymentPda("INV-002"),
        vendor: vendor.publicKey,
        vault,
        vendorToken,
      })
      .signers([cfo])
      .rpc();

    const after = await program.account.paymentRequest.fetch(paymentPda("INV-002"));
    assert.deepEqual(after.status, { executed: {} });
    assert.equal((await balance(vendorToken)).toString(), USDC(820).toString());
  });

  it("solo el CFO puede aprobar", async () => {
    await requestPayment("INV-003", USDC(500), vendor.publicKey, vendorToken);
    let failed = false;
    try {
      await program.methods
        .approvePayment()
        .accountsPartial({
          approver: agent.publicKey,
          company,
          department,
          agentPolicy,
          paymentRequest: paymentPda("INV-003"),
          vendor: vendor.publicKey,
          vault,
          vendorToken,
        })
        .signers([agent])
        .rpc();
    } catch (_e) {
      failed = true;
    }
    assert.isTrue(failed, "el agente no debe poder aprobarse a sí mismo");
  });

  it("kill switch: con la empresa en pausa todo pago queda Rejected", async () => {
    await program.methods
      .setPaused({ company: {} }, true)
      .accountsPartial({ authority: cfo.publicKey, company, department: null, agentPolicy: null })
      .signers([cfo])
      .rpc();

    const req = await requestPayment("INV-004", USDC(15), vendor.publicKey, vendorToken);
    assert.deepEqual(req.status, { rejected: {} });
    assert.deepEqual(req.reason, { paused: {} });

    await program.methods
      .setPaused({ company: {} }, false)
      .accountsPartial({ authority: cfo.publicKey, company, department: null, agentPolicy: null })
      .signers([cfo])
      .rpc();
  });

  it("F-03: approve_payment falla si el agente está en pausa (PauseTarget::Agent)", async () => {
    // INV-003 (500 USDC) sigue en PendingApproval del test anterior.
    await program.methods
      .setPaused({ agent: {} }, true)
      .accountsPartial({
        authority: cfo.publicKey,
        company,
        department: null,
        agentPolicy,
      })
      .signers([cfo])
      .rpc();

    let failed = false;
    try {
      await program.methods
        .approvePayment()
        .accountsPartial({
          approver: cfo.publicKey,
          company,
          department,
          agentPolicy,
          paymentRequest: paymentPda("INV-003"),
          vendor: vendor.publicKey,
          vault,
          vendorToken,
        })
        .signers([cfo])
        .rpc();
    } catch (_e) {
      failed = true;
    }
    assert.isTrue(failed, "no se debe poder aprobar un pago si agent_policy.paused es true");

    // Al quitar la pausa del agente, el CFO sí puede aprobar INV-003.
    await program.methods
      .setPaused({ agent: {} }, false)
      .accountsPartial({
        authority: cfo.publicKey,
        company,
        department: null,
        agentPolicy,
      })
      .signers([cfo])
      .rpc();

    await program.methods
      .approvePayment()
      .accountsPartial({
        approver: cfo.publicKey,
        company,
        department,
        agentPolicy,
        paymentRequest: paymentPda("INV-003"),
        vendor: vendor.publicKey,
        vault,
        vendorToken,
      })
      .signers([cfo])
      .rpc();

    const after = await program.account.paymentRequest.fetch(paymentPda("INV-003"));
    assert.deepEqual(after.status, { executed: {} });
  });

  it("F-07: rechaza colisión de llaves (agent == approver, agent == admin, approver == default)", async () => {
    const limits = {
      maxPerTx: USDC(1_000),
      maxPerDay: USDC(2_000),
      approvalThreshold: USDC(100),
      hourStartUtc: 0,
      hourEndUtc: 0,
    };

    // 1. set_approver con Pubkey::default() debe fallar con KeyRoleCollision
    let defaultApproverFailed = false;
    try {
      await program.methods
        .setApprover(PublicKey.default)
        .accountsPartial({ admin: admin.publicKey, company })
        .rpc();
    } catch (_e) {
      defaultApproverFailed = true;
    }
    assert.isTrue(defaultApproverFailed, "set_approver debe rechazar Pubkey::default()");

    // 2. register_agent con agent == company.approver (CFO) debe fallar
    let cfoAsAgentFailed = false;
    const cfoPolicy = pda([Buffer.from("agent"), department.toBuffer(), cfo.publicKey.toBuffer()]);
    try {
      await program.methods
        .registerAgent(cfo.publicKey, limits)
        .accountsPartial({ admin: admin.publicKey, company, department, agentPolicy: cfoPolicy })
        .rpc();
    } catch (_e) {
      cfoAsAgentFailed = true;
    }
    assert.isTrue(cfoAsAgentFailed, "register_agent debe rechazar agent == company.approver");

    // 3. register_agent con agent == company.admin debe fallar
    let adminAsAgentFailed = false;
    const adminPolicy = pda([Buffer.from("agent"), department.toBuffer(), admin.publicKey.toBuffer()]);
    try {
      await program.methods
        .registerAgent(admin.publicKey, limits)
        .accountsPartial({ admin: admin.publicKey, company, department, agentPolicy: adminPolicy })
        .rpc();
    } catch (_e) {
      adminAsAgentFailed = true;
    }
    assert.isTrue(adminAsAgentFailed, "register_agent debe rechazar agent == company.admin");
  });
});
