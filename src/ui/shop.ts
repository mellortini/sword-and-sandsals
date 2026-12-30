/// <reference types="vite/client" />
import { goldHtml, icon, type IconName } from './icons';
import { LEAGUE_MAX_TIER } from '../core/leagues';
import type { League } from '../core/leagues';
import type { Shop } from '../core/shop';
import type { SavedCharacter } from '../core/save';
import { ITEMS } from '../data/equipment';
import { WEAPONS, WEAPON_FAMILIES } from '../data/weapons';
import { SHIELDS } from '../data/shields';
import { EQUIP_SLOTS } from '../rig/PaperRig';
import type { EquipSlot } from '../rig/PaperRig';
import { Counter } from './counter';
import type { LookPreview } from './lookPreview';
import { MANNEQUIN_CROP, MANNEQUIN_PARTS, itemPicture } from './shopPictures';
import { SHOP_NAMES, buyAndWear, compareWorn, ownedOfFamily, saleOffers, sell, shopLeague, shopOffers, vendorLine, wareCard } from './shopRules';
import type { SaleOffer } from './shopRules';
import { gearChange, lootView } from './lootRules';
import { weaponNote } from './gearRules';
import { buySpecial, todaysSpecial } from './shopRules';
import type { ShopMoment, ShopOffer } from './shopRules';

const REASON_TEXT: Readonly<Record<string, string>> = {
  'not-stocked': 'I don’t have that one on the rack yet.',
  'already-owned': 'You already have that one. Keep your gold.',
  'insufficient-gold': 'Not enough gold.',
  'not-owned': 'That item is no longer in your pack.',
  'wrong-shop': 'I only buy plain goods of my own trade.',
  'gold-limit': 'You cannot carry more gold.',
};

/** what hangs on the weaponsmith's wall, and the armourer's mannequin parts, in plain words */
const FAMILY_LABEL: Readonly<Record<string, string>> = { sword: 'Swords', axe: 'Axes', spear: 'Spears', hammer: 'Hammers', trident: 'Tridents' };
const SLOT_LABEL: Readonly<Record<EquipSlot | 'shield', string>> = { helmet: 'Helmet', shoulders: 'Shoulders', armor: 'Cuirass', greaves: 'Greaves', boots: 'Boots', shield: 'Shield' };
/** the armourer's mannequin parts: the five armour slots and the shield (#273) */
const ARMOURER_PARTS = [...EQUIP_SLOTS, 'shield'] as const;
/** every ware either shop has, to name and picture a good that is not on the rack yet */
const ALL_GOODS = [...WEAPONS, ...ITEMS, ...SHIELDS];

/**
 * Sizes a blade that is turned upright: its length follows the box's height, but a broad head (axe, hammer) never grows
 * wider than the box.
 */
function standUp(img: HTMLImageElement, tall: number, wide: number) {
  const box = img.parentElement!;
  const fit = () => {
    const slim = img.naturalWidth / Math.max(1, img.naturalHeight);
    img.style.width = `${Math.min(box.clientHeight * tall, box.clientWidth * wide * slim)}px`;
  };
  if (img.complete && img.naturalWidth) fit(); else img.onload = fit;
}

/** the catalogue of one wall section or mannequin part, every tier, cheapest first */
function section(shop: Shop, key: string): { id: string; tier: number }[] {
  if (shop === 'weaponsmith') return WEAPONS.filter((w) => w.family === key);
  return key === 'shield' ? [...SHIELDS] : ITEMS.filter((i) => i.slot === key);
}

/** the first league that sells a tier, for goods not on the rack yet */
function leagueFor(tier: number): string {
  const league = (Object.keys(LEAGUE_MAX_TIER) as League[]).find((l) => LEAGUE_MAX_TIER[l] >= tier);
  return league ? `${league[0].toUpperCase()}${league.slice(1)} league` : 'a later league';
}

const pic = (id: string, cls = '') => {
  const p = itemPicture(id);
  return p ? `<img class="${p.blade ? 'blade' : ''} ${cls}" src="${p.src}" alt="" loading="lazy">` : '';
};

