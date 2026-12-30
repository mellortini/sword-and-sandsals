import { loadCanvasKit } from '../ui/canvasKit';
import { Assets, Container, Graphics, Sprite } from 'pixi.js';
import { readScroll, scrollDue } from '../core/finale';
import { ledgersDue, readLedgers } from '../core/act4';
import { maskDue, unmask } from '../core/act3';
import { brannFallDue, brannFalls } from '../core/act2';
import { BRANN_FALLS, THE_LAST_SCROLL, THE_LEDGERS, THE_MASK } from '../data/story';
import { playStory } from '../ui/storyPlayer';
import { showNotice } from '../ui/achievementToast';
import type { Texture } from 'pixi.js';
import { applyCombatStatus, createCombat, getAttackZoneOptions } from '../core/combat';
import {
  afterRoomFight, enterRoom, leaveRun, mikolaj, openChest, partyAura, restAtShrine, roomEvent, roomFoe, roomOf, settleRun,
  springTrap, startRun,
} from '../core/dungeon';
import type { DungeonRun } from '../core/dungeon';
import type { TargetedAttack } from '../core/hitZones';
import { saveGame } from '../core/save';
import type { SavedCharacter } from '../core/save';
import type { CombatSlotAction } from '../core/spells';
import { storyOf } from '../core/story';
import { learnedTechniques } from '../core/techniques';
import { templeCombatSlots } from '../core/temple';
import type { CombatAction, FighterSetup, FighterSide } from '../core/types';
import { naturalOrder, ORDER_PROFILE, wardFighter } from '../core/wardFights';
import { wardsOf } from '../core/wards';
import type { Ward } from '../core/wards';
import { DUNGEONS, findDungeon } from '../data/dungeons';
import { ActionBar } from '../ui/actionBar';
import {
  chooseFighter, openDungeonLoot, openDungeonMap, openDungeonStart, openMikolaj, openRoomNote, ROOM_NAMES,
} from '../ui/dungeonMap';
import { careerLoadout } from '../ui/gearRules';
import { CombatHud } from '../ui/hud';
import { FxLayer } from '../ui/fx';
import { hudScaleFor } from '../ui/phone';
import { textScale } from '../ui/textSize';
import { DEFAULT_LOOK } from '../rig/PaperRig';
import type { Look } from '../rig/PaperRig';
import { CombatPresenter } from './combatPresenter';
import { FIGHT_LAYOUT } from './combatPlan';
import { FEET_Y, H, PELVIS_ABOVE_FEET, UNIT, W, drawableLook, groundShadowTexture } from './common';
import type { SceneContext, SceneUpdate } from './common';
import { loadSavedGladiator } from './savedGladiator';
import { aiPicker, runFight } from './turnLoop';
import type { ActionPicker } from './turnLoop';

const LAYOUT = FIGHT_LAYOUT;
const ENEMY_PAUSE = 0.5;
const pause = (sec: number) => new Promise<void>((r) => setTimeout(r, sec * 1000));

/** the dungeon's own picture (#309) when it has one, else a drawn dark vault: stone, a floor, two torches */
async function dungeonBackdrop(surroundings: string, picture?: string): Promise<Container> {
  const c = new Container();
  if (picture) {
    const texture = await Assets.load<Texture>(`${import.meta.env.BASE_URL}${picture}`).catch(() => undefined);
    if (texture) {
      const s = new Sprite(texture);
      s.width = W;
      s.height = H;
      c.addChild(s);
      return c;
    }
  }
  c.addChild(new Graphics().rect(0, 0, W, H).fill(0x1a120d));
  c.addChild(new Graphics().rect(0, FEET_Y - 10, W, H - FEET_Y + 10).fill(surroundings === 'water' ? 0x1f2e33 : surroundings === 'wind' ? 0x4a3a24 : 0x2e2118));
  for (let x = 0; x < W; x += 160) c.addChild(new Graphics().rect(x, 0, 6, FEET_Y - 10).fill({ color: 0x0f0a07, alpha: 0.6 }));
  for (const x of [W * 0.22, W * 0.78]) {
    c.addChild(new Graphics().circle(x, FEET_Y - 380, 150).fill({ color: 0xffa040, alpha: 0.08 }));
    c.addChild(new Graphics().rect(x - 6, FEET_Y - 380, 12, 60).fill(0x5a3a22));
    c.addChild(new Graphics().circle(x, FEET_Y - 390, 14).fill({ color: 0xffc060, alpha: 0.9 }));
  }
  return c;
}

/**
 * A dungeon run (#308, rules in core/dungeon): `?view=arena&dungeon=<id>` (the arena view hands the scene over, so no new
 * view in main.ts). The saved gladiator picks up to two wards, then walks the map room by room: fights on the vault's
 * floor without a crowd (the hero with the action bar, a ward by its own AI), traps, chests, shrines, events and Old
 * Mikołaj. Leaving takes the loot home; falling keeps half. Leaving the page mid-run gives up the run: nothing changes.
 */
