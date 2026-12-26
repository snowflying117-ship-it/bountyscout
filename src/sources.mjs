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

export async function fetchMakefun() {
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
  return (data.open_competitions || []).map((c) => ({
    slug: c.slug,
    title: c.title,
    reward: Number(c.prize_total_usd ?? c.rewardAmount ?? c.reward ?? 0),
    winners: c.paidPlaces ?? c.winners ?? 10,
    // The list endpoint does not publish submission counts; EV then ranks
    // by pool per paid place. Per-competition detail fetch is on the roadmap.
    submissions: c.submissionCount ?? c.submissions ?? 0,
    entryFee: typeof c.entry_fee === 'number' ? c.entry_fee : Number(c.entry_fee?.amount_usd ?? c.entryFee ?? 0),
    deadline: c.entries_close ?? c.deadline ?? c.endsAt ?? null,
    escrowed: c.escrowed ?? null,
    url: c.slug ? `https://make.fun/bounty/${c.slug}` : null,
    source: 'make.fun',
  }));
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