/**
 * A shop (#205, logic in core #32) at the vendor's counter (#267). The weaponsmith's wall holds a sword, an axe, a spear
 * and a hammer (the gladiator's own, once bought): pick one to see every blade of that family. At the armourer's the
 * gladiator stands in the armour worn now, with a label on each part: pick one to see every piece for it; pointing at a
 * piece tries it on. Goods not sold in the gladiator's league yet show as dark shapes. A click opens the ware's card
 * (#408) with its numbers and price; its Buy button buys: armour goes straight on, a weapon into the pack (take it in
 * hand under Gear). Nothing the gladiator already has can be bought again. Sell lists what the shop buys back. The door (or Escape) leaves and saves what changed.
 */
const STAT_ICONS: readonly (readonly [string, IconName])[] = [
  ['damage', 'sword'], ['energy', 'energy'], ['weight', 'weight'], ['armour', 'shield'], ['block', 'shield'], ['level', 'star'], ['might', 'hammer'], ['reach', 'spear'],
];

export function openShop(
  shop: Shop, character: SavedCharacter, save: (character: SavedCharacter) => Promise<void>, preview?: LookPreview,
): Promise<SavedCharacter> {
  const counter = new Counter({
    building: shop, title: SHOP_NAMES[shop], gold: character.gold,
    tabs: [{ id: 'buy', label: 'Buy', icon: 'buy' }, { id: 'today', label: 'Today', icon: 'today' }, { id: 'sell', label: 'Sell', icon: 'sell' }],
  });
  const board = counter.board;
  const title = counter.root.querySelector<HTMLElement>('.counter__title')!;
  let draft = character;
  let tab: 'buy' | 'sell' | 'today' = 'buy';
  /** open wall section / mannequin part; null = the wall or the mannequin itself */
  let open: string | null = null;
  /** the ware whose card is open (#408); null = no card */
  let picked: string | null = null;
  let busy = false;
  const said: Partial<Record<ShopMoment, number>> = {};
  const say = (moment: ShopMoment) => {
    const n = said[moment] ?? 0;
    said[moment] = n + 1;
    counter.say(vendorLine(shop, moment, n));
  };
  const league = () => shopLeague(draft.level);

  // ---------------------------------------------------------------- the gladiator wears the armour, or a piece tried on
  const dress = preview?.armoured;
  let dressed = '';
  let dressId = 0;
  const putOn = (look: SavedCharacter['look']) => {
    const frame = board.querySelector<HTMLElement>('.mannequin');
    const key = JSON.stringify(look);
    if (!dress || !frame || key === dressed) return;
    dressed = key;
    const id = ++dressId;
    void dress(look).then((canvas) => {
      if (id !== dressId || !frame.isConnected) return;
      frame.querySelector('canvas')?.remove();
      frame.prepend(canvas);
    }).catch(() => undefined);
  };
  /** the look with a piece of armour or a shield tried on; anything else leaves the look as worn */
  const tried = (id: string): SavedCharacter['look'] => {
    const piece = ITEMS.find((i) => i.id === id);
    if (piece) return { ...draft.look, [piece.slot]: piece.tier };
    const shield = SHIELDS.find((i) => i.id === id);
    return shield ? { ...draft.look, shield: shield.tier } : draft.look;
  };
  /** what the gladiator shows when nothing is pointed at: the worn gear, or the piece whose card is open */
  const worn = () => (picked ? tried(picked) : draft.look);

  /** a pack piece offered for sale (#346): name, rarity and affixes, what the shop pays */
  const describeSale = (offer: SaleOffer) => {
    const view = lootView(offer.id);
    const rarity = view && view.rarity !== 'common' ? ` ${view.rarityLabel}.` : '';
    const affixes = view?.affixes.length ? `\n${view.affixes.join(', ')}.` : '';
    const price = offer.price === undefined ? '\nI don’t buy reworked pieces.' : `\nI’ll give you ${offer.price} gold for it.`;
    const rule = view?.rule ? `\n${view.rule}.` : '';
    return `${offer.name}.${rarity}${affixes}${rule}${price}`;
  };
  /** the rarity's colour on a sale card (#346) */
  const saleRarity = (id: string) => {
    const view = lootView(id);
    return view && view.rarity !== 'common' ? ` style="--rarity:${view.color}" data-rarity="${view.rarity}"` : '';
  };

  // ---------------------------------------------------------------- what the vendor says about a ware
  const wearLine = (note?: string) => !note ? ''
    : note.startsWith('needs') ? `\nIt ${note}.` : `\nYou can ${note.replace('wear from', 'wear it from')}.`;
  const describe = (id: string) => {
    const offer = shopOffers(draft, shop).find((o) => o.id === id);
    if (!offer) {
      const item = ALL_GOODS.find((i) => i.id === id)!;
      return `${item.name}.\nNot on my rack yet: I sell it from the ${leagueFor(item.tier)}.`;
    }
    const c = compareWorn(draft, id);
    const cmp = c ? (c.delta > 0 ? `+${c.delta}` : c.delta < 0 ? `−${-c.delta}` : '±0') + (c.worn ? ` against your ${c.worn}` : ', you wear nothing there') : '';
    return `${offer.name}, tier ${offer.tier}.\n${offer.stat}${cmp ? ` (${cmp})` : ''}.${weaponNote(id) ? `\n${weaponNote(id)}.` : ''}${wearLine(offer.wearNote)}`
      + (offer.owned ? `\nYou have it already (${offer.equipped ? 'on you' : 'in your pack'}).`
        : `\n${offer.price} gold.${offer.affordable ? '' : ' More than your purse holds.'}`);
  };

  /** the number a ware is bought for, in the card's corner */
  const chip = (id: string) => {
    const weapon = WEAPONS.find((w) => w.id === id);
    const piece = ITEMS.find((i) => i.id === id);
    const board = SHIELDS.find((i) => i.id === id);
    const value = weapon?.damage ?? piece?.armor ?? board?.health;
    return value === undefined ? '' : `<span class="ware__chip">${icon(weapon ? 'sword' : board ? 'heart' : 'shield')}${value}</span>`;
  };
  const statIcon = (label: string) => {
    const hit = STAT_ICONS.find(([word]) => label.toLowerCase().includes(word));
    return hit ? icon(hit[1]) : '';
  };

  const ware = (id: string, offer: ShopOffer | undefined, tier: number) => {
    const item = ALL_GOODS.find((i) => i.id === id)!;
    const cls = !offer ? 'locked' : offer.owned ? 'owned' : offer.affordable ? '' : 'poor';
    const has = offer?.owned ? (offer.equipped ? 'Equipped' : 'In your pack') : '';
    const label = !offer ? 'not sold yet' : has || `${offer.price} gold`;
    return `<button type="button" class="ware ${cls}" data-ware="${id}" aria-label="${item.name}, ${label}"${has ? ' aria-disabled="true"' : ''}>
      ${has ? '<span class="ware__badge">✓ Owned</span>' : !offer ? icon('lock', 'ware__lock') : ''}${chip(id)}
      <span class="ware__pic">${pic(id)}</span><span class="ware__name">${offer ? item.name : `Tier ${tier}`}</span>
      <span class="ware__price">${offer ? has || goldHtml(offer.price) : leagueFor(tier)}</span></button>`;
  };

  /** the card of a clicked ware (#408): picture, numbers, price and the button that buys it */
  const cardHtml = (id: string) => {
    const card = wareCard(draft, shop, id);
    if (!card) return '';
    const { offer, rows } = card;
    const c = compareWorn(draft, id);
    const cmp = !c || offer.equipped ? '' : `<p class="ware-card__cmp">${c.worn ? `Against your ${c.worn}:` : 'You wear nothing there:'}
      <i class="${c.delta > 0 ? 'up' : c.delta < 0 ? 'down' : ''}">${c.label} ${c.delta > 0 ? `+${c.delta}` : c.delta < 0 ? `−${-c.delta}` : '±0'}</i></p>`;
    const buyLabel = offer.owned ? (offer.equipped ? '✓ Equipped' : '✓ In your pack') : 'Buy';
    const short = !offer.affordable && !offer.owned;
    return `<div class="ware-card" role="dialog" aria-label="${offer.name}">
      <p class="ware-card__name">${offer.name} <small>tier ${offer.tier}</small></p>
      <div class="ware-card__body">
        <span class="ware-card__pic">${pic(id)}</span>
        <div class="ware-card__text">
          <table class="ware-card__stats"><tbody>${rows.map((r) => `<tr${r.unmet ? ' class="unmet"' : ''}><th>${statIcon(r.label)}${r.label}</th><td>${r.value}</td></tr>`).join('')}</tbody></table>
          ${cmp}
          <p class="ware-card__price${short ? ' poor' : ''}">${goldHtml(offer.price)}${short ? ` <small>you have ${draft.gold}</small>` : ''}</p>
        </div>
      </div>
      <div class="ware-card__buttons">
        <button type="button" class="ware-card__close" data-act="card-close">Back</button>
        <button type="button" class="ware-card__buy${offer.owned ? ' owned' : short ? ' poor' : ''}" data-buy="${id}"${offer.owned ? ' aria-disabled="true"' : ''}>${buyLabel}</button>
      </div>
    </div>`;
  };

  /** lays the open card over the goods; what is behind it cannot be reached until the card closes */
  const showCard = () => {
    if (!picked || tab !== 'buy') return;
    const grid = board.querySelector<HTMLElement>('.counter__grid');
    const html = cardHtml(picked);
    if (!grid || !html) return;
    const holder = document.createElement('div');
    holder.className = 'counter__card';
    holder.innerHTML = html;
    const stack = document.createElement('div');
    stack.className = 'counter__stack';
    grid.replaceWith(stack);
    stack.append(grid, holder);
    grid.inert = true;
    for (const img of holder.querySelectorAll<HTMLImageElement>('.ware-card__pic img.blade')) standUp(img, 0.95, 0.9);
  };
  const closeCard = () => {
    const was = picked;
    picked = null;
    render(`[data-ware="${was}"]`);
  };

  // ---------------------------------------------------------------- the board's views
  const render = (focus?: string) => {
    counter.setGold(draft.gold);
    counter.selectTab(tab);
    const offers = new Map(shopOffers(draft, shop).map((o) => [o.id, o]));
    if (tab === 'today') {
      // today's special (#353): one piece with affixes, new every day
      title.innerHTML = `Today's special <small>one piece, a new one tomorrow</small>`;
      const special = todaysSpecial(draft, shop);
      const view = special && lootView(special.id);
      if (!special || !view) {
        board.innerHTML = `<p class="counter__empty">Nothing special today. Come back tomorrow.</p>`;
      } else {
        const change = gearChange(draft, special.id);
        const cmp = change?.changes.length
          ? `<p class="special__cmp">${change.worn ? `against your ${change.worn}` : 'you wear nothing there'}: ${change.changes
            .map((c) => `<i class="${c.better ? 'up' : 'down'}">${c.text}</i>`).join(' ')}</p>` : '';
        board.innerHTML = `<div class="special" style="--rarity:${view.color}">
          <span class="special__rarity">${view.rarityLabel}</span>
          <span class="special__pic">${pic(special.id)}</span>
          <div class="special__text">
            <p class="special__name">${view.name}</p>
            <p class="special__stat">${view.stat}</p>
            ${weaponNote(special.id) ? `<p class="special__stat">${weaponNote(special.id)}</p>` : ''}
            <ul class="special__affixes">${view.affixes.map((a) => `<li>${a}</li>`).join('')}</ul>
            ${view.rule ? `<p class="special__rule">${view.rule}</p>` : ''}
            ${cmp}
            <button type="button" class="special__buy${special.owned ? ' owned' : special.affordable ? '' : ' poor'}" data-special="1"${special.owned ? ' aria-disabled="true"' : ''}>${
              special.owned ? '✓ Yours' : `Buy for ${special.price} gold`}</button>
          </div>
        </div>`;
        for (const img of board.querySelectorAll<HTMLImageElement>('.special__pic img.blade')) standUp(img, 0.95, 0.9);
      }
    } else if (tab === 'sell') {
      title.innerHTML = `Sell <small>what the ${SHOP_NAMES[shop].toLowerCase()} buys back</small>`;
      const sales = saleOffers(draft, shop);
      board.innerHTML = sales.length
        ? `<div class="counter__grid">${sales.map((s) => `<button type="button" class="ware ${s.price === undefined ? 'locked' : ''}" data-sell="${s.index}"${saleRarity(s.id)}>
            <span class="ware__pic">${pic(s.id)}</span><span class="ware__name">${s.name}</span>
            <span class="ware__price">${s.price === undefined ? 'not bought here' : goldHtml(s.price)}</span></button>`).join('')}</div>`
        : `<p class="counter__empty">Nothing in your pack that I buy.</p>`;
      for (const img of board.querySelectorAll<HTMLImageElement>('.ware__pic img.blade')) standUp(img, 0.98, 0.94);
    } else if (shop === 'weaponsmith' && !open) {
      title.innerHTML = `The Rack <small>${league()} league goods</small>`;
      board.innerHTML = `<div class="counter__wall">${WEAPON_FAMILIES.map((f) => {
        // the gladiator's own blade of the family hangs on the wall; without one, the best on sale now
        const mine = ownedOfFamily(draft, f);
        const shown = mine ?? ([...section(shop, f)].reverse().find((w) => offers.has(w.id)) ?? section(shop, f)[0]).id;
        const note = mine ? `Yours: ${WEAPONS.find((w) => w.id === mine)!.name}` : `${section(shop, f).filter((w) => offers.has(w.id)).length} on the rack`;
        return `<button type="button" class="wall-item${mine ? ' wall-item--mine' : ''}" data-open="${f}"><span class="wall-item__pic">${pic(shown)}</span>
          ${FAMILY_LABEL[f] ?? f}<small>${note}</small></button>`;
      }).join('')}</div>`;
      // turned upright, a blade's length is the column's height
      for (const img of board.querySelectorAll<HTMLImageElement>('.wall-item__pic img.blade')) standUp(img, 0.95, 0.9);
    } else if (shop === 'weaponsmith') {
      title.innerHTML = `${FAMILY_LABEL[open!]} <small>${league()} league goods</small>`;
      board.innerHTML = `<div class="counter__head"><button type="button" class="counter__back" data-act="back">← The rack</button></div>
        <div class="counter__grid">${section(shop, open!).map((w) => ware(w.id, offers.get(w.id), w.tier)).join('')}</div>`;
      for (const img of board.querySelectorAll<HTMLImageElement>('.ware__pic img.blade')) standUp(img, 0.98, 0.94);
    } else {
      title.innerHTML = open ? `${SLOT_LABEL[open as EquipSlot | 'shield']} <small>${league()} league goods</small>` : `Your Armour <small>pick a part</small>`;
      const { x0, y0, x1, y1 } = MANNEQUIN_CROP;
      board.innerHTML = `<div class="counter__split"><div class="mannequin">${ARMOURER_PARTS.map((s) => {
        const [x, y] = MANNEQUIN_PARTS[s];
        return `<button type="button" class="mannequin__part" data-open="${s}" aria-pressed="${open === s}" aria-label="${SLOT_LABEL[s]}" title="${SLOT_LABEL[s]}"
          style="left:${((x - x0) / (x1 - x0)) * 100}%;top:${((y1 - y) / (y1 - y0)) * 100}%">${icon(s)}</button>`;
      }).join('')}</div>${open
        ? `<div class="counter__grid">${section(shop, open).map((i) => ware(i.id, offers.get(i.id), i.tier)).join('')}</div>`
        : `<p class="counter__empty">Pick a part to see what I have for it.</p>`}</div>`;
      dressed = '';
      putOn(worn());
    }
    showCard();
    if (focus) board.querySelector<HTMLElement>(focus)?.focus();
  };

  // pointing at a ware: the vendor names it, the gladiator tries it on
  const point = (e: Event) => {
    // a piece from the pack on the Sell tab (#346): the vendor reads out its rarity, affixes and offer
    const sale = (e.target as HTMLElement).closest<HTMLElement>('[data-sell]');
    if (sale) {
      const offer = saleOffers(draft, shop).find((s) => s.index === +sale.dataset.sell!);
      if (offer) counter.say(describeSale(offer), true);
      return;
    }
    const w = (e.target as HTMLElement).closest<HTMLElement>('[data-ware]');
    if (!w) return;
    counter.say(describe(w.dataset.ware!), true);
    putOn(tried(w.dataset.ware!));
  };
  board.addEventListener('mouseover', point);
  // only the keyboard's focus tries a piece on: focus set by the screen itself leaves the worn gear showing
  board.addEventListener('focusin', (e) => { if ((e.target as HTMLElement).matches(':focus-visible')) point(e); });
  board.addEventListener('mouseout', (e) => {
    const from = (e.target as HTMLElement).closest('[data-ware]');
    if (from && !from.contains(e.relatedTarget as Node | null) && shop === 'armourer') putOn(worn());
  });
  board.addEventListener('mouseleave', () => { if (shop === 'armourer') putOn(worn()); });

  return new Promise((resolve) => {
    const keys = new AbortController();
    const close = async () => {
      if (busy) return;
      if (draft !== character) {
        busy = true;
        try {
          await save(draft);
        } catch {
          busy = false;
          counter.say('The game could not be saved. Try again.', true);
          return;
        }
      }
      keys.abort();
      counter.close();
      resolve(draft === character ? character : draft);
    };
    counter.root.addEventListener('click', (e) => {
      if (picked && !busy && (e.target as HTMLElement).classList.contains('counter__card')) { closeCard(); return; }
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (!b || busy) return;
      if (b.dataset.act === 'exit') void close();
      else if (b.dataset.tab) {
        tab = b.dataset.tab as typeof tab; open = null; picked = null; render();
        if (tab === 'today' && todaysSpecial(draft, shop)) counter.say(shop === 'armourer' ? 'Came in this morning. Only the one.' : 'Just off the anvil today. There is only one.', true);
      } else if (b.dataset.special) {
        if (b.getAttribute('aria-disabled') === 'true') return;
        const result = buySpecial(draft, shop);
        if (!result.ok) {
          say(result.reason === 'insufficient-gold' ? 'poor' : 'refused');
          if (result.reason !== 'insufficient-gold') counter.say(REASON_TEXT[result.reason] ?? 'Not possible.');
          return;
        }
        draft = result.character;
        render('[data-special]');
        counter.say(`${vendorLine(shop, 'bought', said.bought ?? 0)}
It’s in your pack. Put it on under Gear.`, true);
        said.bought = (said.bought ?? 0) + 1;
      }
      else if (b.dataset.act === 'back') { const was = open; open = null; picked = null; render(`[data-open="${was}"]`); }
      else if (b.dataset.act === 'card-close') closeCard();
      else if (b.dataset.open) { open = open === b.dataset.open && shop === 'armourer' ? null : b.dataset.open; picked = null; render(open ? '[data-ware]' : undefined); }
      else if (b.dataset.ware) {
        // a click only looks (#408): the card's Buy button spends the gold
        const id = b.dataset.ware;
        counter.say(describe(id), true);
        if (!wareCard(draft, shop, id)) return;
        picked = id;
        render('[data-buy]');
      }
      else if (b.dataset.buy || b.dataset.sell) {
        if (b.getAttribute('aria-disabled') === 'true') return;
        const id = b.dataset.buy;
        const result = id ? buyAndWear(draft, shop, id) : sell(draft, shop, draft.inventory[+b.dataset.sell!]);
        if (!result.ok) {
          say(result.reason === 'insufficient-gold' ? 'poor' : 'refused');
          if (result.reason !== 'insufficient-gold') counter.say(REASON_TEXT[result.reason] ?? 'Not possible.');
          return;
        }
        draft = result.character;
        picked = null;
        render(id ? `[data-ware="${id}"]` : '[data-sell]');
        say(id ? 'bought' : 'sold');
        if (id && 'worn' in result && !result.worn) {
          const where = shop === 'armourer' ? 'It waits in your pack until you can wear it.' : 'It’s in your pack. Take it in hand under Gear.';
          counter.say(`${vendorLine(shop, 'bought', said.bought! - 1)}\n${where}`, true);
        }
      }
    });
    window.addEventListener('keydown', (e) => {
      e.stopImmediatePropagation();
      if (e.key === 'Escape') {
        if (picked && tab === 'buy') closeCard();
        else if (open && tab === 'buy') { const was = open; open = null; render(`[data-open="${was}"]`); } else void close();
      } else if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        const items = [...counter.root.querySelectorAll<HTMLButtonElement>('.counter__goods button, .counter__exit')]
          .filter((item) => !item.closest('[inert]'));
        const at = items.indexOf(document.activeElement as HTMLButtonElement);
        const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
        items[at < 0 ? 0 : Math.max(0, Math.min(items.length - 1, at + step))]?.focus();
      }
    }, { capture: true, signal: keys.signal });
    render();
    say('hello');
  });
}
