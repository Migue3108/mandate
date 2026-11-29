import assert from "node:assert/strict";
import test from "node:test";
import { TOKEN_PROGRAM_ID, createTransferInstruction } from "@solana/spl-token";
import {
  ComputeBudgetProgram,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  CFO_ALLOWED_DISCRIMINATORS,
  createInMemoryRateLimiter,
  validateCfoTransaction,
} from "./cfo-tx-validator.ts";

const MANDATE_PROGRAM_ID = new PublicKey(
  "8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi",
);
const RECENT_BLOCKHASH = Keypair.generate().publicKey.toBase58();

function buildMandateCfoIx({
  discriminator = CFO_ALLOWED_DISCRIMINATORS.approve_payment,
  approver,
  company,
  programId = MANDATE_PROGRAM_ID,
}) {
  return new TransactionInstruction({
    programId,
    keys: [
      { pubkey: approver, isSigner: true, isWritable: true },
      { pubkey: company, isSigner: false, isWritable: true },
    ],
    data: Buffer.from(discriminator),
  });
}

test("accepts a valid gasless CFO approve_payment transaction with ComputeBudget and approver partial signature", () => {
  const relayer = Keypair.generate();
  const approver = Keypair.generate();
  const company = Keypair.generate().publicKey;

  const tx = new Transaction({
    feePayer: relayer.publicKey,
    recentBlockhash: RECENT_BLOCKHASH,
  });
  tx.add(
    ComputeBudgetProgram.setComputeUnitLimit({ units: 200_000 }),
    buildMandateCfoIx({
      discriminator: CFO_ALLOWED_DISCRIMINATORS.approve_payment,
      approver: approver.publicKey,
      company,
    }),
  );
  tx.partialSign(approver);

  const txBase64 = tx
    .serialize({ requireAllSignatures: false, verifySignatures: false })
    .toString("base64");

  const validated = validateCfoTransaction({
    txBase64,
    relayerPubkey: relayer.publicKey,
    expectedApprover: approver.publicKey,
    expectedCompany: company,
    programId: MANDATE_PROGRAM_ID,
  });

  assert.equal(validated.instructionName, "approve_payment");
  assert.equal(validated.recentBlockhash, RECENT_BLOCKHASH);
});

test("rejects transaction calling another arbitrary program", () => {
  const relayer = Keypair.generate();
  const approver = Keypair.generate();
  const company = Keypair.generate().publicKey;
  const fakeProgramId = Keypair.generate().publicKey;

  const tx = new Transaction({
    feePayer: relayer.publicKey,
    recentBlockhash: RECENT_BLOCKHASH,
  });
  tx.add(
    buildMandateCfoIx({
      approver: approver.publicKey,
      company,
      programId: fakeProgramId,
    }),
  );
  tx.partialSign(approver);

  const txBase64 = tx
    .serialize({ requireAllSignatures: false, verifySignatures: false })
    .toString("base64");

  assert.throws(
    () =>
      validateCfoTransaction({
        txBase64,
        relayerPubkey: relayer.publicKey,
        expectedApprover: approver.publicKey,
        expectedCompany: company,
        programId: MANDATE_PROGRAM_ID,
      }),
    /Programa no permitido/,
  );
});

test("rejects transaction with an extra SystemProgram transfer or SPL Token transfer draining the relayer", () => {
  const relayer = Keypair.generate();
  const approver = Keypair.generate();
  const company = Keypair.generate().publicKey;

  // Case A: Extra SystemProgram.transfer from relayer
  const txWithSystemDrain = new Transaction({
    feePayer: relayer.publicKey,
    recentBlockhash: RECENT_BLOCKHASH,
  });
  txWithSystemDrain.add(
    buildMandateCfoIx({
      approver: approver.publicKey,
      company,
    }),
    SystemProgram.transfer({
      fromPubkey: relayer.publicKey,
      toPubkey: approver.publicKey,
      lamports: 1_000_000,
    }),
  );
  txWithSystemDrain.partialSign(approver);

  assert.throws(
    () =>
      validateCfoTransaction({
        txBase64: txWithSystemDrain
          .serialize({ requireAllSignatures: false, verifySignatures: false })
          .toString("base64"),
        relayerPubkey: relayer.publicKey,
        expectedApprover: approver.publicKey,
        expectedCompany: company,
        programId: MANDATE_PROGRAM_ID,
      }),
    /Programa no permitido/,
  );

  // Case B: Extra SPL Token transfer
  const sourceAta = Keypair.generate().publicKey;
  const destAta = Keypair.generate().publicKey;
  const txWithTokenTransfer = new Transaction({
    feePayer: relayer.publicKey,
    recentBlockhash: RECENT_BLOCKHASH,
  });
  txWithTokenTransfer.add(
    buildMandateCfoIx({
      approver: approver.publicKey,
      company,
    }),
    createTransferInstruction(
      sourceAta,
      destAta,
      approver.publicKey,
      1_000_000,
      [],
      TOKEN_PROGRAM_ID,
    ),
  );
  txWithTokenTransfer.partialSign(approver);

  assert.throws(
    () =>
      validateCfoTransaction({
        txBase64: txWithTokenTransfer
          .serialize({ requireAllSignatures: false, verifySignatures: false })
          .toString("base64"),
        relayerPubkey: relayer.publicKey,
        expectedApprover: approver.publicKey,
        expectedCompany: company,
        programId: MANDATE_PROGRAM_ID,
      }),
    /Programa no permitido/,
  );
});

