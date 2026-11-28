/** What the town lends its league window (src/ui/leagues.ts): the fighters' faces and a fight's arena behind it. */
import { Container } from 'pixi.js';
import { PaperRig } from '../rig/PaperRig';
import type { LeagueStage } from '../ui/leagues';
import { buildArenaStage } from './arenaStage';
import type { SceneContext } from './common';
import { liveCrowd } from './liveCrowd';

/** the portrait's window on the puppet, rig units around the pelvis (y up): the head and a bit of the shoulders */
const HEAD = { x0: -2.0, y0: 2.7, x1: 2.8, y1: 7.5 } as const;

export interface TownLeagueStage extends LeagueStage {
  /** call every frame with the seconds passed: it moves the crowd while the arena is open */
  tick: (dt: number) => void;
}

/** `hide` are the town's own layers: they step aside while the arena stands in front of them. */
export function leagueStage({ kit, app, world }: Pick<SceneContext, 'kit' | 'app' | 'world'>, hide: readonly Container[]): TownLeagueStage {
  const rig = new PaperRig(kit, { scale: 90, facing: 1 });
  rig.crop(HEAD.x0, HEAD.y0, HEAD.x1, HEAD.y1);
  // one puppet draws every face: the calls wait for each other
  let queue: Promise<unknown> = Promise.resolve();
  let crowd: ((dt: number) => void) | undefined;
  return {
    portrait: (look) => {
      const job = queue.then(async () => {
        await rig.setLook(look);
        rig.render(app.renderer);
        return app.renderer.extract.canvas({ target: rig.view }) as HTMLCanvasElement;
      });
      queue = job.catch(() => undefined);
      return job;
    },
    openArena: async () => {
      const root = new Container();
      const arena = await buildArenaStage(root);
      world.addChild(root);
      for (const layer of hide) layer.visible = false;
      crowd = liveCrowd(arena);
      return () => {
        crowd = undefined;
        for (const layer of hide) layer.visible = true;
        root.destroy({ children: true });
      };
    },
    tick: (dt) => crowd?.(dt),
  };
}
