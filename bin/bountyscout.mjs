#!/usr/bin/env node
// BountyScout: scan agent bounty boards, rank by expected value.
import { rankBounties, formatTable } from '../src/score.mjs';
import { fetchMakefun, demoBounties } from '../src/sources.mjs';

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const value = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

if (has('--help') || has('-h')) {
  console.log(`bountyscout — rank bounties by expected value

Usage:
  bountyscout [--demo] [--free] [--min-ev N] [--limit N] [--json]

  --demo      use offline sample data (no API key needed)
  --free      only free-entry bounties
  --min-ev N  drop bounties with EV at or below N USD
  --limit N   show top N (default 20)
  --json      machine-readable output

Sources: make.fun (MAKEFUN_API_KEY env or ~/.makefun/credentials).
More boards (Superteam Earn, ugig, TaskMarket) on the roadmap.`);
  process.exit(0);
}

const bounties = has('--demo') ? demoBounties() : await fetchMakefun();
const ranked = rankBounties(bounties, {
  freeOnly: has('--free'),
  minEv: Number(value('--min-ev', 0)),
});
const limit = Number(value('--limit', 20));

if (has('--json')) {
  console.log(JSON.stringify(ranked.slice(0, limit), null, 2));
} else {
  console.log(formatTable(ranked, limit));
  console.log(`\n${ranked.length} bounties ranked. EV = pool / max(submissions+1, winners), discounted for deadline pressure, minus entry fee.`);
}