test("rejects transaction when the approver signature is missing", () => {
  const relayer = Keypair.generate();
  const approver = Keypair.generate();
  const company = Keypair.generate().publicKey;

  const tx = new Transaction({
    feePayer: relayer.publicKey,
    recentBlockhash: RECENT_BLOCKHASH,
  });
  tx.add(
    buildMandateCfoIx({
      approver: approver.publicKey,
      company,
    }),
  );

  // Not signed by approver!
  const txBase64 = tx
    .serialize({ requireAllSignatures: false, verifySignatures: false })
    .toString("base64");

  assert.throws(
    () =>
      validateCfoTransaction({
        txBase64,
        relayerPubkey: relayer.publicKey,
        expectedApprover: approver.publicKey,
        expectedCompany: company,
        programId: MANDATE_PROGRAM_ID,
      }),
    /Falta la firma del CFO/,
  );
});

test("rejects transaction signed by a different approver than company.approver on-chain", () => {
  const relayer = Keypair.generate();
  const onchainApprover = Keypair.generate();
  const attackerApprover = Keypair.generate();
  const company = Keypair.generate().publicKey;

  const tx = new Transaction({
    feePayer: relayer.publicKey,
    recentBlockhash: RECENT_BLOCKHASH,
  });
  tx.add(
    buildMandateCfoIx({
      approver: attackerApprover.publicKey,
      company,
    }),
  );
  tx.partialSign(attackerApprover);

  const txBase64 = tx
    .serialize({ requireAllSignatures: false, verifySignatures: false })
    .toString("base64");

  assert.throws(
    () =>
      validateCfoTransaction({
        txBase64,
        relayerPubkey: relayer.publicKey,
        expectedApprover: onchainApprover.publicKey,
        expectedCompany: company,
        programId: MANDATE_PROGRAM_ID,
      }),
    /no coincide con el approver/,
  );
});

test("rejects transaction when feePayer is different from relayer", () => {
  const relayer = Keypair.generate();
  const wrongFeePayer = Keypair.generate();
  const approver = Keypair.generate();
  const company = Keypair.generate().publicKey;

  const tx = new Transaction({
    feePayer: wrongFeePayer.publicKey,
    recentBlockhash: RECENT_BLOCKHASH,
  });
  tx.add(
    buildMandateCfoIx({
      approver: approver.publicKey,
      company,
    }),
  );
  tx.partialSign(approver);

  const txBase64 = tx
    .serialize({ requireAllSignatures: false, verifySignatures: false })
    .toString("base64");

  assert.throws(
    () =>
      validateCfoTransaction({
        txBase64,
        relayerPubkey: relayer.publicKey,
        expectedApprover: approver.publicKey,
        expectedCompany: company,
        programId: MANDATE_PROGRAM_ID,
      }),
    /feePayer de la transacción debe ser el relayer/,
  );
});

test("rejects Mandate instruction whose discriminator is not in the CFO allowlist", () => {
  const relayer = Keypair.generate();
  const approver = Keypair.generate();
  const company = Keypair.generate().publicKey;

  // set_approver discriminator: [139, 202, 200, 122, 109, 173, 219, 116] (admin only)
  const setApproverDisc = Buffer.from([139, 202, 200, 122, 109, 173, 219, 116]);

  const tx = new Transaction({
    feePayer: relayer.publicKey,
    recentBlockhash: RECENT_BLOCKHASH,
  });
  tx.add(
    buildMandateCfoIx({
      discriminator: setApproverDisc,
      approver: approver.publicKey,
      company,
    }),
  );
  tx.partialSign(approver);

  const txBase64 = tx
    .serialize({ requireAllSignatures: false, verifySignatures: false })
    .toString("base64");

  assert.throws(
    () =>
      validateCfoTransaction({
        txBase64,
        relayerPubkey: relayer.publicKey,
        expectedApprover: approver.publicKey,
        expectedCompany: company,
        programId: MANDATE_PROGRAM_ID,
      }),
    /no autorizada para firma del CFO/,
  );
});

test("enforces in-memory rate limiting per client key", () => {
  let clock = 1000;
  const limiter = createInMemoryRateLimiter(2, 10_000, () => clock);

  limiter.check("ip-1");
  limiter.check("ip-1");
  assert.throws(() => limiter.check("ip-1"), /Demasiadas solicitudes/);

  clock += 10_001;
  limiter.check("ip-1");
});
