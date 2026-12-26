import { test } from 'node:test';
import assert from 'node:assert/strict';
import { superteamWinners } from '../src/sources.mjs';

test('superteamWinners counts payout places plus bonus spots', () => {
  // TokenPocket shape: 10 ranked places, "99" = bonus pool, 20 bonus spots.
  const detail = {
    rewards: { 1: 150, 2: 100, 3: 70, 4: 40, 5: 40, 6: 40, 7: 40, 8: 40, 9: 40, 10: 40, 99: 20 },
    maxBonusSpots: 20,
  };
  assert.equal(superteamWinners(detail), 30);
});

test('superteamWinners returns null when split is unknown', () => {
  assert.equal(superteamWinners({}), null);
  assert.equal(superteamWinners(null), null);
});
