/**
 * The kingdom's map (#68): the paper map (blender/world_map.py) with a pin on each of the five places. A locked place
 * stays on the map, greyed, and says why; an open one shows the road from where the hero is, its days and Bartek's
 * fare, and "Travel with Bartek" rolls the cart along the road and moves the hero there (core/travel). Escape or
 * "← Town" closes; ←/→ walk between the pins.
 */
import { KINGDOM, findPlace } from '../data/kingdom';
import type { PlaceId } from '../data/kingdom';
import type { SavedCharacter } from '../core/save';
import { fare, placeOpen, roadDays, roadTravelled, travel, travelRefusal, whereabouts } from '../core/travel';
import { storyOf } from '../core/story';
import './kingdomMap.css';

type Save = (character: SavedCharacter) => Promise<void>;

/** Bartek's word before a trip: the first time on a road, and every time after */
const BARTEK_FIRST = '“Hop on. Mind the sacks, and don’t mind the goat smell.”';
const BARTEK_AGAIN = '“Same road? Second trip’s cheaper.”';
const CART_MS = 1600;

const pct = (share: number) => `${(share * 100).toFixed(2)}%`;

export function openKingdomMap(character: SavedCharacter, save: Save): Promise<SavedCharacter> {
  const backdrop = document.createElement('div');
  backdrop.className = 'kmap';
  backdrop.innerHTML = `
    <div class="kmap__panel" role="dialog" aria-modal="true" aria-labelledby="kmTitle">
      <div class="kmap__head"><h3 id="kmTitle">The Kingdom</h3><span class="kmap__gold">Gold <b></b> · Day <b></b></span></div>
      <div class="kmap__sheet">
        <img class="kmap__picture" src="${import.meta.env.BASE_URL}world/kingdom_map.jpg" alt="" draggable="false">
        <svg class="kmap__roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line class="kmap__road"/></svg>
        <div class="kmap__pins" data-group="pins"></div>
        <div class="kmap__cart" aria-hidden="true">${CART_SVG}</div>
      </div>
      <div class="kmap__info" role="status"></div>
      <div class="kmap__actions">
        <button type="button" data-act="close">← Town</button>
        <button type="button" data-act="travel" class="kmap__go" hidden>Travel with Bartek</button>
      </div>
    </div>`;
  document.body.append(backdrop);
  const q = <T extends Element>(s: string) => backdrop.querySelector<T>(s)!;

  let current = character;
  let chosen: PlaceId = whereabouts(current);
  let moving = false;

  const placeCart = (id: PlaceId) => {
    const p = findPlace(id)!;
    const cart = q<HTMLElement>('.kmap__cart');
    cart.style.left = pct(p.at[0]);
    cart.style.top = pct(p.at[1]);
  };

  const render = () => {
    const here = whereabouts(current);
    const golds = backdrop.querySelectorAll('.kmap__gold b');
    golds[0].textContent = String(current.gold);
    golds[1].textContent = String(storyOf(current).day);
    q('.kmap__pins').innerHTML = KINGDOM.map((p) => {
      const open = placeOpen(current, p);
      const cls = ['kmap__pin', open ? '' : 'is-locked', p.id === here ? 'is-here' : '', p.id === chosen ? 'is-chosen' : ''].filter(Boolean).join(' ');
      return `<button type="button" class="${cls}" data-place="${p.id}" style="left:${pct(p.at[0])};top:${pct(p.at[1])}"
        aria-pressed="${p.id === chosen}"${open ? '' : ' aria-disabled="true"'}><span class="kmap__dot"></span><span class="kmap__name">${p.name}</span></button>`;
    }).join('');
    // the road from here to the chosen place
    const road = q<SVGLineElement>('.kmap__road');
    const [a, b] = [findPlace(here)!.at, findPlace(chosen)!.at];
    road.setAttribute('x1', String(a[0] * 100)); road.setAttribute('y1', String(a[1] * 100));
    road.setAttribute('x2', String(b[0] * 100)); road.setAttribute('y2', String(b[1] * 100));
    road.style.display = chosen === here ? 'none' : '';
    // what the chosen place is, and what the trip takes
    const place = findPlace(chosen)!;
    const go = q<HTMLButtonElement>('.kmap__go');
    const refusal = travelRefusal(current, chosen);
    let text = `<b>${place.name}</b> — ${place.blurb}`;
    if (chosen === here) text += '<br>You are here. Bartek’s cart waits by the gate.';
    else if (refusal === 'closed') text += `<br><i>${place.locked}</i>`;
    else {
      const days = roadDays(here, chosen);
      text += `<br>${days} days on the road · ${fare(current, chosen)} gold to Bartek. ${roadTravelled(current, chosen) ? BARTEK_AGAIN : BARTEK_FIRST}`;
      if (refusal === 'gold') text += '<br><i>Not enough gold for the fare.</i>';
    }
    q('.kmap__info').innerHTML = text;
    go.hidden = chosen === here || refusal === 'closed';
    go.disabled = refusal !== null;
    go.textContent = `Travel to ${place.name}`;
  };

  return new Promise((resolve) => {
    const keys = new AbortController();
    const close = () => {
      if (moving) return;
      keys.abort();
      backdrop.remove();
      resolve(current);
    };
    const choose = (id: PlaceId) => {
      chosen = id;
      render();
      q<HTMLElement>(`[data-place="${id}"]`).focus();
    };
    const go = async () => {
      if (moving || travelRefusal(current, chosen)) return;
      moving = true;
      backdrop.classList.add('is-moving');
      const cart = q<HTMLElement>('.kmap__cart');
      cart.style.transitionDuration = `${CART_MS}ms`;
      placeCart(chosen);
      await new Promise((r) => setTimeout(r, CART_MS));
      cart.style.transitionDuration = '0ms';
      current = travel(current, chosen);
      await save(current).catch(() => undefined);
      moving = false;
      backdrop.classList.remove('is-moving');
      render();
      q<HTMLElement>(`[data-place="${chosen}"]`).focus();
    };
    backdrop.addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest('button');
      if (!button || moving) return;
      if (button.dataset.act === 'close') close();
      else if (button.dataset.act === 'travel') void go();
      else if (button.dataset.place) choose(button.dataset.place as PlaceId);
    });
    window.addEventListener('keydown', (e) => {
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (moving) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const order = [...KINGDOM].sort((x, y) => x.at[0] - y.at[0]);
        const at = order.findIndex((p) => p.id === chosen);
        choose(order[(at + (e.key === 'ArrowRight' ? 1 : -1) + order.length) % order.length].id);
      }
    }, { capture: true, signal: keys.signal });
    placeCart(chosen);
    render();
    q<HTMLElement>(`[data-place="${chosen}"]`).focus();
  });
}

/** Bartek's cart: a paper wagon with a hooped cover and two wheels, drawn small over the map */
const CART_SVG = `<svg viewBox="0 0 64 44" width="64" height="44">
  <path d="M8 26 L56 26 L52 34 L12 34 Z" fill="#7a5436" stroke="#3e2a1c" stroke-width="1.5"/>
  <path d="M12 26 C12 8 52 8 52 26 Z" fill="#efe3c8" stroke="#8c7a5a" stroke-width="1.5"/>
  <path d="M24 12 L24 26 M32 10 L32 26 M40 12 L40 26" stroke="#c9b48c" stroke-width="1.2"/>
  <line x1="56" y1="30" x2="63" y2="27" stroke="#3e2a1c" stroke-width="2"/>
  <circle cx="18" cy="36" r="6" fill="#5a3e28" stroke="#2e2016" stroke-width="1.5"/>
  <circle cx="46" cy="36" r="6" fill="#5a3e28" stroke="#2e2016" stroke-width="1.5"/>
  <circle cx="18" cy="36" r="1.6" fill="#e0c890"/><circle cx="46" cy="36" r="1.6" fill="#e0c890"/>
</svg>`;
