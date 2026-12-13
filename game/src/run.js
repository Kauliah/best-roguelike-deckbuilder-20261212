// run.js — one voyage: deck, hull, gold, relics, the chart, and everything
// that happens between battles (drafts, merchants, coves, strange events).
// Screens are just names here; render.js draws whichever one is current.

import { Rng } from './rng.js';
import { STARTER_DECK, makeCard, draftPool, rollRarity, RARITY_PRICE } from './cards.js';
import { generateMap, reachableNodes } from './mapgen.js';
import { RELIC_BY_ID, rollRelic, rollPotion, hasRelic } from './relics.js';

export const DIFFICULTIES = {
  calm: { label: 'Calm Seas', blurb: 'Gentler beasts. Learn the chart.', maxHp: 78 },
  storm: { label: 'Storm', blurb: 'The intended voyage.', maxHp: 72 },
  maelstrom: { label: 'Maelstrom', blurb: 'The sea wants you. Prove it wrong.', maxHp: 66 },
};

export function newRun(seed, difficulty) {
  const rng = new Rng(seed);
  const maxHp = DIFFICULTIES[difficulty].maxHp;
  return {
    seed,
    difficulty,
    rng,
    screen: 'map',
    hp: maxHp,
    maxHp,
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    potions: [rollPotion(rng)],
    potionSlots: 3,
    map: generateMap(rng.fork('map')),
    currentNodeId: null,
    floor: 0,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    treasureRelic: null,
    phoenixUsed: false,
    message: 'Choose your first harbour.',
    stats: { kills: 0, cardsPlayed: 0, damageTaken: 0, goldEarned: 0, elitesSlain: 0, floorsCleared: 0 },
  };
}

export function score(run) {
  const s = run.stats;
  return (
    s.floorsCleared * 120 +
    s.kills * 35 +
    s.elitesSlain * 150 +
    run.gold +
    run.hp * 4 +
    run.relics.length * 60 +
    (run.screen === 'victory' ? 1000 : 0)
  );
}

export function addGold(run, amount) {
  run.gold += amount;
  if (amount > 0) run.stats.goldEarned += amount;
}

export function gainRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return null;
  run.relics.push(relicId);
  if (relicId === 'saltheart') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  if (relicId === 'drownedcoin') addGold(run, 150);
  return RELIC_BY_ID[relicId];
}

export function gainPotion(run, potionId) {
  if (run.potions.length >= run.potionSlots) return false;
  run.potions.push(potionId);
  return true;
}

// After a won battle: gold, maybe a potion, a relic from elites, and the
// all-important draft — pick 1 of 3 charts (4 with the Coral Crown).
export function makeReward(run, kind) {
  const rng = run.rng;
  let gold = kind === 'elite' ? rng.int(45, 70) : kind === 'boss' ? 0 : rng.int(18, 34);
  if (hasRelic(run, 'goldenspyglass')) gold = Math.round(gold * 1.4);
  addGold(run, gold);
  // A breath of sea air after every fight; the Pearl Lantern doubles it.
  run.hp = Math.min(run.maxHp, run.hp + 2 + (hasRelic(run, 'pearllantern') ? 4 : 0));

  const choices = hasRelic(run, 'coralcrown') ? 4 : 3;
  const cards = [];
  const seen = new Set();
  while (cards.length < choices) {
    const rarity = rollRarity(rng, kind === 'elite' ? 0.12 : 0);
    const def = rng.pick(draftPool(rarity));
    if (seen.has(def.id)) continue;
    seen.add(def.id);
    cards.push(makeCard(def.id));
  }

  const potion = rng.chance(0.4) ? rollPotion(rng) : null;
  const relic = kind === 'elite' ? gainRelic(run, rollRelic(rng, run.relics)) : null;
  return { gold, cards, potion, relic, kind, picked: false };
}

