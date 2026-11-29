import { NextResponse } from "next/server";
import { RelayerError, submitPaymentTx, verifyAgentAuth } from "@/lib/server/relayer";
import { invalidateTreasuryCache } from "@/lib/server/treasury";

const MAX_TX_BASE64_LENGTH = 2048;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    verifyAgentAuth(request);
    const body: unknown = await request.json();
    const tx = body && typeof body === "object" ? (body as { tx?: unknown }).tx : undefined;
    // A Solana tx is <= 1232 raw bytes (~1644 base64 chars).
    if (typeof tx !== "string" || tx.length === 0 || tx.length > MAX_TX_BASE64_LENGTH) {
      throw new RelayerError(400, "tx requerida");
    }
    try {
      return NextResponse.json(await submitPaymentTx(tx));
    } finally {
      // Also on failure: the tx may have landed even if confirmation errored.
      invalidateTreasuryCache();
    }
  } catch (err) {
    if (err instanceof RelayerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
    }
    console.error("submit failed", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Error interno del relayer" }, { status: 500 });
  }
}