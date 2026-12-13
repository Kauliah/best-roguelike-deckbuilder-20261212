// cards.js — the chart-deck: every card a tide-cartographer can draft.
// A card definition is pure data. Combat reads the numbers; render reads the
// words. `up` holds the values that change when the card is upgraded at a
// rest cove. Effects not covered by plain numbers use a `special` tag that
// combat.js interprets.

export const KEYWORDS = {
  vulnerable: 'Vulnerable: takes 50% more damage from attacks.',
  weak: 'Weak: deals 25% less damage with attacks.',
  brine: 'Brine: loses that much HP at the start of its turn, then Brine drops by 1.',
  block: 'Block: absorbs damage. Fades at the start of your turn.',
  exhaust: 'Exhaust: removed for the rest of this battle.',
  retain: 'Retain: stays in your hand at end of turn.',
  strength: 'Strength: attacks deal that much extra damage.',
  dexterity: 'Dexterity: cards grant that much extra Block.',
  barnacles: 'Barnacles: attackers take that much damage back.',
  tide: 'Tide: your energy. Most turns you get 3.',
};

// type: attack | skill | power.  target: enemy | all | self.
// art: key into the little SVG scene painted on the card face.
export const CARDS = [
  // ---- Starter charts -----------------------------------------------------
  { id: 'harpoon', name: 'Harpoon Cast', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', art: 'harpoon', dmg: 6, up: { dmg: 9 } },
  { id: 'hullplate', name: 'Hull Plate', cost: 1, type: 'skill', rarity: 'starter', target: 'self', art: 'hull', block: 5, up: { block: 8 } },
  { id: 'lantern', name: 'Raise the Lantern', cost: 1, type: 'skill', rarity: 'starter', target: 'self', art: 'lantern', draw: 2, up: { draw: 3 } },
  { id: 'sounding', name: 'Sounding Line', cost: 0, type: 'attack', rarity: 'starter', target: 'enemy', art: 'line', dmg: 4, draw: 1, up: { dmg: 6 } },

  // ---- Common attacks -----------------------------------------------------
  { id: 'grapple', name: 'Grappling Hook', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'hook', dmg: 7, weak: 1, up: { dmg: 10 } },
  { id: 'broadside', name: 'Broadside', cost: 2, type: 'attack', rarity: 'common', target: 'all', art: 'cannon', dmg: 8, up: { dmg: 11 } },
  { id: 'twinprongs', name: 'Twin Prongs', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'prongs', dmg: 4, hits: 2, up: { dmg: 6 } },
  { id: 'saltcut', name: 'Salt Cut', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'knife', dmg: 5, brine: 3, up: { dmg: 7, brine: 4 } },
  { id: 'ramming', name: 'Ramming Speed', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', art: 'ram', dmg: 14, up: { dmg: 19 } },
  { id: 'flare', name: 'Signal Flare', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'flare', dmg: 5, vuln: 2, up: { dmg: 7, vuln: 3 } },
  { id: 'netthrow', name: 'Weighted Net', cost: 1, type: 'attack', rarity: 'common', target: 'all', art: 'net', dmg: 3, weak: 1, up: { dmg: 5, weak: 2 } },
  { id: 'keelhaul', name: 'Keelhaul', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', art: 'keel', dmg: 9, draw: 1, up: { dmg: 13 } },
  { id: 'backwash', name: 'Backwash', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'wave', dmg: 6, block: 4, up: { dmg: 8, block: 6 } },
  { id: 'boarding', name: 'Boarding Axe', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', art: 'axe', dmg: 8, up: { dmg: 11 } },

  // ---- Common skills ------------------------------------------------------
  { id: 'caulk', name: 'Caulk the Seams', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'caulk', block: 8, up: { block: 11 } },
  { id: 'chartcourse', name: 'Chart a Course', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'chart', draw: 2, block: 3, up: { draw: 3 } },
  { id: 'squall', name: 'Call a Squall', cost: 1, type: 'skill', rarity: 'common', target: 'all', art: 'squall', weak: 2, up: { weak: 3 } },
  { id: 'brinejar', name: 'Jar of Brine', cost: 1, type: 'skill', rarity: 'common', target: 'all', art: 'jar', brine: 4, up: { brine: 6 } },
  { id: 'ballast', name: 'Shift the Ballast', cost: 0, type: 'skill', rarity: 'common', target: 'self', art: 'ballast', block: 4, retain: true, up: { block: 7 } },
  { id: 'rigging', name: 'Climb the Rigging', cost: 0, type: 'skill', rarity: 'common', target: 'self', art: 'rigging', energy: 1, exhaust: true, up: { energy: 2 } },
  { id: 'oilskin', name: 'Oilskin Coat', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'coat', block: 6, dex: 1, exhaust: true, up: { block: 9 } },
  { id: 'secondwind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'common', target: 'self', art: 'wind', heal: 4, exhaust: true, up: { heal: 7 } },

  // ---- Uncommon -----------------------------------------------------------
  { id: 'riptide', name: 'Riptide', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', art: 'riptide', dmg: 7, vuln: 1, up: { dmg: 10 } },
  { id: 'anchorfall', name: 'Anchorfall', cost: 3, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'anchor', dmg: 24, up: { dmg: 32 } },
  { id: 'glassharpoon', name: 'Glass Harpoon', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'glass', dmg: 16, exhaust: true, up: { dmg: 22 } },
  { id: 'stormsail', name: 'Storm Sail', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'sail', energy: 1, draw: 1, up: { draw: 2 } },
  { id: 'tidepool', name: 'Tide Pool', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'pool', special: 'tidepool', up: { cost: 0 } },
  { id: 'barnaclecoat', name: 'Barnacle Coat', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'barnacle', barnacles: 3, up: { barnacles: 5 } },
  { id: 'powderkeg', name: 'Powder Keg', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', art: 'keg', dmg: 12, selfDmg: 3, up: { dmg: 16 } },
  { id: 'undertow', name: 'Undertow', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'undertow', dmg: 5, special: 'undertow', up: { dmg: 8 } },
  { id: 'deadreckoning', name: 'Dead Reckoning', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'compass', draw: 3, discardRandom: 1, up: { draw: 4 } },
  { id: 'ironkeel', name: 'Iron Keel', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', art: 'ironkeel', dex: 2, up: { cost: 1 } },
  { id: 'galeforce', name: 'Gale Force', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', art: 'gale', strength: 2, up: { strength: 3 } },
  { id: 'lighthousebeam', name: 'Lighthouse Beam', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', art: 'beam', dmg: 6, vuln: 2, up: { dmg: 9 } },
  { id: 'salvage', name: 'Salvage Dive', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', art: 'dive', special: 'salvage', up: { draw: 1 } },
  { id: 'fogbank', name: 'Fog Bank', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', art: 'fog', block: 14, up: { block: 19 } },
  { id: 'whirlpool', name: 'Whirlpool', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', art: 'whirl', dmg: 5, hits: 2, up: { dmg: 7 } },
  { id: 'brineblade', name: 'Brine Blade', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', art: 'brineblade', dmg: 4, special: 'brineblade', up: { dmg: 6 } },

  // ---- Rare ---------------------------------------------------------------
  { id: 'maelstrom', name: 'Maelstrom', cost: 3, type: 'attack', rarity: 'rare', target: 'all', art: 'maelstrom', dmg: 18, up: { dmg: 24 } },
  { id: 'leviathancall', name: 'Call the Leviathan', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', art: 'leviathan', dmg: 30, exhaust: true, up: { dmg: 40 } },
  { id: 'eternaltide', name: 'Eternal Tide', cost: 2, type: 'power', rarity: 'rare', target: 'self', art: 'eternal', special: 'eternaltide', up: { cost: 1 } },
  { id: 'atlasheart', name: 'Heart of the Atlas', cost: 2, type: 'power', rarity: 'rare', target: 'self', art: 'atlas', strength: 2, dex: 2, up: { strength: 3, dex: 3 } },
  { id: 'perfectchart', name: 'The Perfect Chart', cost: 1, type: 'skill', rarity: 'rare', target: 'self', art: 'perfect', draw: 3, energy: 1, exhaust: true, up: { draw: 4 } },
  { id: 'ghostfleet', name: 'Ghost Fleet', cost: 2, type: 'attack', rarity: 'rare', target: 'all', art: 'ghost', dmg: 10, brine: 4, up: { dmg: 14, brine: 6 } },
  { id: 'drownedbell', name: 'Drowned Bell', cost: 1, type: 'power', rarity: 'rare', target: 'self', art: 'bell', special: 'drownedbell', up: { cost: 0 } },
  { id: 'captainsorder', name: "Captain's Order", cost: 0, type: 'skill', rarity: 'rare', target: 'self', art: 'order', energy: 2, draw: 2, exhaust: true, up: { draw: 3 } },
  { id: 'tsunami', name: 'Tsunami', cost: 3, type: 'attack', rarity: 'rare', target: 'all', art: 'tsunami', dmg: 14, weak: 2, vuln: 2, up: { dmg: 18 } },
  { id: 'secondhull', name: 'Second Hull', cost: 2, type: 'skill', rarity: 'rare', target: 'self', art: 'secondhull', block: 12, heal: 6, exhaust: true, up: { block: 16, heal: 9 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// The 10 charts every cartographer sets sail with.
export const STARTER_DECK = [
  'harpoon', 'harpoon', 'harpoon', 'harpoon',
  'hullplate', 'hullplate', 'hullplate', 'hullplate',
  'lantern', 'sounding',
];

let uidCounter = 1;
// A card instance in a deck/hand: definition id + upgrade flag + unique id.
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, up: !!upgraded };
}

// Effective numbers for an instance (base merged with upgrade overrides).
export function cardValues(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up && def.up ? { ...def, ...def.up } : def;
}

export function cardName(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up ? def.name + '+' : def.name;
}

// Human-readable rules text, built from the numbers so it can never drift.
export function describeCard(inst) {
  const v = cardValues(inst);
  const parts = [];
  if (v.dmg) {
    const hits = v.hits && v.hits > 1 ? ` ${v.hits} times` : '';
    const who = v.target === 'all' ? ' to ALL enemies' : '';
    parts.push(`Deal ${v.dmg} damage${hits}${who}.`);
  }
  if (v.block) parts.push(`Gain ${v.block} Block.`);
  if (v.vuln) parts.push(`Apply ${v.vuln} Vulnerable${v.target === 'all' ? ' to ALL' : ''}.`);
  if (v.weak) parts.push(`Apply ${v.weak} Weak${v.target === 'all' ? ' to ALL' : ''}.`);
  if (v.brine) parts.push(`Apply ${v.brine} Brine${v.target === 'all' ? ' to ALL' : ''}.`);
  if (v.draw) parts.push(`Draw ${v.draw} card${v.draw > 1 ? 's' : ''}.`);
  if (v.energy) parts.push(`Gain ${v.energy} Tide.`);
  if (v.heal) parts.push(`Heal ${v.heal} HP.`);
  if (v.strength) parts.push(`Gain ${v.strength} Strength.`);
  if (v.dex) parts.push(`Gain ${v.dex} Dexterity.`);
  if (v.barnacles) parts.push(`Gain ${v.barnacles} Barnacles.`);
  if (v.selfDmg) parts.push(`Lose ${v.selfDmg} HP.`);
  if (v.discardRandom) parts.push(`Discard ${v.discardRandom} random card.`);
  if (v.special === 'tidepool') parts.push('At the start of your turn, gain 4 Block.');
  if (v.special === 'eternaltide') parts.push('At the start of your turn, gain 1 Tide and draw 1 card.');
  if (v.special === 'drownedbell') parts.push('Whenever you play an Attack, apply 1 Brine to ALL enemies.');
  if (v.special === 'undertow') parts.push('Damage equals 5 + the target’s Brine.');
  if (v.special === 'brineblade') parts.push('Hits once more for each 3 Brine on the target.');
  if (v.special === 'salvage') parts.push('Return a random card from your discard pile to your hand.');
  if (v.retain) parts.push('Retain.');
  if (v.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

// Draft pool by rarity (starter cards never appear in rewards).
export function draftPool(rarity) {
  return CARDS.filter((c) => c.rarity === rarity);
}

export function rollRarity(rng, eliteBonus = 0) {
  const roll = rng.next();
  if (roll < 0.06 + eliteBonus) return 'rare';
  if (roll < 0.36 + eliteBonus) return 'uncommon';
  return 'common';
}

export const RARITY_PRICE = { common: 48, uncommon: 78, rare: 150 };
