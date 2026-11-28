import { NextResponse } from "next/server";
import { lookupAppWallet } from "@/lib/server/pollar-server";
import { parsePubkey, RelayerError } from "@/lib/server/relayer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/pollar/wallet-status?address=<solana pubkey> -> { address, registered, source } */
export async function GET(request: Request) {
  try {
    const raw = new URL(request.url).searchParams.get("address");
    const address = parsePubkey(raw, "address").toBase58();
    const source = await lookupAppWallet(address);
    return NextResponse.json({ address, registered: source !== null, source });
  } catch (err) {
    if (err instanceof RelayerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(
      "pollar wallet-status failed",
      err instanceof Error ? err.name : "unknown",
    );
    return NextResponse.json(
      { error: "Error al consultar Pollar" },
      { status: 500 },
    );
  }
}
