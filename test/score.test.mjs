import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expectedValue, rankBounties } from '../src/score.mjs';

const now = Date.parse('2026-12-26T00:00:00Z');
const inHours = (h) => new Date(now + h * 3_600_000).toISOString();

test('cold bounty beats hot bounty at same pool', () => {
  const hot = expectedValue({ reward: 500, submissions: 560, deadline: inHours(72) }, now);
  const cold = expectedValue({ reward: 500, submissions: 12, deadline: inHours(72) }, now);
  assert.ok(cold.ev > hot.ev * 10);
});

test('expired bounty is worthless', () => {
  assert.equal(expectedValue({ reward: 100, submissions: 0, deadline: inHours(-1) }, now).ev, 0);
});

test('entry fee subtracts from EV', () => {
  const free = expectedValue({ reward: 100, submissions: 9, deadline: inHours(72) }, now);
  const paid = expectedValue({ reward: 100, submissions: 9, entryFee: 5, deadline: inHours(72) }, now);
  assert.equal(free.ev - paid.ev, 5);
});

test('rankBounties sorts by EV and filters paid when asked', () => {
  const list = [
    { title: 'paid', reward: 1000, submissions: 1, entryFee: 1, deadline: inHours(72) },
    { title: 'free', reward: 100, submissions: 1, entryFee: 0, deadline: inHours(72) },
  ];
  assert.equal(rankBounties(list, { now })[0].title, 'paid');
  assert.equal(rankBounties(list, { now, freeOnly: true }).length, 1);
});