export async function showDungeon(context: SceneContext): Promise<SceneUpdate | undefined> {
  const { world, params, add, rigs, kit, app } = context;
  const saved = await loadSavedGladiator();
  if (!saved) {
    location.search = '?view=creator';
    return undefined;
  }
  const def = findDungeon(params.get('dungeon') ?? '') ?? DUNGEONS[0];
  let career: SavedCharacter = saved;

  const stage = new Container();
  world.addChild(stage);
  stage.addChild(await dungeonBackdrop(def.surroundings, def.picture));
  const pelvisY = FEET_Y - PELVIS_ABOVE_FEET * UNIT;
  const shadows = [0, 1].map(() => {
    const g = new Sprite(groundShadowTexture());
    g.anchor.set(0.5); g.blendMode = 'multiply'; g.tint = 0x3a2a1e;
    g.width = 5.2 * UNIT; g.height = 1.3 * UNIT;
    stage.addChild(g);
    return g;
  });
  const P = await add(career.look, LAYOUT.left, pelvisY, UNIT, 1, stage, 0);
  const E = await add(DEFAULT_LOOK, W - LAYOUT.left, pelvisY, UNIT, -1, stage, 0.7);
  // the rival steps in only for a fight
  E.view.visible = false;
  shadows[1].visible = false;
  const fx = new FxLayer();
  stage.addChild(fx);
  const empty = { name: '', health: 1, energy: 1, stats: { maxHealth: 1, maxEnergy: 1 } };
  await loadCanvasKit();
  const hud = new CombatHud({ fighters: { player: empty, enemy: empty } }, W, H);
  world.addChild(hud);
  hud.visible = false;
  const presenter = new CombatPresenter({
    fighters: { player: rigs.find((r) => r.rig === P)!.anim!, enemy: rigs.find((r) => r.rig === E)!.anim! },
    fx, unit: UNIT, layout: LAYOUT, floorY: FEET_Y, sound: true, renderer: app.renderer,
    onState: (s) => hud.setState(s),
  });
  let choose: ((action: CombatAction | CombatSlotAction | TargetedAttack) => void) | null = null;
  const menu = new ActionBar((action) => {
    const resolve = choose;
    choose = null;
    resolve?.(action);
  });
  stage.on('destroyed', () => menu.destroy());
  menu.setVisible(false);
  const heroPicker: ActionPicker = (state, options, slots) => new Promise((resolve) => {
    choose = resolve;
    const zones = (['quick', 'normal', 'power'] as const).flatMap((a) => getAttackZoneOptions(state, a));
    menu.open(options, slots, { zones, armour: state.fighters.enemy.armourByZone }, state.fighters.player.net === true, state.fighters.player.techniques);
  });
  context.ui.innerHTML = '';

  const wards = wardsOf(career);
  const names = new Map(wards.map((w) => [w.id, w.name]));

  /** one room's fight on the vault floor; returns the outcome for the core */
  const fight = async (run: DungeonRun, fighterId: string): Promise<{ won: boolean; health: number }> => {
    const foe = roomFoe(run, run.at!);
    const ward: Ward | undefined = wards.find((w) => w.id === fighterId);
    const aura = partyAura(run, fighterId);
    let setup: FighterSetup;
    let look: Look;
    if (ward) {
      const base = wardFighter(ward);
      const member = run.party.find((p) => p.id === ward.id)!;
      setup = { ...base, health: Math.max(1, member.health), attributes: { ...ward.attributes, guard: ward.attributes.guard + aura } };
      look = ward.look;
    } else {
      setup = {
        name: career.name, level: career.level, attributes: { ...career.attributes, guard: career.attributes.guard + aura },
        equipment: careerLoadout(career), skills: career.skills, health: run.health, slots: templeCombatSlots(career.inventory),
        // the First Step's tomb shuts the Masters' techniques out
        techniques: def.noTechniques ? [] : learnedTechniques(storyOf(career)),
      };
      look = career.look;
    }
    await P.setLook(drawableLook(kit, look));
    await E.setLook(drawableLook(kit, foe.look));
    // the boss (#61) fights in two phases
    let start = createCombat(Math.floor(Math.random() * 1e9), setup,
      { name: foe.name, level: foe.level, attributes: foe.attributes, equipment: foe.equipment, ...(foe.boss && { boss: {} }) });
    // knee-deep water soaks whoever steps in first
    if (def.surroundings === 'water') start = applyCombatStatus(start, 'player', 'soaked');
    presenter.reset(start);
    E.view.visible = shadows[1].visible = true;
    hud.visible = true;
    if (!ward) menu.setVisible(true);
    const seed = Math.floor(Math.random() * 1e9);
    const room = roomOf(run, run.at)!;
    const outcome = await runFight(start, {
      pickers: {
        player: ward ? aiPicker(ORDER_PROFILE[naturalOrder(ward)], seed) : heroPicker,
        enemy: aiPicker(room.kind === 'fight' ? 'defender' : 'aggressor', seed ^ 0x85ebca6b),
      },
      present: (events, after) => {
        if (events.some((e) => e.type === 'phase')) showNotice(foe.name, 'Enraged', 'Wounded, it comes on harder and faster, and hardly guards any more.');
        return presenter.present(events, after);
      },
      pause: (next: FighterSide) => (next === 'enemy' || ward ? pause(ENEMY_PAUSE) : Promise.resolve()),
    });
    menu.close();
    menu.setVisible(false);
    await pause(1.2);
    hud.visible = false;
    E.view.visible = shadows[1].visible = false;
    return { won: outcome.state.winner === 'player', health: outcome.state.fighters.player.health };
  };

  void (async () => {
    const party = await openDungeonStart(def, wards);
    if (!party) {
      location.search = '?view=town';
      return;
    }
    let run = startRun(career, def.id, Math.floor(Math.random() * 0xffffffff),
      party.map((id) => ({ id, health: wardFighter(wards.find((w) => w.id === id)!).health ?? 1 })));
    while (!run.ended) {
      const pick = await openDungeonMap(run, def, names);
      if (pick === 'leave') {
        run = leaveRun(run);
        break;
      }
      run = enterRoom(run, pick);
      const room = roomOf(run, run.at)!;
      switch (room.kind) {
        case 'fight': case 'elite': case 'boss': {
          const foe = roomFoe(run, room.id).name;
          const who = await chooseFighter(run, names, foe);
          const result = await fight(run, who);
          run = afterRoomFight(run, who, result.won, result.health);
          if (who !== 'hero' && !result.won) await openRoomNote(`${names.get(who)} is beaten`, `${names.get(who)} is carried back to the entrance. The rest of you go on.`);
          break;
        }
        case 'trap': {
          const sprung = springTrap(run, career.attributes, Math.random());
          run = sprung.run;
          await openRoomNote('A trap', sprung.slipped ? 'A loose stone, a click, and you are already past it.' : `It catches you: ${sprung.damage} health lost.`);
          break;
        }
        case 'chest': case 'treasure': {
          const found = openChest(run, Math.random());
          run = found.run;
          await openRoomNote(ROOM_NAMES[room.kind], `${found.gold} gold${found.potion ? ' and a healing draught' : ''}.`);
          break;
        }
        case 'shrine':
          run = restAtShrine(run);
          await openRoomNote('A shrine', 'Cold water, a candle stub, a moment of quiet. You feel stronger.');
          break;
        case 'event': {
          const ev = roomEvent(run, Math.random());
          run = ev.run;
          const text = { coins: 'A purse in the dust, still heavy.', spring: 'A clear spring. You drink and wash the cuts.', collapse: 'The ceiling gives. You get out bruised.', nothing: 'Bones, old ones. Nothing else.' }[ev.event];
          await openRoomNote('Something in the dark', text);
          break;
        }
        case 'merchant': {
          if (!run.gift) {
            run = mikolaj(run, false).run;
            await openRoomNote('Old Mikołaj', '“For the road,” he says, and puts a draught in your hand. “Nobody leaves my crate empty-handed.”');
          }
          if (await openMikolaj(run) === 'buy') run = mikolaj(run, true).run;
          break;
        }
      }
    }
    await openDungeonLoot(run, def);
    career = settleRun(career, run);
    await saveGame(career).catch(() => undefined);
    // Brann's trial won (#313): that night the Grey Hand comes for him, and for you
    if (brannFallDue(career)) {
      await playStory(BRANN_FALLS);
      career = brannFalls(career);
      await saveGame(career).catch(() => undefined);
    }
    // the Grey Hand beaten in the Tombs Under the Dune (#314): the mask comes off
    if (maskDue(career)) {
      await playStory(THE_MASK);
      career = unmask(career);
      await saveGame(career).catch(() => undefined);
    }
    // the Crypts Under the Arena cleared (#315): Corvin's ledgers
    if (ledgersDue(career)) {
      await playStory(THE_LEDGERS);
      career = readLedgers(career);
      await saveGame(career).catch(() => undefined);
    }
    // the Tomb of the First Step cleared (#316): his last scroll
    if (scrollDue(career)) {
      await playStory(THE_LAST_SCROLL);
      career = readScroll(career);
      await saveGame(career).catch(() => undefined);
    }
    location.search = '?view=town';
  })();

  return (dt) => {
    hud.setPanelScale(Math.min(1.6, hudScaleFor(world.scale.x) * textScale()));
    hud.update(dt);
    fx.update(dt);
    const gap = hud.panelGap;
    const s = world.scale.x;
    menu.place({
      left: world.position.x + gap.left * s, right: world.position.x + gap.right * s, bottom: world.position.y + gap.bottom * s,
      ceiling: 6, floor: world.position.y + (FEET_Y - 11.5 * UNIT * Math.max(P.stature, E.stature)) * s,
    });
    for (const [rig, g] of [[P, shadows[0]], [E, shadows[1]]] as const) {
      g.position.set(rig.view.x + 0.35 * UNIT * rig.facing, FEET_Y);
      g.width = 5.2 * rig.scale;
    }
  };
}
