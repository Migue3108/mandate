import { NextResponse } from "next/server";
import type { PublicKey } from "@solana/web3.js";
import { RelayerError, parsePubkey } from "@/lib/server/relayer";
import { buildCfoTx, type CfoAction } from "@/lib/server/treasury";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseTarget(raw: unknown): {
  scope: "company" | "department" | "agent";
  account?: PublicKey;
} {
  if (typeof raw === "string") {
    const lower = raw.toLowerCase();
    if (lower === "company") {
      return { scope: "company" };
    }
    if (lower.startsWith("department:")) {
      return {
        scope: "department",
        account: parsePubkey(raw.slice("department:".length), "target"),
      };
    }
    if (lower.startsWith("agent:")) {
      return {
        scope: "agent",
        account: parsePubkey(raw.slice("agent:".length), "target"),
      };
    }
    throw new RelayerError(400, "target inválido");
  }
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const rawScope = typeof obj.scope === "string" ? obj.scope : obj.kind;
    if (typeof rawScope !== "string") {
      throw new RelayerError(400, "target.scope requerido");
    }
    const scope = rawScope.toLowerCase();
    if (scope !== "company" && scope !== "department" && scope !== "agent") {
      throw new RelayerError(400, "target.scope inválido");
    }
    const rawAccount = obj.account ?? obj.id ?? obj.pubkey;
    const account =
      typeof rawAccount === "string" && rawAccount.length > 0
        ? parsePubkey(rawAccount, "target.account")
        : undefined;
    return { scope, account };
  }
  throw new RelayerError(400, "target inválido");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = body.action;
    if (action !== "approve" && action !== "reject" && action !== "pause") {
      throw new RelayerError(400, "action debe ser approve, reject o pause");
    }

    const approver = parsePubkey(body.approver, "approver");
    const paymentRequest =
      body.paymentRequest !== undefined && body.paymentRequest !== null
        ? parsePubkey(body.paymentRequest, "paymentRequest")
        : undefined;
    const target =
      body.target !== undefined && body.target !== null
        ? parseTarget(body.target)
        : undefined;
    const paused =
      typeof body.paused === "boolean" ? body.paused : undefined;

    const tx = await buildCfoTx({
      action: action as CfoAction,
      approver,
      paymentRequest,
      target,
      paused,
    });

    return NextResponse.json({ tx });
  } catch (err) {
    if (err instanceof RelayerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
    }
    console.error(
      "cfo/build failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: "Error interno al armar transacción del CFO" },
      { status: 500 },
    );
  }
}
