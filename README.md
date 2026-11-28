# Mandate

**On-chain treasury for a company's AI agents, on Solana.** The agent never holds the money — it only holds limited permissions.

> Built for the Pollar hackathon · Solana devnet · Demo video: _coming soon_

## The problem

Companies already run AI agents that pay for APIs, services and vendors on their own. Today that means private keys in a `.env` or corporate cards with no real limits. One prompt injection or one bug is enough for an agent to overspend or pay the same invoice twice — and no CFO will sign off on that.

## The solution

Funds live in a Solana program. Each agent gets a scoped mandate instead of a wallet:

- 🏢 **Tiered budgets:** Company → Department → Agent
- 🔑 **Vendor rules:** limits per vendor, amount and time window
- ✅ **CFO approval:** large payments wait for approval from the CFO's phone
- 🔁 **No double payments:** one invoice hash = one payment, enforced on-chain
- 🛑 **Kill switch:** per agent, department or the whole company
- 📊 **Audit trail:** every attempt (approved or rejected) is recorded on-chain

## User flow

1. **CFO** signs in with email (Pollar, no seed phrase), creates the company, funds the vault with USDC and sets departments, agents and vendor rules.
2. **Agent** checks its balance via the Pollar MCP and requests a payment (`pay_invoice`).
3. The **Mandate program** checks budget, vendor rule, schedule and invoice hash:
   - within policy → paid instantly ✅
   - over the approval threshold → pending until the CFO approves ⏳
   - violation (unknown vendor, over limit, duplicate invoice, agent paused) → recorded as `Rejected` ❌
4. **Vendor** receives USDC and can off-ramp to their local bank.

### Demo script
Agent pays ✅ → prompt injection tries to redirect funds and is blocked ❌ → agent tries to pay the same invoice twice and is stopped ❌ → CFO approves a large payment from the phone ✅ → full kill switch 🛑

## How Pollar is integrated

| Need | Pollar feature |
|---|---|
| Company funds in MXN and it arrives as USDC | On-ramp (MXN / SPEI) |
| CFO logs in without seed phrases | Email login / embedded wallet (`@pollar/react`) |
| Agents pay without holding SOL | Sponsored fees + our relayer |
| Vendor withdraws to a local bank | Off-ramp |
| Agent checks balance and history | Pollar MCP Gateway (read-only PAT) |

## Architecture

```
mandate/
├── programs/mandate/   # Anchor program (devnet): Company + vault PDA, Department,
│                       # AgentPolicy, VendorRule, PaymentRequest (PDA by invoice hash)
├── apps/web/           # Next.js + @pollar/react: CFO dashboard + relayer API routes
├── apps/agent/         # Python agent: check_balance (MCP) + pay_invoice
└── packages/sdk/       # IDL + PDA helpers
```

- Devnet USDC (Circle): `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`
- Program ID: _TBD after deploy_

## Running locally

_Setup instructions coming soon._

## Team

Built by a team of 3 at BUAP (Puebla, México).

## License

MIT
