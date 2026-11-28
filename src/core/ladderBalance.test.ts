import { expect, it } from 'vitest';
import { simulateAttributes, simulateLadder, simulateTrials, simulateWeapons } from '../../tools/ladderBalance';

// the full run: LADDER_BOUTS=400 LADDER_PAIRS=300; CI only checks that every table can be built
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process!.env;
const bouts = Number(env.LADDER_BOUTS ?? 2);
const pairs = Number(env.LADDER_PAIRS ?? 2);

it('measures the ladder, weapon families, attributes and Masters’ trials (#360)', () => {
  const ladder = simulateLadder(bouts);
  const report = { ladder, weapons: simulateWeapons(pairs), attributes: simulateAttributes(pairs), trials: simulateTrials(bouts) };
  if (env.LADDER_BOUTS) console.log(JSON.stringify(report));
  expect(ladder).toHaveLength(36);
}, 600_000);
