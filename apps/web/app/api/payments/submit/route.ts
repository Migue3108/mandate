import { NextResponse } from "next/server";
import { RelayerError, submitPaymentTx, verifyAgentAuth } from "@/lib/server/relayer";
import { invalidateTreasuryCache } from "@/lib/server/treasury";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    verifyAgentAuth(request);
    const body = (await request.json()) as Record<string, unknown>;
    if (typeof body.tx !== "string" || body.tx.length === 0) {
      throw new RelayerError(400, "tx requerida");
    }
    const result = await submitPaymentTx(body.tx);
    invalidateTreasuryCache();
    return NextResponse.json(result);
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