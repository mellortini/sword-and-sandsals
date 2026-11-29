/**
 * How strong each ladder fighter is against a hero of its level (`core/rivals.ts`): 1 = the hero's own combat points.
 * Calibrated by `tools/ladderBalance.ts` (docs/BALANS.md "Przeskalowana drabinka"); a bout not listed fights at 1.
 */
export const LADDER_EDGE: Readonly<Record<string, number>> = {
  // bronze
  'quay-rookie': 0.775,
  'reed-gate': 0.827,
  'ropewalker': 0.879,
  'inkhand': 0.879,
  'lamplighter': 0.896,
  'bronze-champion': 0.896,
  // silver
  'silver-bell': 0.913,
  'silver-cleaver': 0.931,
  'silver-windlass': 0.931,
  'silver-press': 1.033,
  'silver-sash': 0.999,
  'silver-champion': 0.965,
  // gold
  'gold-ledge': 0.931,
  'gold-fold': 0.956,
  'gold-stamp': 1.042,
  'gold-lion': 1.059,
  'gold-ink': 1.05,
  'gold-champion': 1.077,
  // champion
  'champion-lantern': 0.948,
  'champion-plank': 1.085,
  'champion-bear': 1.102,
  'champion-vice': 1.128,
  'champion-margin': 0.982,
  'champion-of-pulpport': 1.124,
  // legend
  'legend-watermark': 0.948,
  'legend-jagged': 1.145,
  'legend-vellum': 0.999,
  'legend-rivet': 1.159,
  'legend-rain': 1.038,
  'legend-champion': 1.059,
  // kragmoor
  'kraftmoor-coldpress': 0.965,
  'kraftmoor-drain': 1.038,
  'kraftmoor-bulkhead': 0.999,
  'kraftmoor-frostline': 1.008,
  'kraftmoor-layer': 0.956,
  'kraftmoor-foreman': 1.038,
  // red sands (#69)
  'redsands-kesra': 1.033,
  'redsands-idris': 0.999,
  'redsands-nadia': 1.077,
  'redsands-tarek': 1.016,
  'redsands-lina': 1.098,
  'redsands-mirage': 1.119,
  // the great tournament (#315)
  'tournament-quarter': 0.905,
  'tournament-semi': 0.974,
  'tournament-final': 1.128,
};

/**
 * Extra Vitality on top of the pool, for the bouts where one point of the edge swings the result by 20–60 points
 * (integer thresholds), or where the edge alone misses the target: health moves them smoothly. `calibrateLadder` keeps these while it searches the edges.
 */
export const LADDER_VITALITY: Readonly<Record<string, number>> = {
  'kraftmoor-foreman': 11,
  'tournament-semi': 14,
  'tournament-final': 15,
  'kraftmoor-layer': 5,
  'redsands-lina': 5,
};
