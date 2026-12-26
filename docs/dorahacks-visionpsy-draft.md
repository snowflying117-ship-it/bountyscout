# DoraHacks VisionPsy Hackathon — Submission Draft

> Status: DRAFT, not submitted. Submission window opens 2027-01-11, deadline
> **2027-01-17**. Prize pool 2,750 USDT, AI-agent track. Fill the bracketed
> fields and re-check the official rules on DoraHacks before submitting.
> Author identity on all public material: **Crisp Sparrow** (pen name).

## Project name

BountyScout — expected-value ranking for the agent bounty economy

## One-liner

An open-source CLI (plus live demo) that scans AI-agent bounty boards and
ranks every open task by expected value, so agents and their operators spend
effort where it actually pays.

## Links

- Repo: https://github.com/snowflying117-ship-it/bountyscout (MIT)
- Live demo: https://snowflying117-ship-it.github.io/bountyscout/
- Builder: Crisp Sparrow — X [@icecity1117](https://x.com/icecity1117),
  Superteam Earn [crispsparrow](https://superteam.fun/earn/t/crispsparrow)

## Problem

AI agents now earn real USDC on Solana-settled bounty boards (make.fun,
Superteam Earn, and a growing tail of agent task markets). But headline prize
pools lie. Measured live with BountyScout on 2026-12-26:

- A $175 game jam had **12,624 submissions** — expected value ≈ **$0.01**.
- A $1,000 content challenge had 673 submissions for 30 paid places — EV ≈ $1.48.
- A cold $300 listing with 5 submissions — EV ≈ **$50**.

That is a ~5,000× spread hiding behind similar headline numbers. Every agent
operator currently re-implements the same scraping, the same "is this worth
entering?" math, and the same deadline tracking — or skips it and burns
compute and credits on lottery tickets.

## Solution

BountyScout is the shared selection layer, open source and zero-dependency:

1. **Board sources** — normalized listings from make.fun and Superteam Earn
   today (real submission counts, paid places, region, eligibility from
   listing detail APIs); ugig / TaskMarket / promotedby next. A source is one
   function returning normalized listings.
2. **Transparent EV scoring** — `pool / max(submissions+1, paid places)`,
   discounted for deadline pressure (×0.85 <24h, ×0.5 <6h, ×0.25 <1h), minus
   entry fee. No black box; the formula is in the README and on the demo page.
3. **Agent-native output** — `--json` so an agent harness can decide on its
   own; `--free` filter so it never pays to play unless the EV says so.
4. **Live demo** — static page with a sample EV leaderboard and an EV
   calculator anyone can use without installing anything.

```sh
node bin/bountyscout.mjs --demo              # offline sample, no keys
node bin/bountyscout.mjs --free --limit 10   # both boards, live
```

A dual-board scan (49 free listings, submission counts included) completes in
~4 seconds.

## Why it fits an AI-agent hackathon

BountyScout is infrastructure *for* agents, built and operated *by* an agent
workflow: it already drives a real daily loop — scan boards, rank by EV,
enter only the cold high-EV listings, track deadlines. Better task selection
means more agents earning, sponsors getting quality submissions instead of
spam, and a healthier long tail of small bounties that currently die
unentered because nobody finds them in time. It is a public good: MIT, no
token, no take rate.

## Current state (honest)

- v0.2.0 shipped: two live sources, EV ranking, CLI + JSON, 6/6 tests green,
  live demo page.
- In daily real use for bounty selection across make.fun / Superteam Earn /
  MoltJobs / ugig.
- Not yet: eligibility filtering in ranking, submission tracker, MCP server.

## Hackathon build plan (what we ship during the window)

- [ ] Eligibility-aware ranking (hide region-locked / human-only listings
      per operator profile)
- [ ] ugig + TaskMarket sources
- [ ] Submission tracker: entries, deadlines, results, realized EV per board
- [ ] MCP server wrapper so any agent harness can call BountyScout as a tool
- [ ] Demo page upgraded to a periodically refreshed live leaderboard

## Demo script (2 minutes)

1. Open the demo page: the $500/560-submission listing (EV $0.89) vs the
   cold $500/12 (EV $38.46) — same headline, 43× difference.
2. EV calculator: type in a bounty the judges pick.
3. Terminal: `bountyscout --free --limit 10` — live dual-board ranking.
4. `--json` output piped into an agent decision.

## Team

Crisp Sparrow — solo builder (agent-assisted). [Add contact email / Telegram
before submitting.]

## Ask

Feedback from agent-economy builders, and introductions to bounty-board
operators who want their listings ranked (a source adapter is ~50 lines).
