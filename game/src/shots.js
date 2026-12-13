// shots.js — staged scenes for screenshots (?shot=cover|map|draft|boss).
// These are not mockups: each one builds a real run through the game's own
// state and rendering, then arranges the moment worth photographing —
// mid-battle with intents up, a half-sailed chart, a draft, the boss.

import { newRun, gainRelic } from './run.js';
import { startCombat } from './combat.js';
import { makeCard } from './cards.js';
import { spawnEnemy } from './enemies.js';

function growDeck(run, ids) {
  for (const id of ids) run.deck.push(makeCard(id));
}

// Walk a plausible path up the chart so visited nodes and the "YOU" marker
// tell a mid-voyage story.
function sailTo(run, targetFloor) {
  let node = run.map.floors[0][0];
  node.visited = true;
  while (node.floor < targetFloor) {
    const nextId = node.next[Math.min(1, node.next.length - 1)];
    node = run.map.byId[nextId];
    node.visited = true;
  }
  run.currentNodeId = node.id;
  run.floor = node.floor;
  run.stats.floorsCleared = node.floor;
  return node;
}

function stageCombat(run, kind, enemyIds, handIds, tweak) {
  run.screen = 'combat';
  const combat = startCombat(run, kind);
  combat.enemies = enemyIds.map((id) => spawnEnemy(run.rng, id, run.floor, run.difficulty));
  combat.hand = handIds.map((id) => makeCard(id.replace('+', ''), id.endsWith('+')));
  combat.drawPile = run.deck.slice(0, 7);
  combat.discardPile = run.deck.slice(7, 11);
  combat.exhaustPile = run.deck.slice(11, 12);
  if (tweak) tweak(combat);
  run.combat = combat;
  return combat;
}

export function setupShot(name, seed) {
  const run = newRun(seed || 'saltcinder-7', 'storm');
  const floaters = [];

  if (name === 'cover') {
    growDeck(run, ['broadside', 'flare', 'fogbank', 'stormsail', 'saltcut', 'galeforce']);
    gainRelic(run, 'brasscompass');
    gainRelic(run, 'pearllantern');
    gainRelic(run, 'krakeneye');
    run.hp = 54;
    run.gold = 137;
    run.potions = ['firewater', 'healdraught'];
    sailTo(run, 6);
    const combat = stageCombat(run, 'battle',
      ['krakenling', 'siren', 'gull'],
      ['harpoon+', 'flare', 'fogbank', 'broadside', 'stormsail'],
      (c) => {
        c.turn = 3;
        c.energy = 2;
        c.block = 9;
        c.statuses.strength = 1;
        c.enemies[0].hp = Math.round(c.enemies[0].maxHp * 0.62);
        c.enemies[0].intent = { kind: 'attack', dmg: 13 };
        c.enemies[0].statuses.vulnerable = 2;
        c.enemies[0].statuses.brine = 3;
        c.enemies[1].intent = { kind: 'attackDebuff', dmg: 8, vuln: 1 };
        c.enemies[2].hp = 9;
        c.enemies[2].intent = { kind: 'attack', dmg: 4, hits: 2 };
      });
    floaters.push({ target: combat.enemies[0].uid, text: '-14', kind: 'damage', x: 50, static: true });
    return { run, floaters };
  }

  if (name === 'map') {
    growDeck(run, ['broadside', 'flare', 'fogbank', 'stormsail', 'saltcut', 'galeforce', 'riptide']);
    gainRelic(run, 'brasscompass');
    gainRelic(run, 'goldenspyglass');
    run.hp = 61;
    run.gold = 88;
    run.potions = ['tidesurge', 'ironbrew'];
    sailTo(run, 5);
    run.screen = 'map';
    run.message = 'The chart redraws itself. Choose where to sail next.';
    return { run, floaters };
  }

  if (name === 'draft') {
    growDeck(run, ['broadside', 'flare', 'fogbank', 'stormsail', 'saltcut']);
    gainRelic(run, 'brasscompass');
    const relic = gainRelic(run, 'coralcrown');
    run.hp = 58;
    run.gold = 164;
    run.potions = ['firewater'];
    sailTo(run, 4);
    run.screen = 'reward';
    run.reward = {
      gold: 42,
      kind: 'elite',
      relic,
      potion: 'clarity',
      picked: false,
      cards: [makeCard('maelstrom'), makeCard('tidepool'), makeCard('twinprongs'), makeCard('lighthousebeam')],
    };
    return { run, floaters };
  }

  if (name === 'boss') {
    growDeck(run, ['broadside', 'flare', 'fogbank', 'stormsail', 'saltcut', 'galeforce',
      'riptide', 'anchorfall', 'barnaclecoat', 'perfectchart']);
    gainRelic(run, 'brasscompass');
    gainRelic(run, 'tidebell');
    gainRelic(run, 'krakeneye');
    gainRelic(run, 'moonchart');
    run.hp = 48;
    run.gold = 203;
    run.potions = ['firewater', 'healdraught', 'tidesurge'];
    sailTo(run, 14);
    const combat = stageCombat(run, 'boss',
      ['lighthouse'],
      ['anchorfall', 'perfectchart', 'fogbank', 'harpoon+', 'riptide'],
      (c) => {
        c.turn = 4;
        c.energy = 3;
        c.block = 12;
        c.statuses.strength = 2;
        c.statuses.dexterity = 1;
        c.statuses.barnacles = 3;
        c.powers = ['tidepool'];
        const boss = c.enemies[0];
        boss.hp = 132;
        boss.intent = { kind: 'attackDebuff', dmg: 18, vuln: 1 };
        boss.statuses.vulnerable = 2;
        boss.statuses.brine = 4;
      });
    floaters.push({ target: combat.enemies[0].uid, text: '-21', kind: 'damage', x: 50, static: true });
    return { run, floaters };
  }

  return { run, floaters };
}
