import { FONT, loadCanvasKit } from '../ui/canvasKit';
import { icon, type IconName } from '../ui/icons';
import { ColorMatrixFilter, Container, Graphics, Sprite, Text } from 'pixi.js';
import { t } from '../i18n';
import { whereabouts } from '../core/travel';
import { findPlace } from '../data/kingdom';
import type { Texture } from 'pixi.js';
import { startMusic } from '../audio/music';
import { saveGame } from '../core/save';
import type { SavedCharacter } from '../core/save';
import { addFonts } from '../ui/counter';
import { lookPreview } from '../ui/lookPreview';
import { BUILDINGS, visitBuilding } from '../ui/town';
import { openDialogue } from '../ui/dialogue';
import { useLeagueStage } from '../ui/leagues';
import { DIALOGUES } from '../data/dialogues';
import { townNote } from '../ui/townRules';
import { DEFAULT_LOOK } from '../rig/PaperRig';
import { drawableLook, groundShadowTexture } from './common';
import type { SceneContext } from './common';
import { leagueStage } from './leagueStage';
import { loadSavedGladiator } from './savedGladiator';
import { schoolReport, settleSchool } from '../core/wardFights';
import { missionReport, returnMissions } from '../core/missions';
import type { Dialogue } from '../core/dialogue';
import { openWarTable } from '../ui/warTable';
import { ludusOpen } from '../core/ludus';
import { showNotice } from '../ui/achievementToast';
import { TownBackdrop } from './townBackdrop';

/** where the gladiator stands: on the road below the arena steps, small enough to fit the forum */
const PLAYER = { x: 960, feet: 1000, scale: 21 };
const PELVIS_ABOVE_FEET = 5.2;

/**
 * An alpha hit test for a building layer: the rectangles in town.json overlap a lot (the tholos stands in front of the
 * arch), so the pointer belongs to the topmost building whose paper is really under it.
 */
