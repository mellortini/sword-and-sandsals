import { describe, expect, it } from 'vitest';
import { canView, initialLeague, roadDots, roadSpots } from './leagueRoad';
import { leagueStandings } from './leagueRules';
import { PULPPORT_BRONZE } from '../data/leagues';

const everyBronze = PULPPORT_BRONZE.map((b) => b.id);

describe('roadSpots', () => {
  it('leads six fighters left to right with the champion highest', () => {
    const spots = roadSpots(6);
    expect(spots.map((s) => s.x)).toEqual([...spots.map((s) => s.x)].sort((a, b) => a - b));
    expect(Math.min(...spots.map((s) => s.y))).toBe(spots[5].y);
  });

  it('spreads any other count over the same road', () => {
    const spots = roadSpots(4);
    expect(spots).toHaveLength(4);
    expect(spots[0].x).toBe(70);
    expect(spots[3]).toEqual({ x: 1030, y: 196 });
    expect(roadSpots(1)).toEqual([{ x: 1030, y: 196 }]);
  });
});

describe('roadDots', () => {
  it('runs between the two stops', () => {
    const dots = roadDots({ x: 0, y: 100 }, { x: 200, y: 100 });
    expect(dots).toHaveLength(11);
    expect(dots[0].x).toBeGreaterThan(95);
    expect(dots[10].x).toBeLessThan(295);
    expect(dots[5].y).toBeLessThan(155);
  });
});

describe('the league the window opens on', () => {
  it('is the one being climbed', () => {
    const standings = leagueStandings({ leagueWins: [] });
    expect(initialLeague(standings)).toBe(0);
    expect(canView(standings[0])).toBe(true);
    expect(canView(standings[1])).toBe(false);
  });

  it('stays on a cleared league when nothing higher is open', () => {
    const standings = leagueStandings({ leagueWins: everyBronze });
    expect(standings[initialLeague(standings)].state).not.toBe('locked');
    expect(canView(standings[initialLeague(standings)])).toBe(true);
  });
});
