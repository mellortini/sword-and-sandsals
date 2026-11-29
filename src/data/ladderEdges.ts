/**
 * How strong each ladder fighter is against a hero of its level (`core/rivals.ts`): 1 = the hero's own combat points.
 * Calibrated by `tools/ladderBalance.ts` (docs/BALANS.md "Przeskalowana drabinka"); a bout not listed fights at 1.
 */
export const LADDER_EDGE: Readonly<Record<string, number>> = {
  // bronze
  'quay-rookie': 0.775,
  'reed-gate': 0.775,
  'ropewalker': 0.861,
  'inkhand': 0.861,
  'lamplighter': 0.896,
  'bronze-champion': 0.879,
  // silver
  'silver-bell': 0.896,
  'silver-cleaver': 0.913,
  'silver-windlass': 0.896,
  'silver-press': 0.999,
  'silver-sash': 0.974,
  'silver-champion': 0.913,
  // gold
  'gold-ledge': 0.896,
  'gold-fold': 0.948,
  'gold-stamp': 1.016,
  'gold-lion': 1.119,
  'gold-ink': 0.999,
  'gold-champion': 1.094,
  // champion
  'champion-lantern': 0.922,
  'champion-plank': 0.982,
  'champion-bear': 1.111,
  'champion-vice': 1.068,
  'champion-margin': 0.948,
  'champion-of-pulpport': 1.05,
  // legend
  'legend-watermark': 0.913,
  'legend-jagged': 1.025,
  'legend-vellum': 0.965,
  'legend-rivet': 1.119,
  'legend-rain': 1.021,
  'legend-champion': 1.081,
  // kragmoor
  'kraftmoor-coldpress': 0.96,
  'kraftmoor-drain': 1.085,
  'kraftmoor-bulkhead': 0.986,
  'kraftmoor-frostline': 0.99,
  'kraftmoor-layer': 0.936,
  'kraftmoor-foreman': 1.095,
  // red sands (#69)
  'redsands-kesra': 1.033,
  'redsands-idris': 0.986,
  'redsands-nadia': 1.102,
  'redsands-tarek': 0.999,
  'redsands-lina': 1.107,
  'redsands-mirage': 1.154,
  // the great tournament (#315)
  'tournament-quarter': 0.922,
  'tournament-semi': 1.004,
  'tournament-final': 1.156,
};

/**
 * Extra Vitality on top of the pool, for the bouts where one point of the edge swings the result by 20–60 points
 * (integer thresholds): health moves them smoothly. `calibrateLadder` keeps these while it searches the edges.
 */
export const LADDER_VITALITY: Readonly<Record<string, number>> = {
  'kraftmoor-foreman': 11,
  'tournament-semi': 14,
  'tournament-final': 7,
};
