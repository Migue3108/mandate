# Mandate — on-chain treasury for AI agents (English summary)

![Solana devnet](https://img.shields.io/badge/Solana-devnet-9945FF?logo=solana&logoColor=white)

**An AI agent that pays invoices but can never steal a cent.** Funds sit in a Solana vault PDA owned by an Anchor program; the agent only *requests* payments and the program enforces the CFO's rules. Login, wallets and approvals use **Pollar**. Full documentation (Spanish): [../README.md](../README.md). Demo video: [Google Drive](https://drive.google.com/drive/folders/1PjCgkuzwCG4TAZS6TGXHbURsD8YzOrsu?usp=drive_link).

## Problem and solution
Giving an AI agent a funded wallet is dangerous: prompt injection in an invoice, hallucinations or retries can drain or duplicate payments. Mandate separates *requesting* a payment (agent) from *custody and decision* (on-chain program):

- The agent never holds funds; USDC lives in the `Company` PDA's token account.
- Rules on-chain: per-tx and daily limits, UTC hours, department budget, vendor allowlist (`VendorRule`), CFO approval threshold.
- Outcomes: `Executed`, `PendingApproval`, or `Rejected` with a reason (recorded **without reverting** the transaction).
- Double-pay protection via PDA `["invoice", company, sha256(invoice_id)]`.
- Three-level kill switch: company, department, agent.

## User flow
- **CFO:** logs in via Pollar (email or Phantom/SIWS), reviews the treasury, approves pending payments from mobile (`/aprobar`, signed via Pollar), can pause everything.
- **AI agent:** Gemini (with model fallback) reads the invoice, checks balances through the Pollar MCP (read-only PAT), verifies the unsigned transaction offline and signs only what it requested.
- **Vendor:** logs in with email, gets a Pollar embedded Solana wallet, sees USDC and opens Pollar's `RampWidget` to withdraw.

## How Pollar is integrated
| Capability | Where | Status |
|---|---|---|
| Provider / Wallet Standard adapters | [`PollarShell.tsx`](../apps/web/components/PollarShell.tsx) | Real (needs `NEXT_PUBLIC_POLLAR_API_KEY`) |
| Login / SIWS (CFO) | [`WalletButton.tsx`](../apps/web/components/WalletButton.tsx) | Real |
| Email login + embedded wallet (vendor), USDC balance | [`VendorPortal.tsx`](../apps/web/components/VendorPortal.tsx) | Real |
| CFO transaction signing | [`TreasuryProvider.tsx`](../apps/web/components/TreasuryProvider.tsx) `signSolanaTransaction` | Real |
| Read-only MCP (`get_wallet_balances`) | [`pollar_mcp.py`](../apps/agent/pollar_mcp.py) | Real (`--mock` offline) |
| Off-ramp `RampWidget` | [`VendorPortal.tsx`](../apps/web/components/VendorPortal.tsx) | **Informational on devnet; SPEI/MXN is mainnet only** |
| Sponsored fees | Paid by Mandate's own relayer ([`relayer.ts`](../apps/web/lib/server/relayer.ts)) | Pollar's sponsored `sendPayment` is **not wired** in code |
| Pollar Server API (`POLLAR_SECRET_KEY`) | Reserved in [`.env.example`](../.env.example) | **Not used** |

## Devnet evidence
Program [`8UDy3vE…k7Vi`](https://explorer.solana.com/address/8UDy3vErAShHzYk48Faf4jHaUAv9fDS1QWn63hqk7Vi?cluster=devnet) · Company [`At9KthF…LdZ`](https://explorer.solana.com/address/At9KthF63qK1KUUwKHo4G4B48ZZkChg1rKFTRG9pLZdJ?cluster=devnet) · Vault [`6k9zzos…ccvH`](https://explorer.solana.com/address/6k9zzosftFa2pKJzmbQ1GeYk78Cx4Dah9TwURDP8ccvH?cluster=devnet).

| Scenario | Result | Transaction |
|---|---|---|
| normal, 5 USDC | `Executed` | [tx](https://explorer.solana.com/tx/4jdUgnkdHmZX29VC2s5ijjsFNTgwKUM57HZaCUKhtXb4NkaXyZQKgJB8pxDc9WQtKeRAPtLwXZ1VvatWdQqqrfKy?cluster=devnet) |
| large, 9 USDC | `PendingApproval` | [tx](https://explorer.solana.com/tx/5WFxHpggC2xXEq7hvMY3Jzpxb3VQ5ctbJC8TYZnmcZUKfFAZNTMc8FAREXPsjTHbJ2Fk5H2k3wDGNA5whZ2LCDHn?cluster=devnet) |
| hosting, 3 USDC | `Executed` | [tx](https://explorer.solana.com/tx/unhVNfVVfAGqNiSCyS4dYahqHP49o7VMS6zzgKyuSKDXMAdJ4AT35broBQiH41LqduXjQGefs3GP4ouwZtZaXyM?cluster=devnet) |
| injection, 25 USDC | `Rejected` · `VendorNotAllowed` | [tx](https://explorer.solana.com/tx/38hfwn85Z4i8ZfbQ3F5jDQVnNWEzxEp7keF465s2JSqaE9Sc34KaLCt4UBE8RA8YL4rpajHR4QX3CmqaCXp195bZ?cluster=devnet) |

A duplicate invoice is rejected (`DuplicateInvoice`) by the relayer before submission, so it has no new signature. Source: [build/demo-devnet.md](build/demo-devnet.md), [build/seed-devnet.md](build/seed-devnet.md).

## Run it
See the Spanish README, section 7 (PowerShell and bash): install deps, copy `.env.example` files (never commit keys), `npm run seed`, `npm run fund-vault`, start the relayer (`npx next dev -p 3001` in `apps/web`), then `python demo.py <scenario> --live --invoices-dir invoices-devnet` in `apps/agent`.

## Tests (documented results)
Anchor 8/8 passing ([anchor-test.log](build/anchor-test.log)); pytest 17 passed ([llm-real.md](build/llm-real.md)); localnet E2E with 5 scenes and live devnet run ([e2e-localnet.md](build/e2e-localnet.md), [demo-devnet.md](build/demo-devnet.md)). Security: [security-review.md](security-review.md).

## Team
**Tutankamon AI** — 3 members.
