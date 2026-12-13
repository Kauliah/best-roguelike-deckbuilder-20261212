// combat.js — the turn engine. Pure logic, no DOM: it mutates a combat
// state and records what happened in `events` (damage numbers, shakes,
// banners) for render.js to act out. That split is what lets the headless
// play-test simulate whole battles in Node.
//
// Turn shape: player plays cards with Tide (energy) -> End Turn ->
// enemies act on the intents they showed -> new intents are rolled ->
// player's Block fades, Tide refills, draw back up to a full hand.

import { cardValues, CARD_BY_ID } from './cards.js';
import { ENEMY_BY_ID, encounterFor, spawnEnemy, scaledMove } from './enemies.js';
import { hasRelic } from './relics.js';

export const HAND_SIZE = 5;
export const MAX_HAND = 10;

export function startCombat(run, kind) {
  const rng = run.rng;
  const ids = encounterFor(rng, run.floor, kind);
  const combat = {
    kind,
    floor: run.floor,
    turn: 0,
    energy: 0,
    maxEnergy: 3,
    block: 0,
    statuses: { strength: 0, dexterity: 0, barnacles: 0, weak: 0, vulnerable: 0 },
    powers: [],
    enemies: ids.map((id) => spawnEnemy(rng, id, run.floor, run.difficulty)),
    drawPile: rng.shuffle(run.deck.slice()),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    cardsPlayedThisTurn: 0,
    over: false,
    won: false,
    events: [],
    log: [],
  };

  // Relic opening gifts.
  if (hasRelic(run, 'brasscompass')) combat.block += 6;
  if (hasRelic(run, 'ironanchor')) combat.statuses.strength += 1;
  if (hasRelic(run, 'stormjar')) combat.statuses.barnacles += 2;
  if (hasRelic(run, 'krakeneye')) {
    for (const e of combat.enemies) e.statuses.vulnerable += 2;
  }

  for (const enemy of combat.enemies) rollIntent(run, combat, enemy);
  beginPlayerTurn(run, combat, true);
  pushEvent(combat, { type: 'banner', text: kind === 'boss' ? 'THE LAST LIGHTHOUSE' : kind === 'elite' ? 'ELITE!' : 'Battle!' });
  return combat;
}

function pushEvent(combat, event) {
  combat.events.push(event);
  if (combat.events.length > 60) combat.events.shift();
}

export function rollIntent(run, combat, enemy) {
  const def = ENEMY_BY_ID[enemy.id];
  // Cycle through the pattern with a little jitter so fights stay readable
  // but never perfectly predictable.
  enemy.moveIndex = (enemy.moveIndex + 1) % def.moves.length;
  let move = def.moves[enemy.moveIndex];
  if (run.rng.chance(0.25)) move = run.rng.pick(def.moves);
  enemy.intent = scaledMove(move, combat.floor, run.difficulty);
}

export function beginPlayerTurn(run, combat, first = false) {
  combat.turn += 1;
  combat.cardsPlayedThisTurn = 0;
  if (!first && !hasRelic(run, 'moonchart')) combat.block = 0;
  combat.energy = combat.maxEnergy;
  if (first && hasRelic(run, 'tidebell')) combat.energy += 1;

  // Powers tick at dawn.
  for (const power of combat.powers) {
    if (power === 'tidepool') gainBlock(run, combat, 4);
    if (power === 'eternaltide') { combat.energy += 1; drawCards(run, combat, 1); }
  }

  let draw = HAND_SIZE;
  if (first && hasRelic(run, 'gullfeather')) draw += 1;
  drawCards(run, combat, draw);
  decayStatuses(combat.statuses);
}

function decayStatuses(statuses) {
  if (statuses.weak > 0) statuses.weak -= 1;
  if (statuses.vulnerable > 0) statuses.vulnerable -= 1;
}

