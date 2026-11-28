/** The league window's road to the champion (src/ui/leagues.ts): the parts that are only numbers and choices. */
import type { LeagueStanding } from './leagueRules';

/** a place on the road: the top left of a fighter's 190 px wide stop, on the window's 1280x720 stage */
export interface Spot {
  readonly x: number;
  readonly y: number;
}

const SIX: readonly Spot[] = [
  { x: 70, y: 428 }, { x: 262, y: 360 }, { x: 456, y: 428 }, { x: 640, y: 330 }, { x: 836, y: 368 }, { x: 1030, y: 196 },
];
const FIRST_X = 70, LAST_X = 1030, SUMMIT_Y = 196, LOW_Y = 428, HIGH_Y = 360;

/**
 * Where the `count` fighters of a league stand, from the first to the champion: left to right in a zigzag, the champion
 * at the summit. A league has six; other counts (mods) are spread over the same road.
 */
export function roadSpots(count: number): readonly Spot[] {
  if (count === SIX.length) return SIX;
  return Array.from({ length: count }, (_, i) => {
    if (i === count - 1) return { x: LAST_X, y: SUMMIT_Y };
    return { x: Math.round(FIRST_X + ((LAST_X - FIRST_X) * i) / (count - 1)), y: i % 2 ? HIGH_Y : LOW_Y };
  });
}

export interface Dot {
  readonly x: number;
  readonly y: number;
  /** degrees: the paper dots lie a little askew */
  readonly turn: number;
}

/** The paper dots of the path from one stop to the next, bowed a little upwards. */
export function roadDots(from: Spot, to: Spot, count = 11): readonly Dot[] {
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 1) / (count + 1);
    return {
      x: Math.round(from.x + 95 + (to.x - from.x) * t),
      y: Math.round(from.y + 55 + (to.y - from.y) * t - Math.sin(t * Math.PI) * 26),
      turn: (((i + 1) * 37) % 50) - 25,
    };
  });
}

/** A league can be looked at once it has fighters and its gate is open. */
export const canView = (standing: LeagueStanding) => standing.state === 'open' || standing.state === 'cleared';

/** The league the window opens on: the one being climbed, else the highest cleared, else the first. */
export function initialLeague(standings: readonly LeagueStanding[]): number {
  const open = standings.findIndex((s) => s.state === 'open');
  if (open >= 0) return open;
  return Math.max(0, standings.map((s) => s.state).lastIndexOf('cleared'));
}
