#!/usr/bin/env node
// BountyScout: scan agent bounty boards, rank by expected value.
import { rankBounties, formatTable } from '../src/score.mjs';
import { fetchMakefun, fetchSuperteam, demoBounties } from '../src/sources.mjs';

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const value = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

if (has('--help') || has('-h')) {
  console.log(`bountyscout — rank bounties by expected value

Usage:
  bountyscout [--demo] [--source all|makefun|superteam] [--free]
              [--min-ev N] [--limit N] [--json] [--no-details]

  --demo          use offline sample data (no API key needed)
  --source NAME   boards to scan (default all; a board that fails is
                  reported on stderr and skipped)
  --free          only free-entry bounties
  --min-ev N      drop bounties with EV at or below N USD
  --limit N       show top N (default 20)
  --json          machine-readable output
  --no-details    skip per-listing detail fetches (submission counts on
                  make.fun, paid places / region on Superteam)

Sources: make.fun (MAKEFUN_API_KEY env or ~/.makefun/credentials),
Superteam Earn (public API, no key). More boards on the roadmap.`);
  process.exit(0);
}

async function collect() {
  if (has('--demo')) return demoBounties();
  const source = value('--source', 'all');
  const details = !has('--no-details');
  const jobs = [];
  if (source === 'all' || source === 'makefun') jobs.push(['make.fun', fetchMakefun({ details })]);
  if (source === 'all' || source === 'superteam') jobs.push(['superteam', fetchSuperteam({ details })]);
  if (!jobs.length) throw new Error(`unknown --source ${source} (use all|makefun|superteam)`);
  const settled = await Promise.allSettled(jobs.map(([, p]) => p));
  const bounties = [];
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') bounties.push(...r.value);
    else console.error(`warning: ${jobs[i][0]} scan failed: ${r.reason.message}`);
  });
  if (!bounties.length) throw new Error('every source failed; try --demo');
  return bounties;
}

const bounties = await collect();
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
