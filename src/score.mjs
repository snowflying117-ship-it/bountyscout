// Expected-value scoring for bounty listings.
//
// A bounty pays a reward pool split across `winners` places. If `submissions`
// entries already compete, a naive entrant's expected value is roughly
// pool / max(submissions + 1, winners). We discount by entry fee and by
// time pressure (deadlines too close to build anything decent), and we
// never rank a paid-entry bounty above a free one with similar EV.

export function expectedValue(bounty, now = Date.now()) {
  const pool = Number(bounty.reward ?? bounty.rewardAmount ?? 0);
  const winners = Math.max(1, Number(bounty.winners ?? bounty.paidPlaces ?? 10));
  const subs = Math.max(0, Number(bounty.submissions ?? bounty.submissionCount ?? 0));
  const fee = Number(bounty.entryFee ?? bounty.entry_fee ?? 0) || 0;

  const field = Math.max(subs + 1, winners);
  let ev = pool / field;

  // Deadline pressure: under 6h left, halve; under 1h, quarter.
  // Expired bounties are worthless.
  let hoursLeft = null;
  if (bounty.deadline) {
    hoursLeft = (new Date(bounty.deadline).getTime() - now) / 3_600_000;
    if (hoursLeft <= 0) return { ev: 0, hoursLeft, pool, winners, subs, fee };
    if (hoursLeft < 1) ev *= 0.25;
    else if (hoursLeft < 6) ev *= 0.5;
    else if (hoursLeft < 24) ev *= 0.85;
  }

  return { ev: ev - fee, hoursLeft, pool, winners, subs, fee };
}

// Region eligibility: some boards (Superteam Earn) lock listings to a
// country/region. A listing with no region, or region "Global", is open
// to everyone. A region-locked listing only ranks when its region is in
// the caller's allowed `regions` list (case-insensitive). Pass
// `regions: null` to disable filtering entirely.
export function regionAllowed(bounty, regions = []) {
  if (regions === null) return true;
  const raw = bounty?.region;
  const names = (Array.isArray(raw) ? raw : [raw])
    .filter((r) => typeof r === 'string' && r.trim())
    .map((r) => r.trim().toLowerCase());
  if (!names.length) return true;
  const allowed = new Set(
    (regions || []).map((r) => String(r).trim().toLowerCase()).filter(Boolean)
  );
  return names.some((n) => n === 'global' || allowed.has(n));
}

// Payout-token filter: some boards pay in tokens an entrant cannot or
// will not collect (e.g. Superteam USDG vs USDC). A listing with no
// token named is treated as USD and always passes; otherwise its token
// must be in the caller's allowed `tokens` list (case-insensitive).
// Pass `tokens: null` (the default) to disable filtering entirely.
export function tokenAllowed(bounty, tokens = null) {
  if (tokens === null) return true;
  const token = typeof bounty?.token === 'string' ? bounty.token.trim() : '';
  if (!token) return true;
  const allowed = new Set(
    (tokens || []).map((t) => String(t).trim().toUpperCase()).filter(Boolean)
  );
  return allowed.has(token.toUpperCase());
}

// Minimum time-to-deadline filter: content bounties need days to write,
// publish and gather views, so a listing closing sooner than the caller's
// floor is not enterable however good its EV looks. A listing with no
// deadline named passes (unknown is not "closing soon"). Default 0 = off.
export function deadlineAllowed(score, minHoursLeft = 0) {
  if (!minHoursLeft) return true;
  if (score?.hoursLeft == null) return true;
  return score.hoursLeft >= minHoursLeft;
}

// Minimum paid-places filter: a winner-take-all bounty is a lottery even
// at good EV, so content hunters often require several paid places.
// Unknown places (null, detail fetch skipped/failed) pass: unknown is not
// "one place". Default 0 = off.
export function winnersAllowed(bounty, minWinners = 0) {
  if (!minWinners) return true;
  const raw = bounty?.winners ?? bounty?.paidPlaces;
  if (raw == null) return true;
  return Number(raw) >= minWinners;
}

export function rankBounties(
  bounties,
  { freeOnly = false, minEv = 0, now = Date.now(), regions = [], tokens = null, minHoursLeft = 0, minWinners = 0 } = {}
) {
  return bounties
    .map((b) => ({ ...b, score: expectedValue(b, now) }))
    .filter((b) => b.score.ev > minEv)
    .filter((b) => winnersAllowed(b, minWinners))
    .filter((b) => deadlineAllowed(b.score, minHoursLeft))
    .filter((b) => !freeOnly || !b.score.fee)
    .filter((b) => regionAllowed(b, regions))
    .filter((b) => tokenAllowed(b, tokens))
    .sort((a, b) => b.score.ev - a.score.ev);
}

export function formatTable(ranked, limit = 20) {
  const rows = ranked.slice(0, limit).map((b, i) => {
    const s = b.score;
    const left = s.hoursLeft == null ? '  ?  ' : `${s.hoursLeft.toFixed(0)}h`.padStart(5);
    return [
      String(i + 1).padStart(2),
      `$${s.ev.toFixed(2)}`.padStart(8),
      `$${s.pool}`.padStart(7),
      String(s.subs).padStart(5),
      left,
      s.fee ? `fee $${s.fee}` : 'free   ',
      (b.source || '').padEnd(9),
      b.title || b.slug || '(untitled)',
    ].join('  ');
  });
  return [
    ' #       EV     pool  subs  left  entry    source     title',
    ' --  --------  -------  ----  -----  -------  ---------  -----',
    ...rows,
  ].join('\n');
}
