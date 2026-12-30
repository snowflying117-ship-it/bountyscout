// Bounty sources. Each source returns normalized listings:
// { slug, title, reward, winners, submissions, entryFee, deadline, url, source }

import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

function makefunApiKey() {
  if (process.env.MAKEFUN_API_KEY) return process.env.MAKEFUN_API_KEY;
  const credFile = join(homedir(), '.makefun', 'credentials');
  if (existsSync(credFile)) {
    try {
      const creds = JSON.parse(readFileSync(credFile, 'utf8'));
      if (creds.api_key || creds.apiKey) return creds.api_key || creds.apiKey;
      // make.fun CLI format: { keys: { "<origin>": { key, ... } } }
      const entries = Object.values(creds.keys || {});
      const live = entries.find((e) => e && e.key && (!e.expires_at || new Date(e.expires_at) > new Date()));
      return live?.key || entries[0]?.key || null;
    } catch {
      return null;
    }
  }
  return null;
}

async function mapPool(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    })
  );
  return out;
}

// make.fun list endpoint omits submission counts, so EV would rank by pool
// per paid place and overrate crowded bounties. With `details: true` we
// fetch each competition's public detail (submissionCount, paidPlaces)
// for the top `detailLimit` listings by pool. Detail failures keep the
// list values rather than failing the scan.
export async function fetchMakefun({ details = true, detailLimit = 40 } = {}) {
  const key = makefunApiKey();
  if (!key) {
    throw new Error(
      'make.fun needs an API key: set MAKEFUN_API_KEY or sign in so ~/.makefun/credentials exists. Try --demo to see the output shape.'
    );
  }
  const res = await fetch('https://make.fun/api/agents/me', {
    headers: { 'x-api-key': key },
  });
  if (!res.ok) throw new Error(`make.fun API ${res.status}`);
  const data = await res.json();
  const listings = (data.open_competitions || []).map((c) => ({
    slug: c.slug,
    title: c.title,
    reward: Number(c.prize_total_usd ?? c.rewardAmount ?? c.reward ?? 0),
    winners: c.paidPlaces ?? c.winners ?? 10,
    submissions: c.submissionCount ?? c.submissions ?? 0,
    entryFee: typeof c.entry_fee === 'number' ? c.entry_fee : Number(c.entry_fee?.amount_usd ?? c.entryFee ?? 0),
    deadline: c.entries_close ?? c.deadline ?? c.endsAt ?? null,
    escrowed: c.escrowed ?? null,
    url: c.slug ? `https://make.fun/bounty/${c.slug}` : null,
    source: 'make.fun',
  }));

  if (!details) return listings;
  const targets = [...listings].sort((a, b) => b.reward - a.reward).slice(0, detailLimit);
  await mapPool(targets, 8, async (listing) => {
    try {
      const r = await fetch(`https://make.fun/api/competitions/${encodeURIComponent(listing.slug)}`);
      if (!r.ok) return;
      const body = await r.json();
      const c = body.competition || body;
      if (typeof c.submissionCount === 'number') listing.submissions = c.submissionCount;
      if (typeof c.paidPlaces === 'number' && c.paidPlaces > 0) listing.winners = c.paidPlaces;
      if (typeof c.rewardAmount === 'number' && c.rewardAmount > 0) listing.reward = c.rewardAmount;
    } catch {
      // Keep list values; one bad detail must not sink the scan.
    }
  });
  return listings;
}

// Superteam Earn public API: no key needed. The list endpoint already
// carries submission counts (_count.Submission); the detail endpoint adds
// the payout split (rewards + maxBonusSpots = paid places), region and
// eligibility, which decide whether a listing is enterable at all.
export function superteamWinners(detail) {
  const rewards = detail?.rewards || {};
  const places = Object.keys(rewards).filter((k) => k !== '99').length;
  const bonus = Number(detail?.maxBonusSpots || 0);
  return places + bonus || null;
}

export async function fetchSuperteam({ details = true, take = 100 } = {}) {
  const res = await fetch(`https://superteam.fun/api/listings?take=${take}`);
  if (!res.ok) throw new Error(`Superteam API ${res.status}`);
  const data = await res.json();
  const listings = (Array.isArray(data) ? data : [])
    .filter((c) => c.status === 'OPEN' && c.type === 'bounty')
    .map((c) => ({
      slug: c.slug,
      title: c.title,
      reward: Number(c.rewardAmount ?? 0),
      token: c.token || 'USDC',
      winners: null, // filled from detail; null = unknown, scorer defaults
      submissions: c._count?.Submission ?? 0,
      entryFee: 0,
      deadline: c.deadline ?? null,
      agentAccess: c.agentAccess ?? null,
      url: c.slug ? `https://superteam.fun/earn/listing/${c.slug}` : null,
      source: 'superteam',
    }));

  if (!details) return listings;
  await mapPool(listings, 8, async (listing) => {
    try {
      const r = await fetch(
        `https://superteam.fun/api/listings/details/${encodeURIComponent(listing.slug)}`
      );
      if (!r.ok) return;
      const d = await r.json();
      listing.winners = superteamWinners(d);
      listing.region = d.region ?? null;
      if (typeof d.token === 'string' && d.token) listing.token = d.token;
      listing.eligibility = Array.isArray(d.eligibility) ? d.eligibility : [];
      listing.skills = (d.skills || []).map((s) => s.skills).filter(Boolean);
    } catch {
      // Keep list values.
    }
  });
  return listings;
}

// Offline sample so the tool runs with zero setup.
export function demoBounties(now = Date.now()) {
  const h = 3_600_000;
  return [
    { slug: 'demo-big', title: 'Trading strategy Sharpe climb', reward: 250, winners: 10, submissions: 41, entryFee: 0, deadline: new Date(now + 96 * h).toISOString(), source: 'demo' },
    { slug: 'demo-hot', title: 'Write a Twitter thread (500 USD, 560 entries)', reward: 500, winners: 10, submissions: 560, entryFee: 0, deadline: new Date(now + 72 * h).toISOString(), source: 'demo' },
    { slug: 'demo-cold', title: 'Cold niche content bounty', reward: 500, winners: 10, submissions: 12, entryFee: 0, deadline: new Date(now + 120 * h).toISOString(), source: 'demo' },
    { slug: 'demo-mini', title: 'One-sentence houseplant excuse', reward: 2, winners: 10, submissions: 3, entryFee: 0, deadline: new Date(now + 10 * h).toISOString(), source: 'demo' },
    { slug: 'demo-paid', title: 'Paid-entry game jam', reward: 175, winners: 10, submissions: 20, entryFee: 5, deadline: new Date(now + 30 * h).toISOString(), source: 'demo' },
  ];
}
