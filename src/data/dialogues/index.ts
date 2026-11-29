import type { Dialogue } from '../../core/dialogue';
import { CORVIN_CONTRACT, MIRRA_FIRE } from './act1';
import { BALE_CHAINS, MAGPIE_PAST, SORREL_JOINS } from './act2';
import { SEFA_OASIS, SORREL_SPY } from './act3';
import { LORD_HALE } from './act4';
import { LAST_CHOICE } from './finale';
import { OLD_HASK } from './oldHask';
import { OLD_HASK_TRUTH } from './oldHaskTruth';

/** Every dialogue of the game by id (#292); a new one is a file here and a line below. */
export const DIALOGUES: Readonly<Record<string, Dialogue>> = {
  [OLD_HASK.id]: OLD_HASK,
  [OLD_HASK_TRUTH.id]: OLD_HASK_TRUTH,
  [CORVIN_CONTRACT.id]: CORVIN_CONTRACT,
  [MIRRA_FIRE.id]: MIRRA_FIRE,
  [BALE_CHAINS.id]: BALE_CHAINS,
  [MAGPIE_PAST.id]: MAGPIE_PAST,
  [SORREL_JOINS.id]: SORREL_JOINS,
  [SEFA_OASIS.id]: SEFA_OASIS,
  [SORREL_SPY.id]: SORREL_SPY,
  [LORD_HALE.id]: LORD_HALE,
  [LAST_CHOICE.id]: LAST_CHOICE,
};
