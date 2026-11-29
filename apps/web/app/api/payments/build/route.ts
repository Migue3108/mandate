import { NextResponse } from "next/server";
import {
  RelayerError,
  buildPaymentTx,
  parsePubkey,
  usdcToBaseUnits,
  verifyAgentAuth,
} from "@/lib/server/relayer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    verifyAgentAuth(request);
    const body = (await request.json()) as Record<string, unknown>;
    const invoiceId = body.invoice_id;
    if (typeof invoiceId !== "string" || invoiceId.length === 0 || invoiceId.length > 200) {
      throw new RelayerError(400, "invoice_id inválido");
    }
    const tx = await buildPaymentTx({
      agent: parsePubkey(body.agent, "agent"),
      invoiceId,
      vendor: parsePubkey(body.vendor, "vendor"),
      amount: usdcToBaseUnits(body.amount),
    });
    return NextResponse.json({ tx });
  } catch (err) {
    return errorResponse(err);
  }
}

function errorResponse(err: unknown) {
  if (err instanceof RelayerError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof SyntaxError) {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }
  console.error("build failed", err instanceof Error ? err.message : "unknown");
  return NextResponse.json({ error: "Error interno del relayer" }, { status: 500 });
}