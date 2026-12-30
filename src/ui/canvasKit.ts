/**
 * What the canvas needs to look like the HTML menus (wood.css): the Alegreya face and the wooden frames as textures.
 * Scenes await `loadCanvasKit()` before they make their first text, because Pixi measures a text once, with the font
 * it finds at that moment. Without the files everything still works: Georgia, and buttons drawn as plain shapes.
 */
import { Assets, NineSliceSprite, Texture } from 'pixi.js';
import './wood.css';

export const FONT = 'Numerals, Alegreya, Georgia, serif';

/** frame → its slices in the picture's pixels: left/right, top/bottom (the same as in wood.css) */
const FRAMES = { button: [68, 56], button_red: [68, 56], plank: [30, 30] } as const;
export type WoodFrame = keyof typeof FRAMES;

const textures = new Map<WoodFrame, Texture>();
let loading: Promise<void> | null = null;

export function loadCanvasKit(): Promise<void> {
  loading ??= Promise.allSettled([
    ...['700 20px Alegreya', 'italic 400 20px Alegreya'].map((font) => document.fonts.load(font)),
    document.fonts.load('700 20px Numerals', '0123456789/'),
    ...(Object.keys(FRAMES) as WoodFrame[]).map(async (name) => {
      textures.set(name, await Assets.load<Texture>(`${import.meta.env.BASE_URL}ui/wood/${name}.png`));
    }),
  ]).then(() => undefined);
  return loading;
}

/** a wooden frame `w`×`h` with its top left corner at (0, 0); `scale` sizes the corners. null = the picture is not here */
export function woodFrame(name: WoodFrame, w: number, h: number, scale: number): NineSliceSprite | null {
  const texture = textures.get(name);
  if (!texture) return null;
  const [x, y] = FRAMES[name];
  const frame = new NineSliceSprite({ texture, leftWidth: x, rightWidth: x, topHeight: y, bottomHeight: y, width: w / scale, height: h / scale });
  frame.scale.set(scale);
  return frame;
}
