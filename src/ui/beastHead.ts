import type { BeastKind } from '../data/beasts';
import type { KitJson } from '../rig/PaperRig';

const heads = new Map<BeastKind, Promise<HTMLCanvasElement>>();

const image = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

/**
 * A beast's head for portraits (#60): every sprite on its kit's head bone (the lion's mane behind its head), laid at
 * their pivots on one canvas, facing right. Drawn once per beast.
 */
export function beastHead(kind: BeastKind): Promise<HTMLCanvasElement> {
  let made = heads.get(kind);
  if (made) return made;
  made = (async () => {
    const base = `${import.meta.env.BASE_URL}chars/beasts/${kind}`;
    const json: KitJson = await (await fetch(`${base}/kit.json`)).json();
    const pieces = json.layers.filter((l) => l.bone === 'head').map((l) => ({ key: `body_${l.piece}`, sprite: json.sprites[`body_${l.piece}`] }));
    const imgs = await Promise.all(pieces.map((p) => image(`${base}/sprites/${p.key}.png`)));
    // the bounds of every piece around the shared pivot (the neck joint)
    let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    for (const { sprite } of pieces) {
      x0 = Math.min(x0, -sprite.pivot[0]); y0 = Math.min(y0, -sprite.pivot[1]);
      x1 = Math.max(x1, sprite.w - sprite.pivot[0]); y1 = Math.max(y1, sprite.h - sprite.pivot[1]);
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(x1 - x0);
    canvas.height = Math.ceil(y1 - y0);
    const g = canvas.getContext('2d')!;
    pieces.forEach(({ sprite }, i) => g.drawImage(imgs[i], -x0 - sprite.pivot[0], -y0 - sprite.pivot[1]));
    return canvas;
  })();
  heads.set(kind, made);
  return made;
}
