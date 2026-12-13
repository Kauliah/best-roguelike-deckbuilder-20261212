// main.js — boot and input. Owns the UI state, routes clicks/keys/taps to
// the run and combat engines, drains combat events into damage numbers,
// shakes and sounds, and re-renders. All rules live in combat.js / run.js.

import { dailySeed } from './rng.js';
import { CARD_BY_ID, cardValues, cardName } from './cards.js';
import {
  startCombat, playCard, endTurn, usePotion, canPlay, needsTarget,
} from './combat.js';
import {
  newRun, enterNode, makeReward, gainPotion, gainRelic, addGold,
} from './run.js';
import {
  headerHtml, titleHtml, mapHtml, combatHtml, rewardHtml, shopHtml,
  restHtml, eventHtml, treasureHtml, endHtml, overlayHtml, bannerHtml,
} from './render.js';
import { sfx, startAmbient, toggleMute, isMuted } from './audio.js';
import { setupShot } from './shots.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);

const ui = {
  screen: 'title', // title | game
  run: null,
  difficulty: params.get('difficulty') || 'storm',
  seedInput: params.get('seed') || dailySeed(),
  selectedUid: null,
  overlay: null,
  pickerMode: null,
  pickerTitle: '',
  floaters: [],
  banner: '',
  shakeUids: new Set(),
  muted: false,
  transitioning: false,
};

let floaterId = 1;
let bannerTimer = null;

function render() {
  if (ui.screen === 'title' || !ui.run) {
    app.innerHTML = titleHtml(ui);
    return;
  }
  const run = ui.run;
  const screens = {
    map: () => mapHtml(run, ui),
    combat: () => combatHtml(run, ui),
    reward: () => rewardHtml(run, ui),
    shop: () => shopHtml(run, ui),
    rest: () => restHtml(run, ui),
    event: () => eventHtml(run, ui),
    treasure: () => treasureHtml(run, ui),
    victory: () => endHtml(run, ui, true),
    defeat: () => endHtml(run, ui, false),
  };
  const body = (screens[run.screen] || screens.map)();
  app.innerHTML = headerHtml(run, ui) + body + overlayHtml(run, ui) + bannerHtml(ui);
}

function showBanner(text, ms = 1150) {
  ui.banner = text;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { ui.banner = ''; render(); }, ms);
}

function addFloater(target, text, kind) {
  const floater = { id: floaterId++, target, text, kind, x: 38 + Math.random() * 24 };
  ui.floaters.push(floater);
  setTimeout(() => {
    ui.floaters = ui.floaters.filter((f) => f.id !== floater.id);
    render();
  }, 1300);
}

// Turn combat events into theatre: numbers, shakes, sounds, banners.
function drainEvents() {
  const combat = ui.run && ui.run.combat;
  if (!combat) return;
  const events = combat.events.splice(0, combat.events.length);
  for (const event of events) {
    if (event.type === 'damage') {
      if (event.amount > 0) addFloater(event.target, `-${event.amount}`, 'damage');
      else if (event.blocked > 0) addFloater(event.target, `⛨ blocked`, 'blocked');
      if (event.target === 'player' && event.amount > 0) sfx.hurt();
      else if (event.target !== 'player') {
        ui.shakeUids.add(event.target);
        setTimeout(() => { ui.shakeUids.delete(event.target); render(); }, 480);
      }
    } else if (event.type === 'block') {
      addFloater(event.target, `+${event.amount} ⛨`, 'block');
      sfx.block();
    } else if (event.type === 'heal') {
      addFloater(event.target, `+${event.amount} ♥`, 'heal');
      sfx.heal();
    } else if (event.type === 'play') {
      sfx.card();
    } else if (event.type === 'death') {
      sfx.death();
      showBanner(`${event.name} sunk!`, 900);
    } else if (event.type === 'banner') {
      if (!/quiet/i.test(event.text)) showBanner(event.text, 1000);
    } else if (event.type === 'potion') {
      sfx.potion();
    } else if (event.type === 'enemyAct') {
      if (event.kind.startsWith('attack')) sfx.attack();
    }
  }
}

function startRun(seed, difficulty) {
  ui.run = newRun(seed, difficulty);
  ui.screen = 'game';
  ui.selectedUid = null;
  ui.overlay = null;
  ui.floaters = [];
  ui.transitioning = false;
  startAmbient();
  render();
}

function beginCombat(kind) {
  const run = ui.run;
  run.combat = startCombat(run, kind);
  run.screen = 'combat';
  ui.selectedUid = null;
  drainEvents();
  render();
}

