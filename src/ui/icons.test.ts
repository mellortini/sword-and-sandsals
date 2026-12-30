import { describe, expect, it } from 'vitest';
import script from '../../blender/wood_ui.py?raw';
import { ICONS, icon } from './icons';

describe('interface icons', () => {
  it('lists the cells of the rendered sheet in its order', () => {
    expect(/ICONS = '([^']+)'/.exec(script)![1].split(' ')).toEqual([...ICONS]);
  });
  it('points at the corners of the sheet', () => {
    expect(icon('sword')).toContain('background-position:0% 0%');
    expect(icon('trophy')).toContain('background-position:100% 100%');
  });
});
