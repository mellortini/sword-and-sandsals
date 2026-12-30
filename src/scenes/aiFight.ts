import { loadCanvasKit } from '../ui/canvasKit';
import { Container, Sprite } from 'pixi.js';
import { chooseAction } from '../core/ai';
import type { AiProfile } from '../core/ai';
import { saveGame } from '../core/save';
import type { SavedCharacter } from '../core/save';
import { ORDER_PROFILE, boutResult, naturalOrder, settleWardBout, startWardBout, wardOpponent, wardYields } from '../core/wardFights';
import type { WardOpponent, WardOrder } from '../core/wardFights';
import { wardsOf } from '../core/wards';
import type { Ward } from '../core/wards';
import { showNotice } from '../ui/achievementToast';
import '../ui/wardOrders.css';
import { loadSavedGladiator } from './savedGladiator';
import type { ActionPicker } from './turnLoop';
import { createCombat } from '../core/combat';
import type { FighterSide } from '../core/types';
import { summarizeFight } from '../ui/fightSummary';
import { FxLayer } from '../ui/fx';
import { startCrowd } from '../audio/crowd';
import { CombatHud } from '../ui/hud';
import { leaveFightOnEscape } from '../ui/leaveFight';
import { hudScaleFor } from '../ui/phone';
import { textScale } from '../ui/textSize';
import { CombatPresenter } from './combatPresenter';
import { FEET_Y, H, PELVIS_ABOVE_FEET, UNIT, W, groundShadowTexture, randomLook } from './common';
import type { SceneContext, SceneUpdate } from './common';
import { openFightResult } from './fightResult';
import { loadoutFromLook } from './preFight';
import { aiPicker, runFight } from './turnLoop';
import { buildArenaStage } from './arenaStage';
import { startMusic } from '../audio/music';
import { CameraJuice, applyCamera } from '../ui/cameraJuice';
import { reduceMotion } from '../ui/motion';
import { FIGHT_LAYOUT } from './combatPlan';
import { isBeastKind } from './common';
import type { BeastKind } from './common';
import { BEAST_OPPONENTS } from '../data/beasts';

const LAYOUT = FIGHT_LAYOUT;
/** seconds of breath before the next fighter acts */
const TURN_PAUSE = 0.5;

const profileParam = (v: string | null): AiProfile | undefined => (v === 'aggressor' || v === 'defender' ? v : undefined);

/**
 * `?view=aifight[&tier=N][&seed=S][&player=aggressor|defender][&enemy=…]`: both gladiators are driven by the enemy AI (#6)
 * through the fight loop, animated by CombatPresenter with the HUD; the result screen follows.
 * Fight again → a rematch with new seeds; Leave → title. The arena turn loop (#12) swaps the player's AI for the action bar (#147).
 * `&ward=<id>` watches a ward of the saved ludus (#303) against a league fighter of its level, with one order at a time:
 * Press, Hold back or Yield (keys P, H, Y). The result goes to the save like an automatic bout; then the town.
 */