function toMap(message) {
  const run = ui.run;
  run.screen = 'map';
  run.combat = null;
  ui.selectedUid = null;
  if (message) run.message = message;
  render();
}

// After any combat action, check whether the battle just ended.
function afterCombatAction() {
  const run = ui.run;
  const combat = run.combat;
  drainEvents();
  render();
  if (!combat || !combat.over || ui.transitioning) return;
  ui.transitioning = true;
  setTimeout(() => {
    ui.transitioning = false;
    if (!combat.won) {
      run.screen = 'defeat';
      sfx.defeat();
      render();
      return;
    }
    if (combat.kind === 'boss') {
      run.screen = 'victory';
      run.stats.floorsCleared = 15;
      sfx.victory();
      render();
      return;
    }
    if (combat.kind === 'elite') run.stats.elitesSlain += 1;
    run.reward = makeReward(run, combat.kind);
    if (run.reward.potion) gainPotion(run, run.reward.potion);
    run.screen = 'reward';
    sfx.coin();
    render();
  }, 1050);
}

function tryPlayCard(uid) {
  const run = ui.run;
  const combat = run.combat;
  if (!combat || combat.over || ui.transitioning) return;
  const inst = combat.hand.find((c) => c.uid === uid);
  if (!inst) return;
  if (!canPlay(combat, inst)) {
    sfx.error();
    showBanner(`Not enough Tide — ${cardName(inst)} costs ${cardValues(inst).cost}`, 900);
    render();
    return;
  }
  const alive = combat.enemies.filter((e) => e.alive);
  if (needsTarget(inst) && alive.length > 1 && ui.selectedUid !== uid) {
    ui.selectedUid = uid;
    sfx.select();
    render();
    return;
  }
  if (ui.selectedUid === uid && needsTarget(inst) && alive.length > 1) {
    ui.selectedUid = null; // second click cancels targeting
    render();
    return;
  }
  const result = playCard(run, combat, uid, alive[0] && alive[0].uid);
  if (result.ok) {
    ui.selectedUid = null;
    afterCombatAction();
  }
}