export function drawCards(run, combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= MAX_HAND) return;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      pushEvent(combat, { type: 'shuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function gainBlock(run, combat, amount) {
  const total = amount + combat.statuses.dexterity;
  combat.block += total;
  pushEvent(combat, { type: 'block', target: 'player', amount: total });
  return total;
}

function healPlayer(run, combat, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  if (run.hp > before) pushEvent(combat, { type: 'heal', target: 'player', amount: run.hp - before });
}

// Damage dealt TO an enemy, honouring Weak (attacker) and Vulnerable (target).
export function attackDamage(combat, base, enemy) {
  let dmg = base + combat.statuses.strength;
  if (combat.statuses.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.statuses.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function damageEnemy(run, combat, enemy, raw, isAttack) {
  if (!enemy.alive) return 0;
  let dmg = isAttack ? attackDamage(combat, raw, enemy) : raw;
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  dmg -= blocked;
  enemy.hp -= dmg;
  pushEvent(combat, { type: 'damage', target: enemy.uid, amount: dmg, blocked });
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
    run.stats.kills += 1;
    pushEvent(combat, { type: 'death', target: enemy.uid, name: enemy.name });
    combat.log.push(`${enemy.name} sinks beneath the chart.`);
  }
  return dmg;
}

// Damage dealt TO the player, honouring enemy Strength/Weak and player Vuln.
function damagePlayer(run, combat, raw, source) {
  let dmg = raw + (source ? source.statuses.strength : 0);
  if (source && source.statuses.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (combat.statuses.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.block, dmg);
  combat.block -= blocked;
  dmg -= blocked;
  if (dmg > 0) {
    run.hp -= dmg;
    run.stats.damageTaken += dmg;
  }
  pushEvent(combat, { type: 'damage', target: 'player', amount: dmg, blocked });
  if (source && combat.statuses.barnacles > 0 && source.alive) {
    damageEnemy(run, combat, source, combat.statuses.barnacles, false);
  }
  if (run.hp <= 0) {
    if (hasRelic(run, 'phoenixsail') && !run.phoenixUsed) {
      run.phoenixUsed = true;
      run.hp = 1;
      combat.block += 15;
      pushEvent(combat, { type: 'banner', text: 'The Phoenix Sail catches fire — and holds!' });
    } else {
      run.hp = 0;
      combat.over = true;
      combat.won = false;
    }
  }
  return dmg;
}

export function canPlay(combat, inst) {
  return !combat.over && cardValues(inst).cost <= combat.energy;
}

export function needsTarget(inst) {
  return CARD_BY_ID[inst.id].target === 'enemy';
}

// Play a card from hand. `targetUid` is required for single-target cards.
export function playCard(run, combat, uid, targetUid) {
  const index = combat.hand.findIndex((c) => c.uid === uid);
  if (index < 0 || combat.over) return { ok: false, reason: 'not-in-hand' };
  const inst = combat.hand[index];
  const v = cardValues(inst);
  if (v.cost > combat.energy) return { ok: false, reason: 'no-tide' };

  const alive = combat.enemies.filter((e) => e.alive);
  let targets = [];
  if (v.target === 'enemy') {
    const target = alive.find((e) => e.uid === targetUid) || alive[0];
    if (!target) return { ok: false, reason: 'no-target' };
    targets = [target];
  } else if (v.target === 'all') {
    targets = alive;
  }

  combat.hand.splice(index, 1);
  combat.energy -= v.cost;
  combat.cardsPlayedThisTurn += 1;
  run.stats.cardsPlayed += 1;
  pushEvent(combat, { type: 'play', cardId: inst.id, name: v.name });

  if (v.type === 'attack') {
    for (const enemy of targets) {
      let hits = v.hits || 1;
      let base = v.dmg || 0;
      if (v.special === 'undertow') base = 5 + enemy.statuses.brine + (inst.up ? 3 : 0);
      if (v.special === 'brineblade') hits += Math.floor(enemy.statuses.brine / 3);
      for (let h = 0; h < hits; h++) damageEnemy(run, combat, enemy, base, true);
    }
    if (combat.powers.includes('drownedbell')) {
      for (const enemy of combat.enemies) if (enemy.alive) enemy.statuses.brine += 1;
    }
  }
  if (v.block) gainBlock(run, combat, v.block);
  for (const enemy of targets) {
    if (v.vuln) enemy.statuses.vulnerable += v.vuln;
    if (v.weak) enemy.statuses.weak += v.weak;
    if (v.brine) enemy.statuses.brine += v.brine;
  }
  if (v.strength) combat.statuses.strength += v.strength;
  if (v.dex) combat.statuses.dexterity += v.dex;
  if (v.barnacles) combat.statuses.barnacles += v.barnacles;
  if (v.energy) combat.energy += v.energy;
  if (v.heal) healPlayer(run, combat, v.heal);
  if (v.selfDmg) damagePlayer(run, combat, v.selfDmg, null);
  if (v.draw) drawCards(run, combat, v.draw);
  if (v.discardRandom && combat.hand.length) {
    const [gone] = combat.hand.splice(run.rng.int(0, combat.hand.length - 1), 1);
    combat.discardPile.push(gone);
  }
  if (v.special === 'salvage' && combat.discardPile.length) {
    const [back] = combat.discardPile.splice(run.rng.int(0, combat.discardPile.length - 1), 1);
    combat.hand.push(back);
    if (v.draw) drawCards(run, combat, v.draw);
  }
  if (v.type === 'power' && v.special) combat.powers.push(v.special);

  if (hasRelic(run, 'bottledgale') && combat.cardsPlayedThisTurn % 3 === 0) {
    drawCards(run, combat, 1);
  }

  if (v.type === 'power' || v.exhaust) combat.exhaustPile.push(inst);
  else combat.discardPile.push(inst);

  checkVictory(run, combat);
  return { ok: true };
}

function checkVictory(run, combat) {
  if (!combat.over && combat.enemies.every((e) => !e.alive)) {
    combat.over = true;
    combat.won = true;
    pushEvent(combat, { type: 'banner', text: 'The sea goes quiet.' });
  }
}

// End the player's turn: hand is discarded (Retain stays), enemies act on
// their shown intents, Brine ticks, fresh intents roll, new turn begins.
export function endTurn(run, combat) {
  if (combat.over) return;
  const kept = [];
  for (const inst of combat.hand) {
    if (cardValues(inst).retain) kept.push(inst);
    else combat.discardPile.push(inst);
  }
  combat.hand = kept;
  pushEvent(combat, { type: 'banner', text: 'Enemy turn' });

  for (const enemy of combat.enemies) {
    if (!enemy.alive || combat.over) continue;
    // Brine bites before the beast moves.
    if (enemy.statuses.brine > 0) {
      const tick = enemy.statuses.brine;
      enemy.statuses.brine -= 1;
      damageEnemy(run, combat, enemy, tick, false);
      if (!enemy.alive) continue;
    }
    enemy.block = 0;
    const intent = enemy.intent;
    if (!intent) continue;
    pushEvent(combat, { type: 'enemyAct', target: enemy.uid, kind: intent.kind });
    if (intent.kind === 'attack' || intent.kind === 'attackDebuff') {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h++) damagePlayer(run, combat, intent.dmg, enemy);
      if (intent.weak) combat.statuses.weak += intent.weak;
      if (intent.vuln) combat.statuses.vulnerable += intent.vuln;
    } else if (intent.kind === 'block') {
      enemy.block += intent.amt;
      pushEvent(combat, { type: 'block', target: enemy.uid, amount: intent.amt });
    } else if (intent.kind === 'buff') {
      enemy.statuses.strength += intent.str;
    } else if (intent.kind === 'debuff') {
      if (intent.weak) combat.statuses.weak += intent.weak;
      if (intent.vuln) combat.statuses.vulnerable += intent.vuln;
      if (intent.brine) damagePlayer(run, combat, intent.brine, null);
    } else if (intent.kind === 'heal') {
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + intent.amt);
      pushEvent(combat, { type: 'heal', target: enemy.uid, amount: intent.amt });
    }
    decayStatuses(enemy.statuses);
  }

  checkVictory(run, combat);
  if (combat.over) return;
  for (const enemy of combat.enemies) if (enemy.alive) rollIntent(run, combat, enemy);
  beginPlayerTurn(run, combat);
}

// Quaff a potion mid-battle.
export function usePotion(run, combat, potionId) {
  if (combat.over) return false;
  if (potionId === 'healdraught') healPlayer(run, combat, 14);
  else if (potionId === 'ironbrew') gainBlock(run, combat, 14);
  else if (potionId === 'firewater') {
    for (const e of combat.enemies) if (e.alive) damageEnemy(run, combat, e, 16, false);
  } else if (potionId === 'tidesurge') combat.energy += 2;
  else if (potionId === 'clarity') drawCards(run, combat, 3);
  else if (potionId === 'whaleoil') combat.statuses.strength += 2;
  else return false;
  pushEvent(combat, { type: 'potion', potionId });
  checkVictory(run, combat);
  return true;
}

// What the player will actually take next enemy turn if nothing changes —
// shown beside End Turn so blocking decisions are informed, not guessed.
export function incomingDamage(combat) {
  let total = 0;
  for (const enemy of combat.enemies) {
    if (!enemy.alive || !enemy.intent) continue;
    const intent = enemy.intent;
    if (intent.kind === 'attack' || intent.kind === 'attackDebuff') {
      let dmg = intent.dmg + enemy.statuses.strength;
      if (enemy.statuses.weak > 0) dmg = Math.floor(dmg * 0.75);
      if (combat.statuses.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
      total += dmg * (intent.hits || 1);
    }
  }
  return total;
}
