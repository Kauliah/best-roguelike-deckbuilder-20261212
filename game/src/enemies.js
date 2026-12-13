// enemies.js — the beasts and drowned keepers of the archipelago.
// Each enemy is data: hull (HP) range, an art key for its SVG portrait, and
// a move list. combat.js picks the next move and shows it as an intent badge
// above the enemy, so the player can always plan around what is coming.
//
// Move kinds: attack {dmg,hits} · block {amt} · buff {str} ·
//             debuff {weak|vuln|brine} · attackDebuff {dmg, weak|vuln} ·
//             heal {amt} · summon handled by the boss pattern.

export const ENEMIES = [
  { id: 'gull', name: 'Knife Gull', hp: [14, 18], art: 'gull', hue: 205,
    moves: [{ kind: 'attack', dmg: 5 }, { kind: 'attack', dmg: 3, hits: 2 }, { kind: 'debuff', weak: 1 }] },
  { id: 'crab', name: 'Hull Crab', hp: [26, 32], art: 'crab', hue: 12,
    moves: [{ kind: 'attack', dmg: 7 }, { kind: 'block', amt: 9 }, { kind: 'attack', dmg: 9 }] },
  { id: 'jelly', name: 'Lantern Jelly', hp: [18, 24], art: 'jelly', hue: 280,
    moves: [{ kind: 'attackDebuff', dmg: 4, weak: 1 }, { kind: 'attack', dmg: 6 }, { kind: 'debuff', vuln: 1 }] },
  { id: 'eel', name: 'Copper Eel', hp: [22, 28], art: 'eel', hue: 36,
    moves: [{ kind: 'attack', dmg: 4, hits: 3 }, { kind: 'attack', dmg: 10 }, { kind: 'buff', str: 2 }] },
  { id: 'urchin', name: 'Iron Urchin', hp: [30, 38], art: 'urchin', hue: 260,
    moves: [{ kind: 'block', amt: 12 }, { kind: 'attack', dmg: 8 }, { kind: 'attack', dmg: 6, hits: 2 }] },
  { id: 'siren', name: 'Reef Siren', hp: [28, 34], art: 'siren', hue: 168,
    moves: [{ kind: 'debuff', weak: 2 }, { kind: 'attack', dmg: 9 }, { kind: 'attackDebuff', dmg: 6, vuln: 1 }] },
  { id: 'shark', name: 'Chart Shark', hp: [34, 42], art: 'shark', hue: 215,
    moves: [{ kind: 'attack', dmg: 11 }, { kind: 'attack', dmg: 6, hits: 2 }, { kind: 'buff', str: 2 }] },
  { id: 'keeper', name: 'Drowned Keeper', hp: [36, 44], art: 'keeper', hue: 190,
    moves: [{ kind: 'attack', dmg: 10 }, { kind: 'block', amt: 11 }, { kind: 'debuff', brine: 3 }] },
  { id: 'turtle', name: 'Bastion Turtle', hp: [48, 56], art: 'turtle', hue: 130,
    moves: [{ kind: 'block', amt: 14 }, { kind: 'attack', dmg: 12 }, { kind: 'buff', str: 2 }] },
  { id: 'krakenling', name: 'Krakenling', hp: [40, 48], art: 'kraken', hue: 320,
    moves: [{ kind: 'attack', dmg: 5, hits: 3 }, { kind: 'attack', dmg: 13 }, { kind: 'debuff', weak: 1 }] },
  { id: 'manta', name: 'Void Manta', hp: [38, 46], art: 'manta', hue: 245,
    moves: [{ kind: 'attackDebuff', dmg: 8, vuln: 1 }, { kind: 'attack', dmg: 12 }, { kind: 'block', amt: 10 }] },
  { id: 'whale', name: 'Salt Whale', hp: [58, 68], art: 'whale', hue: 200,
    moves: [{ kind: 'attack', dmg: 14 }, { kind: 'heal', amt: 8 }, { kind: 'attack', dmg: 8, hits: 2 }] },
  { id: 'wraith', name: 'Fog Wraith', hp: [32, 40], art: 'wraith', hue: 175,
    moves: [{ kind: 'attackDebuff', dmg: 7, weak: 1 }, { kind: 'debuff', vuln: 2 }, { kind: 'attack', dmg: 12 }] },
  { id: 'angler', name: 'Abyss Angler', hp: [44, 52], art: 'angler', hue: 275,
    moves: [{ kind: 'attack', dmg: 13 }, { kind: 'debuff', brine: 4 }, { kind: 'attack', dmg: 7, hits: 2 }] },

  // ---- Elites: bigger hulls, meaner patterns, always drop a relic ---------
  { id: 'admiral', name: 'The Sunken Admiral', hp: [96, 104], art: 'admiral', hue: 45, elite: true,
    moves: [{ kind: 'attack', dmg: 13 }, { kind: 'buff', str: 2 }, { kind: 'attack', dmg: 7, hits: 3 }, { kind: 'block', amt: 16 }] },
  { id: 'motherjelly', name: 'Mother of Lanterns', hp: [88, 96], art: 'motherjelly', hue: 295, elite: true,
    moves: [{ kind: 'attackDebuff', dmg: 9, weak: 2 }, { kind: 'attack', dmg: 16 }, { kind: 'heal', amt: 10 }, { kind: 'debuff', vuln: 2 }] },
  { id: 'leviathan', name: 'Young Leviathan', hp: [110, 120], art: 'leviathan', hue: 160, elite: true,
    moves: [{ kind: 'attack', dmg: 17 }, { kind: 'attack', dmg: 9, hits: 2 }, { kind: 'block', amt: 14 }, { kind: 'buff', str: 3 }] },

  // ---- The boss at the lighthouse -----------------------------------------
  { id: 'lighthouse', name: 'THE LAST LIGHTHOUSE', hp: [168, 168], art: 'lighthouse', hue: 38, boss: true,
    moves: [
      { kind: 'attack', dmg: 15 },
      { kind: 'debuff', weak: 2 },
      { kind: 'attack', dmg: 8, hits: 3 },
      { kind: 'buff', str: 2 },
      { kind: 'attackDebuff', dmg: 18, vuln: 1 },
      { kind: 'block', amt: 20 },
    ] },
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

// Encounter tables by depth. Early floors are gentle; the deep floors bite.
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['lighthouse'];
  if (kind === 'elite') return [rng.pick(['admiral', 'motherjelly', 'leviathan'])];
  if (floor <= 2) {
    return rng.pick([['gull', 'gull'], ['crab'], ['jelly', 'gull'], ['eel'], ['crab', 'gull']]);
  }
  if (floor <= 5) {
    return rng.pick([
      ['jelly', 'jelly'], ['shark'], ['siren', 'gull'], ['urchin', 'eel'],
      ['keeper'], ['crab', 'crab'], ['krakenling'],
    ]);
  }
  if (floor <= 9) {
    return rng.pick([
      ['turtle', 'jelly'], ['shark', 'siren'], ['keeper', 'keeper'], ['manta'],
      ['krakenling', 'eel'], ['wraith', 'gull', 'gull'], ['whale'],
    ]);
  }
  return rng.pick([
    ['angler', 'siren'], ['whale', 'jelly'], ['manta', 'wraith'], ['krakenling', 'krakenling'],
    ['turtle', 'keeper'], ['shark', 'shark'], ['angler', 'eel'],
  ]);
}