const actions = {
  'difficulty'(el) {
    ui.difficulty = el.dataset.diff;
    sfx.select();
    render();
  },
  'start-run'() {
    const input = document.getElementById('seed-input');
    const seed = (input && input.value.trim()) || dailySeed();
    ui.seedInput = seed;
    startRun(seed, ui.difficulty);
  },
  'map-node'(el) {
    const run = ui.run;
    const node = run.map.byId[el.dataset.node];
    if (!node) return;
    const next = enterNode(run, node);
    sfx.turn();
    if (next === 'combat') beginCombat('battle');
    else if (next === 'combat-elite') beginCombat('elite');
    else if (next === 'combat-boss') beginCombat('boss');
    else {
      run.screen = next;
      render();
    }
  },
  'card'(el) {
    tryPlayCard(Number(el.dataset.uid));
  },
  'enemy'(el) {
    const run = ui.run;
    if (!ui.selectedUid || !run.combat) return;
    const result = playCard(run, run.combat, ui.selectedUid, Number(el.dataset.uid));
    if (result.ok) {
      ui.selectedUid = null;
      afterCombatAction();
    }
  },
  'end-turn'() {
    const run = ui.run;
    if (!run.combat || run.combat.over || ui.transitioning) return;
    ui.selectedUid = null;
    sfx.turn();
    endTurn(run, run.combat);
    afterCombatAction();
  },
  'potion'(el) {
    const run = ui.run;
    if (run.screen !== 'combat' || !run.combat) return;
    const index = Number(el.dataset.index);
    const potionId = run.potions[index];
    if (!potionId) return;
    if (usePotion(run, run.combat, potionId)) {
      run.potions.splice(index, 1);
      afterCombatAction();
    }
  },
  'draft-card'(el) {
    const run = ui.run;
    const inst = run.reward.cards.find((c) => c.uid === Number(el.dataset.uid));
    if (!inst) return;
    run.deck.push(inst);
    sfx.draft();
    toMap(`${cardName(inst)} added to your deck (${run.deck.length} cards). Choose where to sail next.`);
  },
  'draft-skip'() {
    addGold(ui.run, 25);
    sfx.coin();
    toMap('Skipped the draft for 25 gold. A lean deck is a fast deck.');
  },
  'shop-card'(el) {
    const run = ui.run;
    const entry = run.shop.cards[Number(el.dataset.index)];
    if (!entry || entry.sold || run.gold < entry.price) { sfx.error(); return; }
    run.gold -= entry.price;
    entry.sold = true;
    run.deck.push(entry.card);
    sfx.coin();
    render();
  },
  'shop-relic'() {
    const run = ui.run;
    const entry = run.shop.relic;
    if (!entry || entry.sold || run.gold < entry.price) { sfx.error(); return; }
    run.gold -= entry.price;
    entry.sold = true;
    gainRelic(run, entry.id);
    sfx.draft();
    render();
  },
  'shop-potion'(el) {
    const run = ui.run;
    const entry = run.shop.potions[Number(el.dataset.index)];
    if (!entry || entry.sold || run.gold < entry.price) { sfx.error(); return; }
    if (!gainPotion(run, entry.id)) { showBanner('Potion belt is full!', 900); render(); return; }
    run.gold -= entry.price;
    entry.sold = true;
    sfx.potion();
    render();
  },
  'shop-remove'() {
    ui.overlay = 'picker';
    ui.pickerMode = 'remove';
    ui.pickerTitle = '🔥 Choose a card to burn forever';
    render();
  },
  'rest-heal'() {
    const run = ui.run;
    const heal = Math.round(run.maxHp * 0.3);
    run.hp = Math.min(run.maxHp, run.hp + heal);
    sfx.heal();
    toMap(`Rested in the cove. Healed to ♥ ${run.hp}/${run.maxHp}.`);
  },
  'rest-upgrade'() {
    ui.overlay = 'picker';
    ui.pickerMode = 'upgrade';
    ui.pickerTitle = '🔨 Choose a card to upgrade';
    render();
  },
  'pick-card'(el) {
    const run = ui.run;
    const uid = Number(el.dataset.uid);
    const inst = run.deck.find((c) => c.uid === uid);
    if (!inst) return;
    if (ui.pickerMode === 'upgrade') {
      if (inst.up) { sfx.error(); return; }
      inst.up = true;
      ui.overlay = null;
      sfx.draft();
      toMap(`${cardName(inst)} re-inked in fire. Choose where to sail next.`);
    } else if (ui.pickerMode === 'remove') {
      const price = run.shop ? run.shop.removePrice : 0;
      if (run.gold < price) { sfx.error(); return; }
      run.gold -= price;
      run.deck = run.deck.filter((c) => c.uid !== uid);
      if (run.shop) run.shop.removed = true;
      ui.overlay = null;
      sfx.death();
      render();
    }
  },
  'event-choice'(el) {
    const run = ui.run;
    const choice = run.event.choices[Number(el.dataset.index)];
    if (!choice) return;
    run.eventResult = choice.apply(run);
    sfx.select();
    render();
  },
  'event-continue'() {
    const run = ui.run;
    if (run.pendingFight) {
      const kind = run.pendingFight;
      run.pendingFight = null;
      beginCombat(kind);
    } else {
      toMap('Choose where to sail next.');
    }
  },
  'leave'() {
    toMap('Choose where to sail next.');
  },
  'view-deck'() {
    ui.overlay = 'deck';
    render();
  },
  'help'() {
    ui.overlay = 'help';
    render();
  },
  'close-overlay'() {
    ui.overlay = null;
    render();
  },
  'mute'() {
    ui.muted = toggleMute();
    render();
  },
  'restart-same'() {
    startRun(ui.run.seed, ui.run.difficulty);
  },
  'restart-new'() {
    ui.screen = 'title';
    ui.run = null;
    ui.seedInput = dailySeed();
    render();
  },
};

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = actions[el.dataset.action];
  if (action) {
    event.preventDefault();
    action(el, event);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.target && event.target.id === 'seed-input') {
    if (event.key === 'Enter') actions['start-run']();
    return;
  }
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    ui.overlay = null;
    ui.selectedUid = null;
    render();
    return;
  }
  if (key === 'm') { actions.mute(); return; }
  if (!ui.run) return;
  if (key === 'h') { ui.overlay = ui.overlay === 'help' ? null : 'help'; render(); return; }
  if (key === 'd') { ui.overlay = ui.overlay === 'deck' ? null : 'deck'; render(); return; }
  if (ui.run.screen !== 'combat' || ui.overlay) return;
  if (key === 'e' || key === ' ') {
    event.preventDefault();
    actions['end-turn']();
    return;
  }
  const num = Number(key);
  if (num >= 1 && num <= 9 && ui.run.combat) {
    const inst = ui.run.combat.hand[num - 1];
    if (inst) tryPlayCard(inst.uid);
  }
});

// Boot: a ?shot= scene, a ?seed= deep link, or the title screen.
const shot = params.get('shot');
if (shot) {
  const staged = setupShot(shot, params.get('seed') || 'saltcinder-7');
  ui.run = staged.run;
  ui.screen = 'game';
  ui.floaters = staged.floaters;
  render();
} else {
  render();
}
