import type { Dialogue } from '../../core/dialogue';
import { CORVIN_CONTRACT, MIRRA_FIRE } from './act1';
import { OLD_HASK } from './oldHask';
import { OLD_HASK_TRUTH } from './oldHaskTruth';

/** Every dialogue of the game by id (#292); a new one is a file here and a line below. */
export const DIALOGUES: Readonly<Record<string, Dialogue>> = {
  [OLD_HASK.id]: OLD_HASK,
  [OLD_HASK_TRUTH.id]: OLD_HASK_TRUTH,
  [CORVIN_CONTRACT.id]: CORVIN_CONTRACT,
  [MIRRA_FIRE.id]: MIRRA_FIRE,
};
