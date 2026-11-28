/**
 * The Map Table (#305, docs/SCENARIUSZ.md 5.5): wards sent out on missions (`data/missions.ts`) for a few days.
 * The chance of success is a pure function of the wards sent (`missionChance`), shown on the card before they go.
 * The Map Table's level sets how many missions may be out at once (#300). Wards away do not fight (#303).
 * On their return (`returnMissions`, on the day they are due) the roll decides: rewards or the cost, wounds, a recruit
 * for the list, and an event card with a choice (a one-node dialogue, `missionCard`).
 */
import { applyEffects, conditionLabel, meets } from './dialogue';
import type { Dialogue } from './dialogue';
import { ludusOf, roomValue } from './ludus';
import { nextRandom } from './rng';
import type { SavedCharacter } from './save';
import { flagOf, setFlag, storyOf } from './story';
import { WOUND_DAYS, generateRecruit, wardsOf } from './wards';
import type { Ward } from './wards';
import { MISSIONS, findMission } from '../data/missions';
import type { Mission } from '../data/missions';

/** an extra ward adds this share of its strength (the first counts in full) */
const EXTRA_WARD = 0.5;
/** percentage points per point of strength over the difficulty */
const PER_POINT = 4;

export interface ActiveMission {
  readonly mission: string;
  readonly wards: readonly string[];
  /** the story day they come back */
  readonly returns: number;
  /** the chance shown when they went */
  readonly chance: number;
  readonly seed: number;
}

/** one ward's strength for a mission: its skills, half its level; wounds and fatigue take some off */
export function wardStrength(ward: Ward, mission: Mission): number {
  const skill = mission.skills.reduce((s, a) => s + ward.attributes[a], 0) / mission.skills.length;
  const hurt = ward.wounds.reduce((s, w) => s + (w.kind === 'light' ? 1 : 3), 0) + ward.fatigue / 25;
  return skill + ward.level / 2 - hurt;
}

/**
 * Percent of success, 5-95: the strongest ward counts in full, each other one half; 50% at the mission's difficulty,
 * `PER_POINT` a point either way; a ward with the mission's trait adds its bonus.
 */
export function missionChance(mission: Mission, wards: readonly Ward[]): number {
  if (!wards.length) return 0;
  const strengths = wards.map((w) => wardStrength(w, mission)).sort((a, b) => b - a);
  const strength = strengths[0] + strengths.slice(1).reduce((s, v) => s + v * EXTRA_WARD, 0);
  const traits = mission.trait ? wards.filter((w) => w.traits.includes(mission.trait!.id as Ward['traits'][number])).length * mission.trait.bonus : 0;
  return Math.max(5, Math.min(95, Math.round(50 + (strength - mission.difficulty) * PER_POINT + traits)));
}

/** the wards away on a mission */
export const wardsAway = (character: Pick<SavedCharacter, 'missions'>) => new Set((character.missions ?? []).flatMap((m) => m.wards));

/** missions the Map Table offers now: requirements met, not out already, the story's done only once */
export function availableMissions(character: SavedCharacter): Mission[] {
  const out = new Set((character.missions ?? []).map((m) => m.mission));
  const story = storyOf(character);
  return MISSIONS.filter((m) => !out.has(m.id)
    && (m.requires ?? []).every((c) => meets(character, c))
    && !(m.once && flagOf(story, `mission.${m.id}.done`) === true));
}

/** what a mission still lacks, for a greyed-out card */
export const missionNeeds = (character: SavedCharacter, mission: Mission) =>
  (mission.requires ?? []).filter((c) => !meets(character, c)).map(conditionLabel);

export type SendResult =
  | { readonly ok: true; readonly character: SavedCharacter; readonly chance: number }
  | { readonly ok: false; readonly reason: 'closed' | 'unknown' | 'unavailable' | 'table' | 'wards' | 'busy' };

/** send wards on a mission: within the Map Table's slots, each ward home and not already out */
export function sendMission(character: SavedCharacter, missionId: string, wardIds: readonly string[], seed: number): SendResult {
  const ludus = ludusOf(character);
  if (!ludus) return { ok: false, reason: 'closed' };
  const mission = findMission(missionId);
  if (!mission) return { ok: false, reason: 'unknown' };
  if (!availableMissions(character).includes(mission)) return { ok: false, reason: 'unavailable' };
  if ((character.missions ?? []).length >= roomValue(ludus, 'maptable')) return { ok: false, reason: 'table' };
  const ids = [...new Set(wardIds)];
  const [min, max] = mission.wards;
  const all = wardsOf(character);
  const wards = ids.map((id) => all.find((w) => w.id === id));
  if (ids.length < min || ids.length > max || wards.some((w) => !w)) return { ok: false, reason: 'wards' };
  const away = wardsAway(character);
  if (ids.some((id) => away.has(id))) return { ok: false, reason: 'busy' };
  const chance = missionChance(mission, wards as Ward[]);
  const active: ActiveMission = { mission: mission.id, wards: ids, returns: storyOf(character).day + mission.days, chance, seed: seed >>> 0 };
  return { ok: true, chance, character: { ...character, ludus, wards: all, missions: [...(character.missions ?? []), active] } };
}

