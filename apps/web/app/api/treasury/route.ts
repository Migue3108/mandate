import { NextResponse } from "next/server";
import { RelayerError } from "@/lib/server/relayer";
import { fetchOnchainTreasury } from "@/lib/server/treasury";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await fetchOnchainTreasury();
    return NextResponse.json(snapshot);
  } catch (err) {
    if (err instanceof RelayerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(
      "treasury fetch failed",
      err instanceof Error ? err.message : "unknown",
    );
    return NextResponse.json(
      { error: "Error al leer tesorería on-chain" },
      { status: 500 },
    );
  }
}