export async function showAiFight(context: SceneContext): Promise<SceneUpdate> {
  await loadCanvasKit();
  const { world, params, ui, add, addBeast, rigs } = context;
  // a beast from the menagerie as the opponent (#60): `&beast=lion|bear`
  const beast = isBeastKind(params.get('beast')) ? params.get('beast') as BeastKind : undefined;
  // a boss of two phases (#61) as the opponent: `&boss=1`
  const boss = params.has('boss');
  const arena = new Container();
  world.addChild(arena);
  // the painted stands come alive (#52): over the backdrop, under the fighters
  const crowdFx = await buildArenaStage(arena);

  const tp = params.get('tier');
  const tier = tp ? Math.min(10, Math.max(1, +tp)) : undefined;
  let seed = params.has('seed') ? Math.floor(+params.get('seed')!) : Math.floor(Math.random() * 1e9);
  // a ward of the saved ludus, watched (#303)
  let career: SavedCharacter | null = null;
  let ward: Ward | undefined;
  let foe: WardOpponent | undefined;
  if (params.has('ward')) {
    career = await loadSavedGladiator();
    ward = career ? wardsOf(career).find((w) => w.id === params.get('ward')) : undefined;
    foe = ward && wardOpponent(seed >>> 0, ward);
  }
  const fighters = ward && foe ? {
    player: { name: ward.name, look: ward.look },
    enemy: { name: foe.ward.name, look: foe.ward.look },
  } : {
    player: { name: 'Crixus', look: randomLook(tier) },
    enemy: { name: 'Varro the Scarred', look: randomLook(tier) },
  };
  const profiles: Record<FighterSide, AiProfile> = {
    player: profileParam(params.get('player')) ?? 'aggressor',
    enemy: profileParam(params.get('enemy')) ?? 'defender',
  };

  const pelvisY = FEET_Y - PELVIS_ABOVE_FEET * UNIT;
  const gsh = groundShadowTexture();
  const shadows = [0, 1].map(() => {
    const g = new Sprite(gsh);
    g.anchor.set(0.5); g.blendMode = 'multiply'; g.tint = 0x8a5a48;
    g.width = 5.2 * UNIT; g.height = 1.3 * UNIT;
    arena.addChild(g);
    return g;
  });
  const P = await add(fighters.player.look, LAYOUT.left, pelvisY, UNIT, 1, arena, 0);
  const E = beast ? await addBeast(beast, W - LAYOUT.left, pelvisY, UNIT, -1, arena, 0.7)
    : await add(fighters.enemy.look, W - LAYOUT.left, pelvisY, UNIT, -1, arena, 0.7);
  const fx = new FxLayer();
  arena.addChild(fx);
  // the crowd murmurs while the arena is shown (#18); it fades out with the scene
  const crowd = startCrowd();
  // a quiet arena theme under it all (#73)
  const music = startMusic('arena');
  arena.on('destroyed', () => { crowd.stop(); music.stop(); });

  const empty = { name: '', health: 1, energy: 1, stats: { maxHealth: 1, maxEnergy: 1 } };
  const hud = new CombatHud({ fighters: { player: empty, enemy: empty } }, W, H);
  // the HUD stays still while the camera moves the arena under it (#75)
  world.addChild(hud);
  const camera = new CameraJuice(W, H, reduceMotion);
  const presenter = new CombatPresenter({
    crowdFx, camera,
    fighters: { player: rigs.find((r) => r.rig === P)!.anim!, enemy: rigs.find((r) => r.rig === E)!.anim! },
    fx, unit: UNIT, layout: LAYOUT, floorY: FEET_Y, sound: true, crowd,
    onState: (s) => hud.setState(s),
  });

  ui.innerHTML = '<a href="?view=title">title</a> · <a href="?view=aifight&player=aggressor&enemy=defender">aggressor vs defender</a> · '
    + '<a href="?view=aifight&player=aggressor&enemy=aggressor">aggressors</a> · <a href="?view=aifight&player=defender&enemy=defender">defenders</a>';

  // the one order a watched ward takes (#303): Press, Hold back, Yield
  let order: WardOrder = ward ? naturalOrder(ward) : 'press';
  let yielded = false;
  const stop = new AbortController();
  const ORDERS: readonly (readonly [WardOrder, string, string])[] = [['press', 'Press', 'P'], ['hold', 'Hold back', 'H'], ['yield', 'Yield', 'Y']];
  const showOrders = () => {
    const buttons = ORDERS.map(([id, label, key]) =>
      `<button type="button" data-order="${id}" aria-pressed="${order === id}" title="Key ${key}">${label}</button>`).join(' ');
    ui.innerHTML = `<span class="ward-orders" role="group" aria-label="Orders to ${ward!.name.replace(/[<>&"]/g, '')}">${buttons}</span>`;
  };
  const give = (next: WardOrder) => {
    if (yielded) return;
    order = next;
    showOrders();
  };
  if (ward) {
    showOrders();
    ui.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-order]');
      if (b) give(b.dataset.order as WardOrder);
    });
    const keys = new AbortController();
    arena.on('destroyed', () => keys.abort());
    const KEY_ORDER: Readonly<Record<string, WardOrder>> = { p: 'press', h: 'hold', y: 'yield' };
    window.addEventListener('keydown', (e) => {
      const next = KEY_ORDER[e.key.toLowerCase()];
      if (next) give(next);
    }, { signal: keys.signal });
  }
  /** the ward's AI follows the order; Yield, or a coward's nerve, ends the bout before its next action */
  const wardPicker = (seedAi: number): ActionPicker => {
    let rng = seedAi >>> 0;
    return async (state) => {
      if (ward && wardYields(state, ward, order)) {
        yielded = true;
        stop.abort();
        return 'rest';
      }
      const decision = chooseAction(state, ORDER_PROFILE[order === 'yield' ? 'hold' : order], rng);
      rng = decision.rngState;
      return decision.action;
    };
  };

  const pause = (sec: number) => new Promise<void>((r) => setTimeout(r, sec * 1000));
  // Escape asks before leaving, but only while a bout runs: the result screen has its own Escape (Leave)
  let fighting = false;
  leaveFightOnEscape(() => fighting);
  void (async () => {
    for (;;) {
      const start = ward && foe ? startWardBout(seed >>> 0, ward, foe) : createCombat(seed,
        { name: fighters.player.name, equipment: loadoutFromLook(fighters.player.look) },
        beast ? { ...BEAST_OPPONENTS[beast].setup } : { name: fighters.enemy.name, equipment: loadoutFromLook(fighters.enemy.look), ...(boss && { boss: {} }) });
      presenter.reset(start);
      fighting = true;
      const outcome = await runFight(start, {
        pickers: {
          player: ward ? wardPicker(seed ^ 0x9e3779b9) : aiPicker(profiles.player, seed ^ 0x9e3779b9),
          enemy: aiPicker(beast ? BEAST_OPPONENTS[beast].profile : foe?.profile ?? profiles.enemy, seed ^ 0x85ebca6b),
        },
        present: (events, after) => presenter.present(events, after),
        pause: () => pause(TURN_PAUSE),
        signal: stop.signal,
      });
      fighting = false;
      // let the death and victory poses land before the result covers them
      await pause(1.2);
      if (ward && foe && career) {
        // the watched bout goes to the save like an automatic one (#303)
        const settled = settleWardBout(career, boutResult(ward, foe, outcome.state, yielded), Math.random());
        await saveGame(settled.character).catch(() => undefined);
        const o = settled.outcome;
        const title = o.won ? `${o.name} wins · +${o.purse} gold on Ledger Day` : o.yielded ? `${o.name} yields` : `${o.name} is beaten`;
        const notes = [o.wound && `A ${o.wound} wound.`, o.died && `${o.name} will not fight again.`, o.entry && `Book of Duels: ${o.entry}.`];
        showNotice('Ludus', title, notes.filter(Boolean).join(' ') || `Against ${o.opponent}.`);
        await openFightResult(context, { ...fighters, summary: summarizeFight(outcome.events) });
        location.search = '?view=town';
        return;
      }
      const choice = await openFightResult(context, { ...fighters, summary: summarizeFight(outcome.events) });
      if (choice === 'leave') {
        location.search = '?view=title';
        return;
      }
      seed++;
    }
  })();

  return (dt) => {
    hud.setPanelScale(Math.min(1.6, hudScaleFor(world.scale.x) * textScale()));
    hud.update(dt);
    fx.update(dt); // damage numbers, MISS and BLOCK animate and fade only while ticked
    crowdFx.update(dt);
    applyCamera(arena, camera.update(dt), W, H);
    for (const [rig, g] of [[P, shadows[0]], [E, shadows[1]]] as const) {
      // a taller fighter's pelvis rests higher (stature): that is not a jump
      const lift = Math.max(0, (FEET_Y - PELVIS_ABOVE_FEET * rig.scale - rig.view.y) / UNIT);
      g.position.set(rig.view.x + 0.35 * UNIT * rig.facing, FEET_Y);
      g.alpha = Math.max(0.25, 1 - lift * 0.18);
      g.width = 5.2 * rig.scale;
    }
  };
}