export function makeShop(run) {
  const rng = run.rng;
  const discount = hasRelic(run, 'keeperskey') ? 0.75 : 1;
  const cards = [];
  const seen = new Set();
  while (cards.length < 5) {
    const rarity = rollRarity(rng, 0.08);
    const def = rng.pick(draftPool(rarity));
    if (seen.has(def.id)) continue;
    seen.add(def.id);
    cards.push({
      card: makeCard(def.id),
      price: Math.round(RARITY_PRICE[rarity] * rng.next() * 0.3 + RARITY_PRICE[rarity] * 0.85),
      sold: false,
    });
  }
  for (const entry of cards) entry.price = Math.round(entry.price * discount);
  const relicId = rollRelic(rng, run.relics);
  return {
    cards,
    relic: relicId ? { id: relicId, price: Math.round(160 * discount), sold: false } : null,
    potions: [0, 1].map(() => ({ id: rollPotion(rng), price: Math.round(38 * discount), sold: false })),
    removePrice: hasRelic(run, 'keeperskey') ? 0 : 60,
    removed: false,
  };
}

// Strange harbours. Each event is a small story with two or three doors.
export const EVENTS = [
  {
    id: 'wreck', title: 'The Wreck of the Meridian', art: 'wreck',
    text: 'A chart-ship rests on the reef, its atlas still chained to the mast. Something glitters in the hold. Something else breathes below deck.',
    choices: [
      { label: 'Loot the hold', hint: 'Gain 70 gold. Lose 6 HP to the thing below.', apply(run) { addGold(run, 70); run.hp = Math.max(1, run.hp - 6); return 'Gold in your pockets, teeth marks in your coat.'; } },
      { label: 'Take the chained atlas', hint: 'Add a random rare card to your deck.', apply(run) { const def = run.rng.pick(draftPool('rare')); run.deck.push(makeCard(def.id)); return `You pry free a chart: ${def.name}.`; } },
      { label: 'Sail on', hint: 'Nothing happens. The breathing fades.', apply() { return 'Some charts are better left drowned.'; } },
    ],
  },
  {
    id: 'shrine', title: 'Shrine of the Ninth Tide', art: 'shrine',
    text: 'Nine candles burn underwater, impossibly. A stone bowl waits for an offering — gold, blood, or a memory of a card.',
    choices: [
      { label: 'Offer 50 gold', hint: 'Heal 18 HP.', apply(run) { if (run.gold < 50) return 'The bowl stays empty. So do you.'; run.gold -= 50; run.hp = Math.min(run.maxHp, run.hp + 18); return 'Warmth rises through the hull. You feel mended.'; } },
      { label: 'Offer a memory', hint: 'Remove a random card from your deck. Gain a relic.', apply(run) { const i = run.rng.int(0, run.deck.length - 1); run.deck.splice(i, 1); const r = gainRelic(run, rollRelic(run.rng, run.relics)); return r ? `The candles flare. You receive the ${r.name}.` : 'The candles flare, then gutter out.'; } },
      { label: 'Leave', hint: 'The candles watch you go.', apply() { return 'Nine flames. None of them blink.'; } },
    ],
  },
  {
    id: 'gambler', title: 'The Gull Gambler', art: 'gull',
    text: 'A gull the size of a rowboat shuffles charts with its beak. "One wager, cartographer. Double or the deep."',
    choices: [
      { label: 'Wager 40 gold', hint: '50%: gain 90 gold. 50%: lose the 40.', apply(run) { if (run.gold < 40) return 'The gull laughs at your empty purse.'; if (run.rng.chance(0.5)) { addGold(run, 50); return 'The gull squawks and pays up. +90 gold total.'; } run.gold -= 40; return 'The gull eats your coins, one by one, slowly.'; } },
      { label: 'Trade a card', hint: 'Lose a random card, gain a random uncommon.', apply(run) { const i = run.rng.int(0, run.deck.length - 1); run.deck.splice(i, 1); const def = run.rng.pick(draftPool('uncommon')); run.deck.push(makeCard(def.id)); return `The gull trades you: ${def.name}.`; } },
      { label: 'Decline', hint: 'Never gamble with gulls.', apply() { return 'Wise. The gull respects it, barely.'; } },
    ],
  },
  {
    id: 'fountain', title: 'The Salt Fountain', art: 'fountain',
    text: 'Fresh water bubbles up through black sand, sweet as rain. Your crew — you have no crew. You drink anyway.',
    choices: [
      { label: 'Drink deep', hint: 'Heal 12 HP.', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 12); return 'It tastes like the first morning of the world.'; } },
      { label: 'Bottle it', hint: 'Gain a random potion (if you have room).', apply(run) { return gainPotion(run, rollPotion(run.rng)) ? 'Bottled and corked for later.' : 'Your potion belt is full. You drink instead: +6 HP.'; } },
      { label: 'Chart it and go', hint: 'Gain 30 gold worth of bearings.', apply(run) { addGold(run, 30); return 'Every harbour pays for a true bearing.'; } },
    ],
  },
  {
    id: 'duel', title: 'The Keeper’s Duel', art: 'keeper',
    text: 'A drowned keeper rises, lantern raised, and points at your deck. A challenge: win, and the light is yours.',
    choices: [
      { label: 'Accept the duel', hint: 'Fight an elite for a relic.', apply(run) { run.pendingFight = 'elite'; return 'The lantern swings. Here it comes.'; } },
      { label: 'Offer 60 gold', hint: 'Pass safely. The keeper bows.', apply(run) { if (run.gold < 60) return 'Not enough gold. The keeper waits, patient as tide.'; run.gold -= 60; return 'Coin for passage. An old, old custom.'; } },
      { label: 'Run for the shallows', hint: 'Lose 5 HP scraping the reef.', apply(run) { run.hp = Math.max(1, run.hp - 5); return 'You escape, hull groaning.'; } },
    ],
  },
  {
    id: 'forge', title: 'The Floating Forge', art: 'forge',
    text: 'A forge on a raft, tended by a smith with gills. She can re-ink one of your charts in fire, for a price.',
    choices: [
      { label: 'Upgrade a random card', hint: 'Costs 45 gold.', apply(run) { if (run.gold < 45) return 'She shakes her head at your purse.'; const pool = run.deck.filter((c) => !c.up); if (!pool.length) return 'Every chart already burns bright.'; run.gold -= 45; run.rng.pick(pool).up = true; return 'Fire, salt, and a steadier hand. Upgraded.'; } },
      { label: 'Buy scrap charts', hint: 'Add 2 random common cards. Free.', apply(run) { for (let i = 0; i < 2; i++) run.deck.push(makeCard(run.rng.pick(draftPool('common')).id)); return 'Scrap to you. Treasure, maybe, later.'; } },
      { label: 'Sail on', hint: 'The forge smoke follows a while.', apply() { return 'Hammer-song fades behind you.'; } },
    ],
  },
];

export function makeEvent(run) {
  return run.rng.pick(EVENTS);
}

// Move to a node and set up whatever waits there. Returns the screen name.
export function enterNode(run, node) {
  run.currentNodeId = node.id;
  run.floor = node.floor;
  node.visited = true;
  run.stats.floorsCleared = Math.max(run.stats.floorsCleared, node.floor);
  run.pendingFight = null;
  switch (node.type) {
    case 'battle': return 'combat';
    case 'elite': return 'combat-elite';
    case 'boss': return 'combat-boss';
    case 'shop':
      run.shop = makeShop(run);
      return 'shop';
    case 'rest':
      return 'rest';
    case 'event':
      run.event = makeEvent(run);
      run.eventResult = null;
      return 'event';
    case 'treasure': {
      const relic = gainRelic(run, rollRelic(run.rng, run.relics));
      const gold = run.rng.int(30, 60);
      addGold(run, gold);
      run.treasure = { relic, gold };
      return 'treasure';
    }
    default:
      return 'map';
  }
}

export { reachableNodes };
