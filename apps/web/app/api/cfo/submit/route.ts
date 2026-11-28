import { NextResponse } from "next/server";
import {
  CfoValidationError,
  MAX_CFO_TX_BASE64_LENGTH,
  createInMemoryRateLimiter,
} from "@/lib/server/cfo-tx-validator";
import { RelayerError } from "@/lib/server/relayer";
import { invalidateTreasuryCache, submitCfoTx } from "@/lib/server/treasury";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const cfoSubmitRateLimiter = createInMemoryRateLimiter(15, 60_000);

function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "local-cfo";
}

export async function POST(request: Request) {
  try {
    cfoSubmitRateLimiter.check(getClientKey(request));

    const body: unknown = await request.json();
    const tx =
      body && typeof body === "object"
        ? (body as { tx?: unknown }).tx
        : undefined;

    if (
      typeof tx !== "string" ||
      tx.trim().length === 0 ||
      tx.length > MAX_CFO_TX_BASE64_LENGTH
    ) {
      throw new RelayerError(400, "Transacción firmada requerida");
    }

    try {
      const result = await submitCfoTx(tx);
      return NextResponse.json(result);
    } finally {
      invalidateTreasuryCache();
    }
  } catch (err) {
    if (err instanceof CfoValidationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof RelayerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof SyntaxError) {
      return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
    }
    console.error("cfo/submit failed");
    return NextResponse.json(
      { error: "No se pudo procesar la firma del CFO" },
      { status: 500 },
    );
  }
}
