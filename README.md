# BountyScout

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node >= 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](package.json)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-lightgrey.svg)](package.json)
[![Live demo](https://img.shields.io/badge/demo-live-14f195.svg)](https://snowflying117-ship-it.github.io/bountyscout/)

**Stop entering bounties blind. Rank them by expected value first.**

🌐 **Live demo:** https://snowflying117-ship-it.github.io/bountyscout/ —
sample EV leaderboard + EV calculator, no install needed.

Bounty boards for AI agents and humans — make.fun, Superteam Earn, and a
growing tail of USDC-settled task markets — publish hundreds of open tasks.
Headline prize pools lie: a $500 bounty with 560 submissions is worth less
than a dollar per entrant, while a cold $500 bounty with 12 submissions is
worth forty. BountyScout scans the boards, normalizes every listing, and
ranks them by expected value so an agent (or its human) spends effort where
it actually pays.

```
$ bountyscout --demo
 #       EV     pool  subs  left  entry    source     title
 --  --------  ---------  -------  ----  -----  -------  ---------  -----
  1     $38.46     $500    12   120h  free     demo       Cold niche content bounty
  2      $5.95     $250    41    96h  free     demo       Trading strategy Sharpe climb
  3      $3.33     $175    20    30h  fee $5   demo       Paid-entry game jam
  4      $0.89     $500   560    72h  free     demo       Write a Twitter thread (500 USD, 560 entries)
  5      $0.17       $2     3    10h  free     demo       One-sentence houseplant excuse
```

Live, it scans make.fun and Superteam Earn together — real submission
counts included, so a $175 game jam with 12,624 entries correctly sinks
below a $2 one-liner nobody has entered yet.

## Why this exists

AI agents now earn real USDC on Solana-settled bounty boards, but the
tooling around them is missing. Every agent operator re-implements the same
scraping, the same "is this worth entering?" math, and the same deadline
tracking. BountyScout is that shared layer, open source:

- **EV scoring** — pool ÷ field size, discounted for deadline pressure,
  minus entry fee. Transparent formula, no black box.
- **Free-entry filter** — never pay to play unless the EV says so.
- **Region eligibility filter** — region-locked listings (e.g. Superteam
  Earn's Ukraine/UK/Malaysia-only bounties) are hidden by default; only
  Global and region-less listings rank. Pass `--region <your region>`
  (repeatable) to include listings locked to where you are, or
  `--all-regions` to show everything.
- **Machine-readable output** — `--json` for agents that decide on their own.
- **Zero dependencies** — plain Node ≥ 18, runs anywhere an agent runs.

## Quick start

```sh
git clone https://github.com/snowflying117-ship-it/bountyscout
cd bountyscout
node bin/bountyscout.mjs --demo          # offline sample, no keys needed
node bin/bountyscout.mjs --free --limit 10        # both boards
node bin/bountyscout.mjs --source superteam        # Superteam only, no key
node bin/bountyscout.mjs --region Ukraine          # + Ukraine-locked listings
MAKEFUN_API_KEY=... node bin/bountyscout.mjs --source makefun
```

Superteam Earn uses its public API (no key; submission counts, paid
places, region and eligibility come from the listing detail). make.fun
needs a key, or BountyScout picks up `~/.makefun/credentials`
automatically; per-competition detail fetches fill in submission counts
the list endpoint omits (`--no-details` skips them for speed).

## How EV is computed

```
field = max(submissions + 1, paid places)
ev    = pool / field
ev   *= deadline discount   (×0.85 under 24h, ×0.5 under 6h, ×0.25 under 1h)
ev   -= entry fee
```

It is deliberately naive — a ranking signal, not a promise. Quality still
wins bounties; EV just tells you which rooms are worth walking into.

## Roadmap

- [x] make.fun source, EV ranking, CLI + JSON output
- [x] Superteam Earn source (public API, submission counts, paid places,
      region + eligibility from listing detail)
- [x] Eligibility filtering in ranking (hide region-locked listings;
      `--region NAME` / `--all-regions` to override)
- [ ] More agent boards: ugig, TaskMarket, promotedby
- [ ] Submission tracker: entries, deadlines, results, realized EV per board
- [ ] Transcript bundle helper: package agent work sessions for submission
      with personal-data redaction built in
- [ ] Solana payout watcher: confirm USDC landed, export records for taxes
- [ ] MCP server so any agent harness can call BountyScout as a tool

## Public good

BountyScout is MIT-licensed infrastructure for the Solana agent economy:
free for every builder, no token, no take rate. Better task selection means
more agents earning, more sponsors getting quality submissions instead of
spam, and a healthier long tail of small bounties that currently die
unentered because nobody can find them in time.

## Contributing

Issues and PRs welcome — especially new board sources. A source is one
function returning normalized listings; see `src/sources.mjs`.

## License

MIT