export interface MissionReturn {
  readonly mission: string;
  readonly title: string;
  readonly success: boolean;
  readonly wounded: readonly string[];
  /** the recruit added to the list */
  readonly recruit?: string;
  /** the event card, shown as a one-node dialogue */
  readonly card: Dialogue;
}

/** the card of a returned mission: its lines for success or failure, and its choices */
export function missionCard(mission: Mission, success: boolean): Dialogue {
  return {
    id: `mission-${mission.id}`, start: 'card',
    nodes: [{ id: 'card', speaker: mission.card.speaker, lines: success ? mission.card.success : mission.card.failure, ...(mission.card.choices && { choices: mission.card.choices }) }],
  };
}

/**
 * The missions due by the save's story day come back: the roll against the chance they left with decides, the wards
 * may come back wounded and tired, rewards or costs are applied. Returns the save and what came back, in order.
 */
export function returnMissions(character: SavedCharacter): { character: SavedCharacter; returned: MissionReturn[] } {
  const today = storyOf(character).day;
  const due = (character.missions ?? []).filter((m) => m.returns <= today);
  if (!due.length) return { character, returned: [] };
  let c: SavedCharacter = { ...character, missions: (character.missions ?? []).filter((m) => m.returns > today) };
  const returned: MissionReturn[] = [];
  for (const active of due) {
    const mission = findMission(active.mission);
    if (!mission) continue;
    let rng = active.seed || 1;
    const roll = () => {
      const next = nextRandom(rng);
      rng = next.state;
      return next.value;
    };
    const success = roll() * 100 < active.chance;
    c = applyEffects(c, success ? mission.success : mission.failure);
    if (mission.once && success) c = { ...c, story: setFlag(storyOf(c), `mission.${mission.id}.done`) };
    if (!success && mission.failureDebt && c.ludus) c = { ...c, ludus: { ...c.ludus, debt: c.ludus.debt + mission.failureDebt } };
    const risk = mission.woundRisk[success ? 0 : 1];
    const wounded: string[] = [];
    const wards = wardsOf(c).map((w) => {
      if (!active.wards.includes(w.id)) return w;
      const hurt = roll() * 100 < risk;
      if (hurt) wounded.push(w.name);
      const heavy = hurt && !success && roll() < 0.3;
      return {
        ...w, fatigue: Math.min(100, w.fatigue + 10 * mission.days),
        morale: Math.max(0, Math.min(100, w.morale + (success ? 6 : -6))),
        ...(hurt && { wounds: [...w.wounds, { kind: heavy ? 'heavy' as const : 'light' as const, days: heavy ? WOUND_DAYS.heavy : WOUND_DAYS.light }] }),
      };
    });
    c = { ...c, wards };
    let recruit: string | undefined;
    if (success && mission.recruit) {
      const offer = generateRecruit(Math.floor(roll() * 0xffffffff), mission.recruit, c.level);
      recruit = offer.ward.name;
      c = { ...c, spared: [...(c.spared ?? []), offer.ward].slice(-12) };
    }
    returned.push({ mission: mission.id, title: mission.title, success, wounded, ...(recruit && { recruit }), card: missionCard(mission, success) });
  }
  return { character: c, returned };
}

/** "Scout the Next Rival: done · The Marsh Boar: failed (Stub wounded)" */
export function missionReport(returned: readonly MissionReturn[]): string | undefined {
  if (!returned.length) return undefined;
  return returned.map((r) => `${r.title}: ${r.success ? 'done' : 'failed'}${r.recruit ? `, ${r.recruit} joins your list` : ''}`
    + `${r.wounded.length ? ` (${r.wounded.join(', ')} wounded)` : ''}`).join(' · ');
}

export function isActiveMission(value: unknown): value is ActiveMission {
  if (typeof value !== 'object' || value === null) return false;
  const m = value as Record<string, unknown>;
  return typeof m.mission === 'string' && Array.isArray(m.wards) && m.wards.length <= 3 && m.wards.every((w) => typeof w === 'string')
    && Number.isSafeInteger(m.returns) && Number.isSafeInteger(m.chance) && (m.chance as number) >= 0 && (m.chance as number) <= 100
    && Number.isSafeInteger(m.seed) && (m.seed as number) >= 0;
}