function alphaHitArea(tex: Texture) {
  const w = Math.round(tex.frame.width), h = Math.round(tex.frame.height);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(tex.source.resource as CanvasImageSource, -tex.frame.x, -tex.frame.y);
  const alpha = g.getImageData(0, 0, w, h).data;
  return { contains: (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && alpha[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 100 };
}

/** paper tag with the building's name, what it is for and the gladiator's state there */
class PlaceTag extends Container {
  private readonly paper = new Graphics();
  private readonly title = new Text({ text: '', style: { fontFamily: FONT, fontSize: 34, fontWeight: 'bold', fill: '#3a2320' } });
  private readonly purpose = new Text({ text: '', style: { fontFamily: FONT, fontSize: 22, fontStyle: 'italic', fill: '#5c3a24' } });
  private readonly note = new Text({ text: '', style: { fontFamily: FONT, fontSize: 22, fill: '#8b3324' } });

  constructor() {
    super();
    this.addChild(this.paper, this.title, this.purpose, this.note);
    for (const t of [this.title, this.purpose, this.note]) t.anchor.set(0.5, 0);
    this.visible = false;
  }

  show(name: string, purpose: string, note: string, cx: number, top: number, ceiling: number) {
    this.title.text = name;
    this.purpose.text = purpose;
    this.note.text = note;
    const w = Math.max(this.title.width, this.purpose.width, this.note.width) + 48;
    const h = 30 + this.title.height + this.purpose.height + (note ? this.note.height + 4 : 0);
    this.title.position.set(0, 12);
    this.purpose.position.set(0, 14 + this.title.height);
    this.note.position.set(0, 18 + this.title.height + this.purpose.height);
    this.note.visible = !!note;
    this.paper.clear()
      .roundRect(-w / 2 + 5, 7, w, h, 10).fill({ color: 0x3a2320, alpha: 0.35 })
      .roundRect(-w / 2, 0, w, h, 10).fill(0xf6ecd6).stroke({ color: 0xb98350, width: 3 })
      .poly([-12, h, 12, h, 0, h + 14]).fill(0xf6ecd6);
    // above the building, kept on the screen and below the town bar
    this.position.set(Math.max(w / 2 + 12, Math.min(1920 - w / 2 - 12, cx)), Math.max(ceiling + 12, top - h - 22));
    this.visible = true;
  }
}

/**
 * `?view=town`: the port of Brackwater as the game's hub (#30). The animated town (#29) with the saved gladiator on the road;
 * pointing at a building lights it up and shows what it is for, a click (or ←/→ and Enter) opens its screen, and the
 * arena opens the leagues, from where a bout goes to the arena and back here. Gear (the pack) and the menu are
 * buttons, they have no building. Escape goes back to the title.
 * Dev: `&time=0..1` start phase, `&day=<s>` length of a day, `&freeze` stops the clock, `&dialogue=<id>` opens a dialogue
 * (src/data/dialogues, #292) over the town, e.g. `&dialogue=old-hask`.
 */
export async function showTown({ app, world, params, add, kit, ui }: SceneContext) {
  await loadCanvasKit();
  const saved = await loadSavedGladiator();
  if (!saved && !params.has('preview')) {
    location.search = '?view=creator';
    return;
  }
  let gladiator: SavedCharacter | null = saved;
  const cards: Dialogue[] = [];
  // the school's days since the last visit (#303): the wards' bouts, Ledger Day; the evening report as a notice
  if (gladiator) {
    const school = settleSchool(gladiator, Math.floor(Math.random() * 0xffffffff));
    if (school.days.length) {
      gladiator = school.character;
      await saveGame(gladiator).catch(() => undefined);
      const report = schoolReport(school.days);
      if (report) showNotice('Ludus', school.days.length > 1 ? `${school.days.length} days at the school` : 'The school’s day', report);
    }
  }
  // missions back from the Map Table (#305), after the school's days they were away for: their event cards one by one
  if (gladiator) {
    const back = returnMissions(gladiator);
    if (back.returned.length) {
      gladiator = back.character;
      await saveGame(gladiator).catch(() => undefined);
      showNotice('Map Table', back.returned.length > 1 ? 'Missions are back' : 'A mission is back', missionReport(back.returned)!);
      cards.push(...back.returned.map((r) => r.card));
    }
  }

  const time = Number(params.get('time'));
  const day = Number(params.get('day'));
  const town = await TownBackdrop.load(import.meta.env.BASE_URL, {
    phase: params.has('time') && Number.isFinite(time) ? time : undefined,
    daySeconds: day > 0 ? day : undefined,
    frozen: params.has('freeze'),
  });
  world.addChild(town);
  (window as unknown as { __town: TownBackdrop }).__town = town;
  // the quiet town theme (#73)
  startMusic('town');

  // the gladiator on the road, with a soft shadow under the feet
  const people = new Container();
  world.addChild(people);
  const shadow = new Sprite(groundShadowTexture());
  shadow.anchor.set(0.5);
  shadow.blendMode = 'multiply';
  shadow.tint = 0x8a5a48;
  shadow.width = 5 * PLAYER.scale;
  shadow.height = 1.3 * PLAYER.scale;
  shadow.position.set(PLAYER.x + 6, PLAYER.feet);
  people.addChild(shadow);
  const hero = await add(gladiator?.look ?? DEFAULT_LOOK, PLAYER.x, PLAYER.feet - PELVIS_ABOVE_FEET * PLAYER.scale, PLAYER.scale, 1, people, 0.3);

  const tag = new PlaceTag();
  world.addChild(tag);

  // the buildings that open screens, left to right for the arrow keys
  const places = town.manifest.buildings
    .filter((b) => BUILDINGS.some((p) => p.id === b.id))
    .sort((a, b) => a.x + a.w / 2 - (b.x + b.w / 2));
  const bright = new ColorMatrixFilter();
  bright.brightness(1.18, false);
  let hovered: string | null = null;
  let busy = false;

  const highlight = (id: string | null) => {
    if (hovered) town.buildings.get(hovered)!.filters = null;
    hovered = id;
    if (!id) { tag.visible = false; return; }
    const sprite = town.buildings.get(id)!;
    sprite.filters = [bright];
    const b = town.manifest.buildings.find((q) => q.id === id)!;
    const place = BUILDINGS.find((p) => p.id === id)!;
    // the bar is HTML: on a phone it covers far more of the scene than on a desktop
    const barBottom = document.querySelector('.town-bar')?.getBoundingClientRect().bottom ?? 0;
    const ceiling = world.toLocal({ x: 0, y: barBottom - app.canvas.getBoundingClientRect().top }).y;
    tag.show(b.name, place.purpose, gladiator ? place.note(gladiator) : '', b.x + b.w / 2, b.y, ceiling);
  };

  const tryOn = lookPreview(kit, app.renderer);
  // the league window (the arena building) stands in front of a fight's arena, with the fighters' faces on its road
  const leagues = leagueStage({ kit, app, world }, [town, people]);
  useLeagueStage(leagues);
  const visit = async (id: string) => {
    if (busy || !gladiator) return;
    busy = true;
    highlight(null);
    bar.hidden = true;
    const before = gladiator;
    gladiator = await visitBuilding(id, gladiator, saveGame, tryOn);
    if (gladiator.look !== before.look) await hero.setLook(drawableLook(kit, gladiator.look));
    hud();
    bar.hidden = false;
    busy = false;
  };

  for (const b of places) {
    const sprite = town.buildings.get(b.id)!;
    sprite.eventMode = 'static';
    sprite.cursor = 'pointer';
    sprite.hitArea = alphaHitArea(sprite.texture);
    sprite.on('pointerover', () => { if (!busy) highlight(b.id); });
    sprite.on('pointerout', () => { if (hovered === b.id) highlight(null); });
    sprite.on('pointertap', () => void visit(b.id));
  }

  // top bar: who is in town, the gold, and the places without a building
  ui.innerHTML = '';
  const bar = document.createElement('div');
  bar.className = 'town-bar';
  const sign = (name: IconName) => `<span class="town-bar__sign">${icon(name)}</span>`;
  bar.innerHTML = `<span class="town-bar__who"><b></b><small></small></span>
    <span class="town-bar__gold">${icon('coin')}<b></b><span class="town-bar__sr">gold</span></span>
    <button type="button" data-act="ludus" hidden>${sign('shield')}${t('town.ludus')}</button><button type="button" data-act="home">${sign('home')}${t('town.home')}</button><button type="button" data-act="book">${sign('book')}${t('town.book')}</button><button type="button" data-act="map">${sign('map')}${t('town.map')}</button><button type="button" data-act="gear">${sign('bag')}${t('town.gear')}</button><button type="button" data-act="menu">${sign('menu')}${t('town.menu')}</button>`;
  addFonts();
  document.body.append(bar);
  const hud = () => {
    bar.querySelector('.town-bar__who b')!.textContent = gladiator ? gladiator.name : 'Preview';
    // where the gladiator is (#68): the cart may have taken them north
    bar.querySelector('.town-bar__who small')!.textContent = gladiator ? `${t('town.level', { level: gladiator.level })} · ${findPlace(whereabouts(gladiator))!.name}` : '';
    const gold = bar.querySelector<HTMLElement>('.town-bar__gold')!;
    gold.hidden = !gladiator;
    gold.querySelector('b')!.textContent = gladiator ? String(gladiator.gold) : '';
    bar.title = gladiator ? townNote(gladiator) : '';
    // the ludus opens after the Silver league (#302)
    bar.querySelector<HTMLElement>('[data-act="ludus"]')!.hidden = !(gladiator && ludusOpen(gladiator));
  };
  hud();
  bar.addEventListener('click', (e) => {
    const act = (e.target as HTMLElement).closest('button')?.dataset.act;
    if (act === 'gear' || act === 'home' || act === 'book' || act === 'ludus' || act === 'map') void visit(act);
    else if (act === 'menu') location.search = '?view=title';
  });

  // the returned missions' event cards (#305), then the Map Table when the address asks for it (`&wartable`)
  if (gladiator && (cards.length || params.has('wartable'))) {
    busy = true;
    bar.hidden = true;
    void (async () => {
      for (const card of cards) gladiator = await openDialogue(gladiator!, card, saveGame);
      if (params.has('wartable')) gladiator = await openWarTable(gladiator!, saveGame);
      busy = false;
      bar.hidden = false;
      hud();
    })();
  }

  // a dialogue asked for in the address (#292): over the town, with the saved gladiator
  const talk = DIALOGUES[params.get('dialogue') ?? ''];
  if (talk && gladiator) {
    busy = true;
    bar.hidden = true;
    void openDialogue(gladiator, talk, saveGame).then((after) => {
      gladiator = after;
      hud();
      bar.hidden = false;
      busy = false;
    });
  }

  window.addEventListener('keydown', (e) => {
    if (busy) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const at = places.findIndex((p) => p.id === hovered);
      const next = at < 0 ? (e.key === 'ArrowRight' ? 0 : places.length - 1) : (at + (e.key === 'ArrowRight' ? 1 : -1) + places.length) % places.length;
      highlight(places[next].id);
    } else if (e.key === 'Enter' && hovered) void visit(hovered);
    else if (e.key === 'Escape') location.search = '?view=title';
    else return;
    e.preventDefault();
  });

  return (dt: number) => {
    leagues.tick(dt);
    town.update(dt);
    // the gladiator takes the light of the hour like the paper town around them
    hero.view.tint = town.state.tint;
    shadow.alpha = 0.35 + 0.65 * (1 - town.state.lights);
  };
}
