/**
 * How strong each ladder fighter is against a hero of its level (`core/rivals.ts`): 1 = the hero's own combat points.
 * Calibrated by `tools/ladderBalance.ts` (docs/BALANS.md "Przeskalowana drabinka"); a bout not listed fights at 1.
 */
export const LADDER_EDGE: Readonly<Record<string, number>> = {
  // bronze
  'quay-rookie': 0.827,
  'reed-gate': 0.81,
  'ropewalker': 0.879,
  'inkhand': 0.861,
  'lamplighter': 0.896,
  'bronze-champion': 0.896,
  // silver
  'silver-bell': 0.913,
  'silver-cleaver': 0.861,
  'silver-windlass': 0.931,
  'silver-press': 0.931,
  'silver-sash': 0.982,
  'silver-champion': 0.94,
  // gold
  'gold-ledge': 0.896,
  'gold-fold': 0.948,
  'gold-stamp': 0.99,
  'gold-lion': 0.95,
  'gold-ink': 0.982,
  'gold-champion': 1.085,
  // champion
  'champion-lantern': 0.922,
  'champion-plank': 0.982,
  'champion-bear': 0.97,
  'champion-vice': 1.05,
  'champion-margin': 0.948,
  'champion-of-pulpport': 1.033,
  // legend
  'legend-watermark': 0.922,
  'legend-jagged': 1.016,
  'legend-vellum': 0.965,
  'legend-rivet': 1.09,
  'legend-rain': 1.025,
  'legend-champion': 1.081,
  // kragmoor
  'kraftmoor-coldpress': 0.931,
  'kraftmoor-drain': 1.068,
  'kraftmoor-bulkhead': 0.986,
  'kraftmoor-frostline': 0.99,
  'kraftmoor-layer': 0.913,
  'kraftmoor-foreman': 1.064,
  // red sands (#69)
  'redsands-kesra': 1.016,
  'redsands-idris': 0.986,
  'redsands-nadia': 1.102,
  'redsands-tarek': 0.996,
  'redsands-lina': 1.107,
  'redsands-mirage': 1.154,
  // the great tournament (#315)
  'tournament-quarter': 0.931,
  'tournament-semi': 1.004,
  'tournament-final': 1.169,
};
