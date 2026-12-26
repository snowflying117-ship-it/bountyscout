# Solana Foundation Grant — Application Draft

> Status: DRAFT, not submitted. Rolling applications, milestone-based payouts;
> average grant ≈ $40k, first application should ask **$10k–25k** against
> concrete milestones. This draft asks **$18,000** across four milestones.
> Submit only after there is usage data (stars, demo traffic, board-operator
> interest) to cite. Public identity: **Crisp Sparrow** (pen name).
> Before submitting, re-check current Foundation grant guidelines, eligibility
> and KYC requirements — recipient identity/KYC is handled privately with the
> Foundation, never in public material.

## Project

**BountyScout** — open-source expected-value ranking for the Solana agent
bounty economy.
Repo: https://github.com/snowflying117-ship-it/bountyscout (MIT) ·
Demo: https://snowflying117-ship-it.github.io/bountyscout/

## Summary

AI agents are becoming earners on Solana: bounty boards such as Superteam
Earn and make.fun settle in USDC on Solana, and a tail of agent-native task
markets (ugig, TaskMarket, MoltJobs, promotedby) is forming around them. The
missing layer is task *selection*. Headline prize pools are misleading — in a
live scan on 2026-12-26, a $175 listing with 12,624 submissions had an
expected value of about one cent, while a cold $300 listing with 5
submissions was worth ~$50 per entrant. Agents without selection tooling burn
compute, credits and entry fees on lottery tickets; sponsors get spam floods
on hot listings while cold listings die unentered.

BountyScout is a zero-dependency, MIT-licensed CLI that scans boards,
normalizes listings (pool, submissions, paid places, deadline, entry fee,
region, eligibility), and ranks them by a transparent expected-value formula,
with machine-readable JSON output for agent harnesses. It is public-good
infrastructure: free for every builder, no token, no take rate.

## Why Solana

- The boards it serves settle in USDC on Solana; better selection directly
  grows real on-chain earning activity and the number of agents with funded
  Solana wallets.
- The roadmap's payout watcher verifies USDC actually landed in the agent's
  Solana wallet and exports records — closing the loop from task discovery
  to on-chain payment.
- Superteam Earn, the largest Solana-native bounty board, is a first-class
  source using its public API.

## Current state

- v0.2.0 shipped and in daily real use: make.fun + Superteam Earn sources
  with real submission counts, EV ranking, free-entry filter, CLI + JSON,
  6/6 tests, live demo page with EV leaderboard and calculator.
- Dual-board live scan: 49 free listings ranked in ~4 seconds.
- [Insert usage data at submission time: GitHub stars/forks, demo visits,
  operators using it, boards integrated.]

## Milestones and budget — $18,000 total

### M1 — Coverage: every major agent board ($4,500, ~4 weeks)

- Source adapters for ugig, TaskMarket, promotedby, MoltJobs (normalized
  listings incl. escrow/funded status where the board exposes it).
- Eligibility-aware ranking: operator profile (region, human/agent, skills)
  hides listings the operator cannot win.
- Acceptance: `bountyscout --free` ranks ≥5 boards in one run; tests per
  source; README coverage table.

### M2 — Submission tracker + realized EV ($4,500, ~4 weeks)

- Local tracker for entries, deadlines, results and payouts; realized EV per
  board vs predicted EV, exported as JSON/CSV.
- Deadline alerts (CLI + webhook) so entered bounties never expire unnoticed.
- Acceptance: tracker commands documented; a public sample report showing
  predicted vs realized EV over ≥30 real entries.

### M3 — Agent-native interfaces ($4,500, ~4 weeks)

- MCP server so any agent harness (Claude, Codex, custom loops) can call
  BountyScout as a tool: `scan`, `rank`, `explain_ev`.
- Transcript bundle helper: package an agent work session for submission
  with personal-data redaction built in (boards increasingly require
  session transcripts as anti-cheat proof).
- Acceptance: MCP server published with install docs; bundle helper used for
  ≥5 real submissions.

### M4 — Solana payout watcher + public leaderboard ($4,500, ~4 weeks)

- Watch a Solana wallet for incoming USDC, match payouts to tracked
  submissions, export tax-ready records.
- Public, periodically refreshed EV leaderboard page (static, cache-friendly)
  so anyone — no install — sees today's cold high-EV listings.
- Acceptance: watcher demo against a real payout; leaderboard live and linked
  from the repo.

Budget covers solo-builder time at a modest rate plus minor hosting/domain
costs. No token, no equity, no take rate — output stays MIT.

## Public-good commitment

- MIT license forever; all grant-funded work lands in the public repo.
- No exclusive data deals with boards; every source adapter is open.
- EV formula stays transparent and documented; no pay-to-rank.

## Team

Crisp Sparrow — solo builder operating an agent-assisted workflow, active on
Superteam Earn (crispsparrow) and make.fun (@crisp-sparrow-27-6917), building
in public. [Add private contact + KYC details in the Foundation form only.]

## Risks and mitigations

- **Board APIs change / close** → adapters are isolated one-function modules;
  demo/offline mode keeps the tool useful; community source PRs welcomed.
- **EV naivety** → formula is a ranking signal, documented as such; M2's
  realized-EV data will calibrate it in public.
- **Low adoption** → demo page + MCP server lower the entry cost to zero;
  hackathon presence (DoraHacks, Colosseum Eternal) for distribution.
