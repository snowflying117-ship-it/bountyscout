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
// Repeatable / comma-separated flag, e.g. --region Ukraine --region Malaysia,Global
const values = (flag) =>
  args.flatMap((a, i) =>
    a === flag && args[i + 1] ? args[i + 1].split(',').map((v) => v.trim()).filter(Boolean) : []
  );

if (has('--help') || has('-h')) {
  console.log(`bountyscout — rank bounties by expected value

Usage:
  bountyscout [--demo] [--source all|makefun|superteam] [--free]
              [--min-ev N] [--min-days N] [--min-winners N]
              [--limit N] [--json]
              [--no-details] [--region NAME]... [--all-regions]

  --demo          use offline sample data (no API key needed)
  --source NAME   boards to scan (default all; a board that fails is
                  reported on stderr and skipped)
  --free          only free-entry bounties
  --min-ev N      drop bounties with EV at or below N USD
  --min-days N    drop bounties closing in under N days (content
                  bounties need time to write and gather views)
  --min-winners N drop bounties paying fewer than N places
                  (unknown places pass; winner-take-all is a lottery)
  --limit N       show top N (default 20)
  --json          machine-readable output
  --no-details    skip per-listing detail fetches (submission counts on
                  make.fun, paid places / region on Superteam)
  --region NAME   also show listings locked to NAME (repeatable or
                  comma-separated; by default only Global / region-less
                  listings rank, region-locked ones are hidden)
  --all-regions   disable region filtering, show every listing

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
const regions = has('--all-regions') ? null : values('--region');
const rankOpts = {
  freeOnly: has('--free'),
  minEv: Number(value('--min-ev', 0)),
  minHoursLeft: Number(value('--min-days', 0)) * 24,
  minWinners: Number(value('--min-winners', 0)),
};
const ranked = rankBounties(bounties, { ...rankOpts, regions });
const hiddenByRegion =
  regions === null ? 0 : rankBounties(bounties, { ...rankOpts, regions: null }).length - ranked.length;
const limit = Number(value('--limit', 20));

if (has('--json')) {
  console.log(JSON.stringify(ranked.slice(0, limit), null, 2));
} else {
  console.log(formatTable(ranked, limit));
  console.log(`\n${ranked.length} bounties ranked. EV = pool / max(submissions+1, winners), discounted for deadline pressure, minus entry fee.`);
  if (hiddenByRegion > 0) {
    console.log(
      `${hiddenByRegion} region-locked ${hiddenByRegion === 1 ? 'listing' : 'listings'} hidden; ` +
        'pass --region <your region> to include yours, or --all-regions to show all.'
    );
  }
}
