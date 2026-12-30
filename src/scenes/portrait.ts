import { woodFrame } from '../ui/canvasKit';
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { beastHead } from '../ui/beastHead';
import type { Look } from '../rig/PaperRig';
import { fittedText } from '../ui/paperWidgets';
import { Portrait } from '../ui/portrait';
import type { SceneContext } from './common';
import type { BeastKind } from '../data/beasts';

export const PORTRAIT_W = 420;
export const PORTRAIT_H = 500;

export interface PortraitSubject {
  readonly name: string;
  readonly look: Look;
  /** a beast from the menagerie (#60): framed by its own head */
  readonly beast?: BeastKind;
}

/**
 * Framed head-and-shoulders portrait (#25) at (x, y) with a name plate under it. The puppet is drawn once,
 * not every frame; destroying `root` frees it.
 */
export async function portraitCard(root: Container, { kit, app }: Pick<SceneContext, 'kit' | 'app'>, who: PortraitSubject,
  subtitle: string, x: number, y: number, facing: 1 | -1): Promise<Container> {
  const portrait = who.beast ? await beastPortrait(who.beast, facing)
    : await Portrait.create(kit, app.renderer, who.look, { width: PORTRAIT_W, height: PORTRAIT_H, facing });
  portrait.position.set(x, y);
  root.addChild(portrait);

  const cx = x + PORTRAIT_W / 2;
  const plateY = y + PORTRAIT_H + 26;
  const tag = woodFrame('button', PORTRAIT_W, 100, 0.85) ?? new Graphics().roundRect(0, 0, PORTRAIT_W, 100, 8).fill(0x694630);
  tag.position.set(x, plateY - 2);
  root.addChild(
    tag,
    fittedText(who.name, cx, plateY + 32, PORTRAIT_W - 120, { fontSize: 38, fontWeight: 'bold', fill: '#fff0cb' }),
    fittedText(subtitle, cx, plateY + 72, PORTRAIT_W - 120, { fontSize: 24, fill: '#f4d3a7' }),
  );
  return portrait;
}

/** a beast's portrait (#60): its head sprite in the same frame size, on a warm ground */
async function beastPortrait(kind: BeastKind, facing: 1 | -1): Promise<Container> {
  const card = new Container();
  card.addChild(new Graphics().roundRect(0, 0, PORTRAIT_W, PORTRAIT_H, 10).fill(0x5a3a24).stroke({ color: 0xb58758, width: 4 }));
  const tex = Texture.from(await beastHead(kind));
  const head = new Sprite(tex);
  head.anchor.set(0.5);
  const k = Math.min((PORTRAIT_W - 60) / tex.width, (PORTRAIT_H - 80) / tex.height);
  head.scale.set(k * facing, k);
  head.position.set(PORTRAIT_W / 2, PORTRAIT_H / 2);
  card.addChild(head);
  return card;
}
