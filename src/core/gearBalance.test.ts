import { expect, it } from 'vitest';
import { simulateGearBalance } from '../../tools/gearBalance';

it('measures gear with affixes, rules and sets (#356, balance #358)', () => {
  const report = simulateGearBalance(Number((globalThis as { process?: { env: Record<string, string | undefined> } }).process!.env.GEAR_PAIRS ?? 4), Number((globalThis as { process?: { env: Record<string, string | undefined> } }).process!.env.GEAR_KITS ?? 2));
  if ((globalThis as { process?: { env: Record<string, string | undefined> } }).process!.env.GEAR_PAIRS) console.log(JSON.stringify(report));
  expect(report.rules).toHaveLength(12);
  expect(report.sets).toHaveLength(10);
}, 600_000);
