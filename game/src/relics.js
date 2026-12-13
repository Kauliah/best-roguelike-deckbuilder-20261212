// relics.js — passive treasures from elites and sunken caches, plus the
// bottled potions a cartographer can quaff mid-battle. Hooks live in
// combat.js / run.js; this file is the catalogue and the wording.

export const RELICS = [
  { id: 'brasscompass', name: 'Brass Compass', icon: '🧭', text: 'Start each battle with 6 Block.' },
  { id: 'tidebell', name: 'Tide Bell', icon: '🔔', text: 'Gain 1 extra Tide on your first turn of each battle.' },
  { id: 'saltheart', name: 'Salt Heart', icon: '🫀', text: 'Raise max HP by 12 and heal 12.' },
  { id: 'gullfeather', name: 'Gull Feather', icon: '🪶', text: 'Draw 1 extra card on your first turn of each battle.' },
  { id: 'ironanchor', name: 'Iron Anchor', icon: '⚓', text: 'Start each battle with 1 Strength.' },
  { id: 'pearllantern', name: 'Pearl Lantern', icon: '🏮', text: 'Heal 4 HP after every battle.' },
  { id: 'goldenspyglass', name: 'Golden Spyglass', icon: '🔭', text: 'Gain 40% more gold from battles.' },
  { id: 'coralcrown', name: 'Coral Crown', icon: '👑', text: 'Card rewards offer 4 choices instead of 3.' },
  { id: 'stormjar', name: 'Storm in a Jar', icon: '🫙', text: 'Start each battle with 2 Barnacles.' },
  { id: 'keeperskey', name: "Keeper's Key", icon: '🗝️', text: 'Shops charge 25% less. Card removal is free.' },
  { id: 'moonchart', name: 'Moon Chart', icon: '🌙', text: 'Your Block no longer fades at the start of your turn.' },
  { id: 'krakeneye', name: 'Kraken Eye', icon: '👁️', text: 'Start each battle: apply 2 Vulnerable to ALL enemies.' },
  { id: 'bottledgale', name: 'Bottled Gale', icon: '🌬️', text: 'Every 3rd card you play each turn, draw 1 card.' },
  { id: 'drownedcoin', name: 'Drowned Coin', icon: '🪙', text: 'Gain 150 gold right now.' },
  { id: 'phoenixsail', name: 'Phoenix Sail', icon: '🔥', text: 'Once per run, survive a killing blow at 1 HP.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const POTIONS = [
  { id: 'healdraught', name: 'Mermaid Draught', icon: '🧪', text: 'Heal 14 HP.', color: '#e5484d' },
  { id: 'ironbrew', name: 'Iron Brew', icon: '🍺', text: 'Gain 14 Block.', color: '#7aa2f7' },
  { id: 'firewater', name: 'Firewater', icon: '🍶', text: 'Deal 16 damage to ALL enemies.', color: '#f76b15' },
  { id: 'tidesurge', name: 'Tide Surge', icon: '🌊', text: 'Gain 2 Tide this turn.', color: '#12a594' },
  { id: 'clarity', name: 'Clarity Tincture', icon: '💧', text: 'Draw 3 cards.', color: '#8e4ec6' },
  { id: 'whaleoil', name: 'Whale Oil', icon: '🛢️', text: 'Gain 2 Strength for this battle.', color: '#ffb224' },
];

export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

// Pick a relic the player does not own yet (null when the sea is empty).
export function rollRelic(rng, owned) {
  const pool = RELICS.filter((r) => !owned.includes(r.id));
  if (!pool.length) return null;
  return rng.pick(pool).id;
}

export function rollPotion(rng) {
  return rng.pick(POTIONS).id;
}