// Scale a fresh enemy instance for floor + difficulty.
export function spawnEnemy(rng, id, floor, difficulty) {
  const def = ENEMY_BY_ID[id];
  // Depth scaling is for regular beasts; elites and the boss are already
  // sized for the floor you meet them on.
  const hpScale = def.boss ? 1 : def.elite ? 1 + floor * 0.012 : 1 + floor * 0.03;
  const diffHp = { calm: 0.85, storm: 0.95, maelstrom: 1.18 }[difficulty] || 1;
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * hpScale * diffHp);
  return {
    uid: Math.floor(rng.next() * 1e9),
    id,
    name: def.name,
    art: def.art,
    hue: def.hue,
    elite: !!def.elite,
    boss: !!def.boss,
    hp,
    maxHp: hp,
    block: 0,
    statuses: { vulnerable: 0, weak: 0, brine: 0, strength: 0 },
    intent: null,
    moveIndex: rng.int(0, def.moves.length - 1),
    alive: true,
  };
}

// Damage numbers grow slowly with depth so late intents stay scary.
export function scaledMove(move, floor, difficulty) {
  const dmgScale = 1 + floor * 0.025;
  const diff = { calm: 0.8, storm: 0.95, maelstrom: 1.2 }[difficulty] || 1;
  const out = { ...move };
  if (out.dmg) out.dmg = Math.max(1, Math.round(out.dmg * dmgScale * diff));
  if (out.amt && out.kind === 'block') out.amt = Math.round(out.amt * (1 + floor * 0.03));
  return out;
}

// Short badge text for an intent: icon glyph + number, readable shrunk.
export function intentBadge(intent) {
  if (!intent) return { icon: '?', label: '' };
  switch (intent.kind) {
    case 'attack':
      return { icon: '⚔', label: intent.hits > 1 ? `${intent.dmg}×${intent.hits}` : `${intent.dmg}`, tone: 'attack' };
    case 'attackDebuff':
      return { icon: '⚔', label: `${intent.dmg} + hex`, tone: 'attack' };
    case 'block':
      return { icon: '⛨', label: `${intent.amt}`, tone: 'block' };
    case 'buff':
      return { icon: '▲', label: `+${intent.str} STR`, tone: 'buff' };
    case 'debuff':
      return { icon: '☠', label: intent.weak ? `Weak ${intent.weak}` : intent.vuln ? `Vuln ${intent.vuln}` : `Brine ${intent.brine}`, tone: 'debuff' };
    case 'heal':
      return { icon: '✚', label: `${intent.amt}`, tone: 'heal' };
    default:
      return { icon: '?', label: '', tone: '' };
  }
}

export function intentText(intent) {
  if (!intent) return 'It watches the tide.';
  switch (intent.kind) {
    case 'attack': return `Will attack for ${intent.dmg}${intent.hits > 1 ? ` × ${intent.hits} hits` : ''}.`;
    case 'attackDebuff': return `Will attack for ${intent.dmg} and hex you.`;
    case 'block': return `Will gain ${intent.amt} Block.`;
    case 'buff': return `Will gain ${intent.str} Strength.`;
    case 'debuff': return 'Will hex you with a debuff.';
    case 'heal': return `Will mend ${intent.amt} HP.`;
    default: return '';
  }
}
