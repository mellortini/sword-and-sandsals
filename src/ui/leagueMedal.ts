/** The paper medals on the league banners (src/ui/leagues.ts), as SVG; a closed league's is grey with a padlock. */
import type { League } from '../core/leagues';

const METAL: Readonly<Record<League | 'kragmoor' | 'redsands' | 'aurelon', { dark: string; light: string; ribbon: string; numeral: string }>> = {
  bronze: { dark: '#c08046', light: '#e6b57c', ribbon: '#6b140c', numeral: 'I' },
  silver: { dark: '#aab4bc', light: '#e3e8ec', ribbon: '#2c486c', numeral: 'II' },
  gold: { dark: '#e0ac38', light: '#f8df8a', ribbon: '#2c5020', numeral: 'III' },
  champion: { dark: '#7a4a9a', light: '#b98fd8', ribbon: '#45215e', numeral: 'IV' },
  legend: { dark: '#e0ac38', light: '#fff0b8', ribbon: '#44285f', numeral: 'V' },
  // the northern region (#67): rain-dark iron
  kragmoor: { dark: '#5d6a72', light: '#a9b7bf', ribbon: '#23323a', numeral: 'N' },
  // the desert (#69): sun-baked copper
  redsands: { dark: '#b8613e', light: '#eab27a', ribbon: '#2f6a78', numeral: 'S' },
  // the capital (#315): royal gold on purple
  aurelon: { dark: '#d9b04a', light: '#fff0b8', ribbon: '#5a2a6a', numeral: 'A' },
};

const point = (angle: number, radius: number) => `${(50 + radius * Math.cos(angle)).toFixed(1)},${(62 + radius * Math.sin(angle)).toFixed(1)}`;

export function leagueMedal(league: League | 'kragmoor' | 'redsands' | 'aurelon', size: number, locked: boolean): string {
  const metal = locked ? { dark: '#8d8478', light: '#b3aa9c', ribbon: '#6e655a', numeral: '' } : METAL[league];
  const teeth = Array.from({ length: 32 }, (_, k) => point((Math.PI * k) / 16, k % 2 ? 33 : 38)).join(' ');
  const leaves = [1, -1].flatMap((side) => [-35, -8, 19, 46, 72].map((degrees) => {
    const a = (degrees * Math.PI) / 180;
    const x = (50 + side * 19 * Math.cos(a)).toFixed(1), y = (62 + 19 * Math.sin(a)).toFixed(1);
    return `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.2" fill="${metal.dark}" transform="rotate(${Math.round(side * (degrees + 90))} ${x} ${y})"/>`;
  })).join('');
  const centre = locked
    ? '<rect x="39" y="60" width="22" height="17" rx="3" fill="#4a433a"/><path d="M43 60v-6a7 7 0 0 1 14 0v6" fill="none" stroke="#4a433a" stroke-width="4"/>'
    : `${leaves}<text x="50" y="70" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="900" font-size="22" fill="#4a2a14">${metal.numeral}</text>`;
  return `<svg class="league-medal" width="${size}" height="${Math.round(size * 1.06)}" viewBox="0 0 100 106" aria-hidden="true">
    <path d="M30 0h17l10 36H40z" fill="${metal.ribbon}"/><path d="M70 0H53L43 36h17z" fill="${metal.ribbon}" opacity=".82"/>
    <polygon points="${teeth}" fill="${metal.dark}"/><circle cx="50" cy="62" r="28" fill="${metal.light}"/>${centre}</svg>`;
}
