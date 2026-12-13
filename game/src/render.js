// render.js — draws every screen as HTML strings (crisp text at any size)
// with inline SVG art painted in code. No images, no fonts, no network.
// Everything is sized BIG: screenshots get shrunk into a contact sheet, so
// card text, intent badges and HP numbers must survive at thumbnail size.

import { CARD_BY_ID, cardValues, cardName, describeCard } from './cards.js';
import { intentBadge, intentText } from './enemies.js';
import { RELIC_BY_ID, POTION_BY_ID } from './relics.js';
import { NODE_TYPES, reachableNodes } from './mapgen.js';
import { incomingDamage } from './combat.js';
import { DIFFICULTIES, score } from './run.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// ---------------------------------------------------------------- card art
const ART_GLYPH = {
  harpoon: '➶', hull: '⛵', lantern: '✦', line: '⌇', hook: '⚓', cannon: '✸',
  prongs: 'Ψ', knife: '†', ram: '➤', flare: '☀', net: '▦', keel: '⛴',
  wave: '≈', axe: '⚒', caulk: '▤', chart: '✎', squall: '≋', jar: '⚱',
  ballast: '⚖', rigging: '♆', coat: '☂', wind: '≫', riptide: '↺',
  anchor: '⚓', glass: '◇', sail: '△', pool: '◍', barnacle: '✿', keg: '✹',
  undertow: '↯', compass: '✧', ironkeel: '⬟', gale: '≋', beam: '☼',
  dive: '↓', fog: '☁', whirl: '◎', brineblade: '†', maelstrom: '◉',
  leviathan: '♆', eternal: '∞', atlas: '✚', perfect: '✎', ghost: '☾',
  bell: '♩', order: '♛', tsunami: '≈', secondhull: '⛵',
};

function hashHue(text) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 360;
  return h;
}

export function cardArtSvg(art, type) {
  const hue = hashHue(art);
  const glyph = ART_GLYPH[art] || '✦';
  return `<svg class="card-art-svg" viewBox="0 0 200 110" aria-hidden="true">
    <defs><linearGradient id="cg-${art}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${hue} 70% 42%)"/>
      <stop offset="1" stop-color="hsl(${(hue + 50) % 360} 75% 20%)"/>
    </linearGradient></defs>
    <rect width="200" height="110" fill="url(#cg-${art})"/>
    <circle cx="158" cy="26" r="15" fill="hsl(48 100% 78% / .9)"/>
    <path d="M0 78 Q25 62 50 78 T100 78 T150 78 T200 78 V110 H0 Z" fill="hsl(${hue} 80% 14% / .55)"/>
    <path d="M0 92 Q25 78 50 92 T100 92 T150 92 T200 92 V110 H0 Z" fill="hsl(${hue} 85% 9% / .7)"/>
    <text x="100" y="74" text-anchor="middle" font-size="58" fill="#fff7e0"
      style="text-shadow:none" font-family="Georgia,serif">${glyph}</text>
    ${type === 'power' ? '<circle cx="100" cy="46" r="34" fill="none" stroke="#ffd60a" stroke-width="3" stroke-dasharray="6 5"/>' : ''}
  </svg>`;
}

const RARITY_LABEL = { starter: 'Starter', common: 'Common', uncommon: 'Uncommon', rare: '★ Rare' };

// One card face. opts: {size:'hand'|'draft'|'mini', action, extra, dim, selected, playable}
export function cardHtml(inst, opts = {}) {
  const def = CARD_BY_ID[inst.id];
  const v = cardValues(inst);
  const size = opts.size || 'hand';
  const classes = [
    'card', `card-${size}`, `type-${def.type}`, `rarity-${def.rarity}`,
    opts.dim ? 'card-dim' : '', opts.selected ? 'card-selected' : '',
    opts.playable ? 'card-playable' : '',
  ].join(' ');
  const action = opts.action ? `data-action="${opts.action}" data-uid="${inst.uid}"` : '';
  return `<button type="button" class="${classes}" ${action} ${opts.extra || ''}
      title="${esc(cardName(inst))} — ${esc(describeCard(inst))}">
    <span class="card-cost">${v.cost}</span>
    <span class="card-name">${esc(cardName(inst))}</span>
    <span class="card-art">${cardArtSvg(def.art, def.type)}</span>
    <span class="card-type">${def.type.toUpperCase()} · ${RARITY_LABEL[def.rarity]}</span>
    <span class="card-text">${esc(describeCard(inst))}</span>
    ${opts.footer ? `<span class="card-footer">${opts.footer}</span>` : ''}
  </button>`;
}

// ------------------------------------------------------------- enemy art
// Silhouettes drawn from primitives, tinted per enemy. Eyes always glow so
// the beast reads at thumbnail size.
export function enemyArtSvg(art, hue, boss = false) {
  const body = `hsl(${hue} 55% 34%)`;
  const dark = `hsl(${hue} 60% 20%)`;
  const light = `hsl(${hue} 70% 55%)`;
  const eye = '#ffd60a';
  const eyes = (x1, x2, y, r = 7) =>
    `<circle cx="${x1}" cy="${y}" r="${r}" fill="${eye}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${eye}"/>
     <circle cx="${x1}" cy="${y}" r="${r / 2.4}" fill="#14100a"/><circle cx="${x2}" cy="${y}" r="${r / 2.4}" fill="#14100a"/>`;
  const teeth = (x, y, n, w = 11, h = 15) =>
    Array.from({ length: n }, (_, i) =>
      `<path d="M${x + i * w} ${y} l${w / 2} ${h} l${w / 2} ${-h} Z" fill="#f4ecd8"/>`).join('');

  let inner = '';
  switch (art) {
    case 'gull':
      inner = `<ellipse cx="100" cy="118" rx="52" ry="40" fill="${body}"/>
        <path d="M52 108 Q6 62 18 40 Q58 58 76 92 Z" fill="${dark}"/>
        <path d="M148 108 Q194 62 182 40 Q142 58 124 92 Z" fill="${dark}"/>
        <circle cx="100" cy="76" r="30" fill="${light}"/>
        <path d="M100 84 L100 122 L86 92 Z" fill="#f76b15"/><path d="M100 84 L100 122 L114 92 Z" fill="#e5484d"/>
        ${eyes(88, 112, 70)}`;
      break;
    case 'crab':
      inner = `<ellipse cx="100" cy="122" rx="58" ry="40" fill="${body}"/>
        <path d="M48 96 Q14 66 26 36 Q58 44 62 80 Z" fill="${light}"/>
        <path d="M152 96 Q186 66 174 36 Q142 44 138 80 Z" fill="${light}"/>
        <path d="M52 150 l-34 22 M66 158 l-24 26 M148 150 l34 22 M134 158 l24 26" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>
        <path d="M84 88 v-22 M116 88 v-22" stroke="${dark}" stroke-width="7"/>
        ${eyes(84, 116, 60)}${teeth(78, 132, 4)}`;
      break;
    case 'jelly': case 'motherjelly':
      inner = `<path d="M42 104 a58 58 0 0 1 116 0 q-14 12 -29 0 q-15 12 -29 0 q-14 12 -29 0 q-15 12 -29 0 Z" fill="${light}" opacity=".92"/>
        <path d="M62 112 q-8 34 4 58 M88 116 q-6 36 2 62 M114 116 q6 36 -2 62 M140 112 q8 34 -4 58"
          stroke="${body}" stroke-width="8" fill="none" stroke-linecap="round"/>
        <circle cx="100" cy="72" r="17" fill="#ffe9a8"/>
        ${eyes(82, 118, 88)}`;
      break;
    case 'eel':
      inner = `<path d="M28 160 Q70 96 104 122 T168 52" stroke="${body}" stroke-width="34" fill="none" stroke-linecap="round"/>
        <path d="M28 160 Q70 96 104 122 T168 52" stroke="${light}" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="4 16"/>
        <circle cx="168" cy="50" r="24" fill="${body}"/>
        ${eyes(160, 180, 44, 6)}${teeth(154, 62, 3, 9, 12)}`;
      break;
    case 'urchin':
      inner = Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return `<path d="M100 108 L${100 + Math.cos(a) * 86} ${108 + Math.sin(a) * 82}" stroke="${dark}" stroke-width="8" stroke-linecap="round"/>`;
      }).join('') + `<circle cx="100" cy="108" r="46" fill="${body}"/>${eyes(84, 116, 100)}${teeth(82, 122, 4, 10, 13)}`;
      break;
    case 'siren':
      inner = `<path d="M100 30 q34 40 20 78 q26 30 8 66 q-28 -24 -28 -52 q0 28 -28 52 q-18 -36 8 -66 q-14 -38 20 -78Z" fill="${body}"/>
        <circle cx="100" cy="62" r="25" fill="${light}"/>
        <path d="M74 52 q-16 -30 6 -40 M126 52 q16 -30 -6 -40" stroke="${dark}" stroke-width="10" fill="none" stroke-linecap="round"/>
        ${eyes(90, 110, 60, 6)}<ellipse cx="100" cy="78" rx="7" ry="10" fill="#5b1030"/>`;
      break;
    case 'shark':
      inner = `<path d="M18 108 Q84 52 150 84 L188 52 L178 104 L190 150 L146 126 Q82 158 18 108Z" fill="${body}"/>
        <path d="M84 74 L106 34 L118 78 Z" fill="${dark}"/>
        <path d="M30 112 Q84 142 142 122 Q84 158 30 112Z" fill="#e8eef2"/>
        ${eyes(52, 52, 96, 7)}${teeth(34, 112, 6, 12, 16)}`;
      break;
    case 'keeper': case 'admiral':
      inner = `<path d="M62 188 L74 92 Q100 74 126 92 L138 188 Z" fill="${dark}"/>
        <circle cx="100" cy="62" r="27" fill="${light}"/>
        <path d="M66 48 h68 l-8 -20 h-52 Z" fill="${body}"/>
        <rect x="140" y="86" width="30" height="42" rx="5" fill="#2a2118"/>
        <rect x="146" y="93" width="18" height="28" fill="#ffd60a"/>
        <path d="M126 104 q16 2 22 8" stroke="${dark}" stroke-width="10" fill="none"/>
        ${eyes(89, 111, 60, 6)}<path d="M86 82 q14 8 28 0" stroke="#14100a" stroke-width="5" fill="none"/>`;
      break;
    case 'turtle':
      inner = `<path d="M30 140 a72 56 0 0 1 144 0 Z" fill="${body}"/>
        <path d="M58 128 a44 36 0 0 1 88 0 Z" fill="${dark}"/>
        <path d="M102 92 v44 M70 108 l64 0" stroke="${light}" stroke-width="6"/>
        <circle cx="178" cy="126" r="19" fill="${light}"/>
        <path d="M44 148 l-18 22 M150 148 l16 22" stroke="${dark}" stroke-width="12" stroke-linecap="round"/>
        ${eyes(172, 186, 120, 5)}`;
      break;
    case 'kraken': case 'leviathan':
      inner = `<path d="M52 96 a48 52 0 0 1 96 0 l0 26 q-24 14 -48 0 q-24 14 -48 0 Z" fill="${body}"/>
        <path d="M58 122 q-26 30 -8 56 M84 130 q-10 34 6 52 M116 130 q10 34 -6 52 M142 122 q26 30 8 56"
          stroke="${dark}" stroke-width="13" fill="none" stroke-linecap="round"/>
        ${eyes(80, 120, 88, 9)}${teeth(82, 108, 4, 10, 13)}`;
      break;
    case 'manta':
      inner = `<path d="M100 58 Q170 30 196 96 Q150 128 100 118 Q50 128 4 96 Q30 30 100 58Z" fill="${dark}"/>
        <path d="M100 118 q4 40 -14 62" stroke="${body}" stroke-width="7" fill="none" stroke-linecap="round"/>
        <circle cx="70" cy="88" r="6" fill="${light}"/><circle cx="130" cy="88" r="6" fill="${light}"/>
        ${eyes(88, 112, 76, 6)}`;
      break;
    case 'whale':
      inner = `<path d="M16 104 Q60 48 138 62 L186 34 L176 88 L188 128 L140 118 Q66 152 16 104Z" fill="${body}"/>
        <path d="M28 116 Q84 140 138 116 Q80 150 28 116Z" fill="#dfe9ee"/>
        <path d="M70 58 q-6 -26 12 -36 M88 56 q2 -28 20 -34" stroke="${light}" stroke-width="7" fill="none" stroke-linecap="round"/>
        ${eyes(48, 48, 96, 7)}`;
      break;
    case 'wraith':
      inner = `<path d="M56 180 L62 84 a38 42 0 0 1 76 0 L144 180 l-16 -18 l-14 18 l-14 -18 l-14 18 l-14 -18 Z" fill="${light}" opacity=".88"/>
        <ellipse cx="84" cy="86" rx="8" ry="13" fill="#0c2422"/><ellipse cx="116" cy="86" rx="8" ry="13" fill="#0c2422"/>
        <ellipse cx="100" cy="116" rx="9" ry="15" fill="#0c2422"/>`;
      break;
    case 'angler':
      inner = `<ellipse cx="98" cy="118" rx="66" ry="50" fill="${dark}"/>
        <path d="M104 74 Q120 30 152 34" stroke="${body}" stroke-width="7" fill="none"/>
        <circle cx="156" cy="36" r="14" fill="#ffe9a8"/>
        ${eyes(66, 104, 102, 8)}${teeth(52, 128, 8, 12, 20)}`;
      break;
    case 'lighthouse':
      inner = `<path d="M74 196 L86 78 h28 L126 196 Z" fill="#e8e0cc"/>
        <path d="M80 150 h40 l3 26 h-46 Z M84 104 h32 l2 22 h-36 Z" fill="#c73e3a"/>
        <rect x="80" y="48" width="40" height="32" rx="4" fill="#2a2118"/>
        <circle cx="100" cy="64" r="13" fill="#ffd60a"/>
        <path d="M72 48 h56 l-10 -18 h-36 Z" fill="${dark}"/>
        <path d="M86 64 L8 30 L14 88 Z M114 64 L192 30 L186 88 Z" fill="#ffd60a" opacity=".28"/>
        <path d="M40 196 q30 -22 60 0 q30 -22 60 0 v8 h-120Z" fill="${dark}"/>
        ${eyes(92, 108, 64, 4)}`;
      break;
    default:
      inner = `<circle cx="100" cy="104" r="58" fill="${body}"/>${eyes(80, 120, 96, 9)}${teeth(78, 122, 4)}`;
  }
  return `<svg class="enemy-svg${boss ? ' enemy-svg-boss' : ''}" viewBox="0 0 200 200" aria-hidden="true">${inner}</svg>`;
}

export function playerArtSvg() {
  return `<svg class="enemy-svg player-svg" viewBox="0 0 200 200" aria-hidden="true">
    <path d="M30 168 Q100 140 170 168 L156 192 H44 Z" fill="#5b3a22"/>
    <path d="M100 168 V44" stroke="#3a2817" stroke-width="8"/>
    <path d="M104 48 Q156 84 108 128 Z" fill="#f2e7c9"/>
    <path d="M96 58 Q56 88 94 122 Z" fill="#d9c69a"/>
    <path d="M82 168 L88 92 Q100 82 112 92 L118 168 Z" fill="#274b5c"/>
    <path d="M88 92 L100 168 L112 92 L100 104 Z" fill="#f2e7c9"/>
    <circle cx="100" cy="36" r="17" fill="#e8b48c"/>
    <path d="M76 30 h48 l-7 -15 h-34 Z" fill="#274b5c"/>
    <rect x="146" y="118" width="24" height="34" rx="4" fill="#2a2118"/>
    <rect x="151" y="124" width="14" height="22" fill="#ffd60a"/>
    <path d="M112 118 q20 4 30 12" stroke="#274b5c" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="93" cy="34" r="3.4" fill="#14100a"/><circle cx="107" cy="34" r="3.4" fill="#14100a"/>
  </svg>`;
}

// --------------------------------------------------------------- header
export function headerHtml(run, ui) {
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
  const potions = run.potions.map((id, i) => {
    const p = POTION_BY_ID[id];
    const usable = run.screen === 'combat' && run.combat && !run.combat.over;
    return `<button type="button" class="potion-chip${usable ? ' potion-usable' : ''}"
      data-action="potion" data-index="${i}" title="${esc(p.name)} — ${esc(p.text)}${usable ? ' (click to use)' : ''}"
      style="--potion:${p.color}">${p.icon}</button>`;
  }).join('');
  const hpPct = Math.max(0, Math.min(100, (run.hp / run.maxHp) * 100));
  return `<header class="topbar">
    <div class="brand">⚓ SALTCINDER ATLAS</div>
    <div class="stat hp-stat" title="Hull / HP">
      <span class="stat-icon">♥</span>
      <span class="hp-bar"><span class="hp-fill" style="width:${hpPct}%"></span>
      <span class="hp-num">${run.hp}/${run.maxHp}</span></span>
    </div>
    <div class="stat" title="Gold">🪙 <b>${run.gold}</b></div>
    <div class="stat" title="Floor">🗺 Floor <b>${Math.min(run.floor + 1, 15)}/15</b></div>
    <button type="button" class="stat stat-btn" data-action="view-deck" title="View your deck">🂠 Deck <b>${run.deck.length}</b></button>
    <div class="relic-row" title="Relics">${relics || '<span class="dim">no relics yet</span>'}</div>
    <div class="potion-row">${potions}</div>
    <button type="button" class="stat stat-btn" data-action="help" title="Help (H)">? Help</button>
    <button type="button" class="stat stat-btn" data-action="mute" title="Mute (M)">${ui.muted ? '🔇' : '🔊'}</button>
  </header>`;
}

function statusChips(statuses, isPlayer = false) {
  const defs = [
    ['strength', '▲ STR', 'buff'], ['dexterity', '◆ DEX', 'buff'],
    ['barnacles', '✿ Barnacles', 'buff'], ['vulnerable', '◎ Vuln', 'debuff'],
    ['weak', '▽ Weak', 'debuff'], ['brine', '☠ Brine', 'debuff'],
  ];
  const chips = defs
    .filter(([key]) => statuses[key] > 0)
    .map(([key, label, tone]) => `<span class="status-chip ${tone}">${label} ${statuses[key]}</span>`)
    .join('');
  return chips ? `<div class="status-row${isPlayer ? ' status-player' : ''}">${chips}</div>` : '';
}

function floatersHtml(ui, target) {
  return ui.floaters
    .filter((f) => String(f.target) === String(target))
    .map((f) => `<span class="floater floater-${f.kind}${f.static ? ' floater-static' : ''}" style="left:${f.x}%">${esc(f.text)}</span>`)
    .join('');
}

// ----------------------------------------------------------------- title
export function titleHtml(ui) {
  const diffs = Object.entries(DIFFICULTIES).map(([key, d]) => `
    <button type="button" class="diff-btn${ui.difficulty === key ? ' diff-on' : ''}"
      data-action="difficulty" data-diff="${key}">
      <b>${d.label}</b><small>${d.blurb} · ${d.maxHp} HP</small>
    </button>`).join('');
  return `<section class="screen title-screen">
    <div class="title-waves" aria-hidden="true"></div>
    <div class="title-card">
      <div class="title-kicker">A ROGUELIKE DECKBUILDER OF THE DROWNED ARCHIPELAGO</div>
      <h1 class="game-title">SALTCINDER<br>ATLAS</h1>
      <p class="title-sub">You are the tide-cartographer. The islands redraw themselves every
        voyage — chart a deck of harpoons, lanterns and storms, read each beast's intent,
        and reach the Last Lighthouse on floor 15.</p>
      <div class="diff-row">${diffs}</div>
      <label class="seed-label">Voyage seed
        <input id="seed-input" class="seed-input" value="${esc(ui.seedInput)}" maxlength="40"
          autocomplete="off" spellcheck="false">
      </label>
      <button type="button" class="big-btn" data-action="start-run">⚓ Set Sail</button>
      <div class="title-how">
        <span>🃏 Play cards with <b>Tide</b> (3/turn)</span>
        <span>⚔ Enemy <b>intents</b> show what's coming</span>
        <span>🗺 Pick your path on the <b>sea-chart</b></span>
        <span>💎 Draft cards, grab relics, kill the Lighthouse</span>
      </div>
      <p class="title-keys">Keys: <b>1–9</b> play card · <b>E</b> end turn · <b>D</b> deck · <b>H</b> help · <b>M</b> mute</p>
    </div>
  </section>`;
}

// ------------------------------------------------------------------- map
export function mapHtml(run, ui) {
  const map = run.map;
  const reachable = new Set(reachableNodes(map, run.currentNodeId).map((n) => n.id));
  const W = 880;
  const H = 600;
  const pos = (node) => ({
    x: 60 + node.x * (W - 120),
    y: H - 44 - (node.floor / 14) * (H - 96),
  });
  let paths = '';
  for (const row of map.floors) {
    for (const node of row) {
      const a = pos(node);
      for (const nextId of node.next) {
        const b = pos(map.byId[nextId]);
        const hot = node.id === run.currentNodeId && reachable.has(nextId);
        const done = node.visited && map.byId[nextId].visited;
        paths += `<path d="M${a.x} ${a.y} Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2} ${b.x} ${b.y}"
          class="map-path${hot ? ' map-path-hot' : ''}${done ? ' map-path-done' : ''}"/>`;
      }
    }
  }
  let nodes = '';
  for (const row of map.floors) {
    for (const node of row) {
      const p = pos(node);
      const type = NODE_TYPES[node.type];
      const isCurrent = node.id === run.currentNodeId;
      const canGo = reachable.has(node.id);
      const r = node.type === 'boss' ? 27 : 17;
      nodes += `<g class="map-node${canGo ? ' map-node-go' : ''}${isCurrent ? ' map-node-here' : ''}${node.visited && !isCurrent ? ' map-node-done' : ''}"
          ${canGo ? `data-action="map-node" data-node="${node.id}"` : ''} transform="translate(${p.x},${p.y})">
        <title>Floor ${node.floor + 1}: ${type.label}${canGo ? ' — click to sail here' : ''}</title>
        <circle r="${r}" fill="${type.color}"/>
        <text y="${node.type === 'boss' ? 10 : 7}" text-anchor="middle" font-size="${node.type === 'boss' ? 28 : 18}">${type.icon}</text>
        ${isCurrent ? '<circle r="24" class="map-here-ring"/><text x="30" y="6" class="map-you">⛵ YOU</text>' : ''}
      </g>`;
    }
  }
  const legend = Object.values(NODE_TYPES).map((t) =>
    `<span class="legend-item"><span class="legend-dot" style="background:${t.color}">${t.icon}</span>${t.label}</span>`).join('');
  return `<section class="screen map-screen">
    <div class="map-head">
      <h2>🗺 The Sea-Chart</h2>
      <p>${esc(run.message || 'Choose where to sail next.')} <span class="dim">Glowing harbours are within reach — the Lighthouse waits at the top.</span></p>
    </div>
    <div class="map-wrap">
      <svg class="map-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sea chart map">${paths}${nodes}</svg>
      <aside class="map-side">
        <h3>Legend</h3>${legend}
        <div class="map-progress">
          <div>Floor <b>${Math.min(run.floor + 1, 15)} / 15</b></div>
          <div>Deck <b>${run.deck.length} cards</b></div>
          <div>Relics <b>${run.relics.length}</b></div>
          <div>Score <b>${score(run)}</b></div>
        </div>
        <p class="dim">Elites ☠ drop relics. Rest coves ⛺ heal or upgrade. Merchants 🪙 sell charts and remove cursed ones.</p>
      </aside>
    </div>
  </section>`;
}

// ---------------------------------------------------------------- combat
export function combatHtml(run, ui) {
  const combat = run.combat;
  const selected = combat.hand.find((c) => c.uid === ui.selectedUid);
  const targeting = selected && CARD_BY_ID[selected.id].target === 'enemy';

  const enemies = combat.enemies.map((enemy) => {
    if (!enemy.alive) {
      return `<div class="enemy enemy-dead"><div class="enemy-ghost">☠</div><div class="enemy-name">${esc(enemy.name)}</div><div class="dim">sunk</div></div>`;
    }
    const badge = intentBadge(enemy.intent);
    const hpPct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
    const shake = ui.shakeUids.has(enemy.uid) ? ' enemy-shake' : '';
    return `<div class="enemy${enemy.boss ? ' enemy-boss' : ''}${enemy.elite ? ' enemy-elite' : ''}${targeting ? ' enemy-targetable' : ''}${shake}"
        data-action="enemy" data-uid="${enemy.uid}" title="${esc(enemy.name)} — ${esc(intentText(enemy.intent))}">
      <div class="intent-badge intent-${badge.tone}" title="${esc(intentText(enemy.intent))}">
        <span class="intent-icon">${badge.icon}</span><span class="intent-num">${esc(badge.label)}</span>
      </div>
      <div class="enemy-art">${enemyArtSvg(enemy.art, enemy.hue, enemy.boss)}${floatersHtml(ui, enemy.uid)}</div>
      <div class="enemy-name">${enemy.elite ? '☠ ' : ''}${esc(enemy.name)}</div>
      <div class="hp-bar enemy-hp"><span class="hp-fill" style="width:${hpPct}%"></span>
        <span class="hp-num">♥ ${enemy.hp}/${enemy.maxHp}</span>
        ${enemy.block > 0 ? `<span class="block-chip">⛨ ${enemy.block}</span>` : ''}
      </div>
      ${statusChips(enemy.statuses)}
    </div>`;
  }).join('');

  const hand = combat.hand.map((inst, i) => {
    const v = cardValues(inst);
    const playable = v.cost <= combat.energy && !combat.over;
    const angle = (i - (combat.hand.length - 1) / 2) * 3.2;
    const lift = Math.abs(i - (combat.hand.length - 1) / 2) * 7;
    return `<div class="hand-slot" style="transform:rotate(${angle}deg) translateY(${lift}px)">
      ${cardHtml(inst, {
        size: 'hand', action: 'card', playable, dim: !playable,
        selected: inst.uid === ui.selectedUid,
        footer: `<span class="key-hint">${i + 1}</span>`,
      })}
    </div>`;
  }).join('');

  const orbs = Array.from({ length: Math.max(combat.maxEnergy, combat.energy) }, (_, i) =>
    `<span class="tide-orb${i < combat.energy ? ' tide-full' : ''}">🌊</span>`).join('');
  const incoming = incomingDamage(combat);
  const powers = combat.powers.length
    ? `<div class="powers-row">Powers: ${combat.powers.map((p) => `<span class="power-chip">✦ ${esc(p)}</span>`).join(' ')}</div>`
    : '';

  return `<section class="screen combat-screen${combat.kind === 'boss' ? ' combat-boss' : ''}">
    <div class="battlefield">
      <div class="player-side">
        <div class="player-art">${playerArtSvg()}${floatersHtml(ui, 'player')}</div>
        <div class="enemy-name">⛵ The Cartographer</div>
        <div class="hp-bar player-hp"><span class="hp-fill" style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></span>
          <span class="hp-num">♥ ${run.hp}/${run.maxHp}</span>
          ${combat.block > 0 ? `<span class="block-chip block-big">⛨ ${combat.block}</span>` : ''}
        </div>
        ${statusChips(combat.statuses, true)}
        ${powers}
      </div>
      <div class="vs-badge">⚔<small>Turn ${combat.turn}</small></div>
      <div class="enemies">${enemies}</div>
    </div>
    ${targeting ? '<div class="target-hint">🎯 Choose a target for ' + esc(cardName(selected)) + ' — or click the card again to cancel</div>' : ''}
    <div class="combat-bottom">
      <div class="tide-box">
        <div class="tide-orbs">${orbs}</div>
        <div class="tide-num">${combat.energy}/${combat.maxEnergy} TIDE</div>
      </div>
      <div class="hand">${hand || '<div class="empty-hand">No cards in hand — End Turn.</div>'}</div>
      <div class="combat-actions">
        <div class="pile-row">
          <span class="pile" title="Draw pile">🂠<b>${combat.drawPile.length}</b><small>draw</small></span>
          <span class="pile" title="Discard pile">♻<b>${combat.discardPile.length}</b><small>discard</small></span>
          <span class="pile" title="Exhaust pile">🔥<b>${combat.exhaustPile.length}</b><small>exhaust</small></span>
        </div>
        <button type="button" class="end-turn-btn" data-action="end-turn">
          END TURN ⏭
          <small>${incoming > 0 ? `incoming ⚔ ${incoming}${combat.block ? ` · your ⛨ ${combat.block}` : ''}` : 'no attack incoming'}</small>
        </button>
      </div>
    </div>
  </section>`;
}

// ---------------------------------------------------------------- reward
export function rewardHtml(run, ui) {
  const reward = run.reward;
  const cards = reward.cards.map((inst) => cardHtml(inst, { size: 'draft', action: 'draft-card' })).join('');
  const potion = reward.potion ? POTION_BY_ID[reward.potion] : null;
  return `<section class="screen reward-screen">
    <h2 class="screen-title">🏆 Victory at sea!</h2>
    <div class="loot-row">
      <span class="loot-chip">🪙 +${reward.gold} gold</span>
      ${reward.relic ? `<span class="loot-chip loot-relic">${reward.relic.icon} Relic: ${esc(reward.relic.name)} — ${esc(reward.relic.text)}</span>` : ''}
      ${potion ? `<span class="loot-chip">${potion.icon} ${esc(potion.name)} ${run.potions.length >= run.potionSlots ? '(belt full!)' : 'added'}</span>` : ''}
      <span class="loot-chip">♥ ${run.hp}/${run.maxHp} HP</span>
      <span class="loot-chip">🂠 Deck: ${run.deck.length} cards</span>
    </div>
    <h3 class="draft-title">Choose a card to add to your deck</h3>
    <div class="draft-row">${cards}</div>
    <button type="button" class="ghost-btn" data-action="draft-skip">Skip — take 🪙 25 gold instead</button>
  </section>`;
}

// ------------------------------------------------------------------ shop
export function shopHtml(run, ui) {
  const shop = run.shop;
  const cards = shop.cards.map((entry, i) => `
    <div class="shop-slot">
      ${cardHtml(entry.card, { size: 'mini', action: entry.sold ? null : 'shop-card', dim: entry.sold || run.gold < entry.price, extra: `data-index="${i}"` })}
      <div class="price-tag">${entry.sold ? 'SOLD' : `🪙 ${entry.price}`}</div>
    </div>`).join('');
  const relic = shop.relic ? RELIC_BY_ID[shop.relic.id] : null;
  const potions = shop.potions.map((entry, i) => {
    const p = POTION_BY_ID[entry.id];
    return `<button type="button" class="shop-item" data-action="shop-potion" data-index="${i}" ${entry.sold || run.gold < entry.price ? 'disabled' : ''}>
      <span class="shop-item-icon">${p.icon}</span><b>${esc(p.name)}</b><small>${esc(p.text)}</small>
      <span class="price-tag">${entry.sold ? 'SOLD' : `🪙 ${entry.price}`}</span></button>`;
  }).join('');
  return `<section class="screen shop-screen">
    <h2 class="screen-title">🪙 The Merchant of Low Water</h2>
    <p class="screen-sub">"Charts, tonics, and I’ll even burn a card you hate." You have <b>🪙 ${run.gold}</b>.</p>
    <div class="shop-cards">${cards}</div>
    <div class="shop-row">
      ${relic ? `<button type="button" class="shop-item shop-relic" data-action="shop-relic" ${shop.relic.sold || run.gold < shop.relic.price ? 'disabled' : ''}>
        <span class="shop-item-icon">${relic.icon}</span><b>${esc(relic.name)}</b><small>${esc(relic.text)}</small>
        <span class="price-tag">${shop.relic.sold ? 'SOLD' : `🪙 ${shop.relic.price}`}</span></button>` : ''}
      ${potions}
      <button type="button" class="shop-item" data-action="shop-remove" ${shop.removed || run.gold < shop.removePrice ? 'disabled' : ''}>
        <span class="shop-item-icon">🔥</span><b>Burn a Card</b><small>Remove one card from your deck forever.</small>
        <span class="price-tag">${shop.removed ? 'DONE' : shop.removePrice === 0 ? 'FREE' : `🪙 ${shop.removePrice}`}</span></button>
    </div>
    <button type="button" class="big-btn" data-action="leave">⛵ Sail On</button>
  </section>`;
}

// ------------------------------------------------------------------ rest
export function restHtml(run, ui) {
  const heal = Math.round(run.maxHp * 0.3);
  return `<section class="screen rest-screen">
    <h2 class="screen-title">⛺ Rest Cove</h2>
    <p class="screen-sub">Still water, dry sand, a fire that asks nothing of you. HP <b>♥ ${run.hp}/${run.maxHp}</b>.</p>
    <div class="choice-row">
      <button type="button" class="choice-card" data-action="rest-heal">
        <span class="choice-icon">🛌</span><b>Rest</b>
        <small>Heal ${heal} HP (30% of max).</small>
      </button>
      <button type="button" class="choice-card" data-action="rest-upgrade">
        <span class="choice-icon">🔨</span><b>Re-ink a Chart</b>
        <small>Upgrade one card in your deck — bigger numbers, same cost.</small>
      </button>
      <button type="button" class="choice-card" data-action="leave">
        <span class="choice-icon">⛵</span><b>Sail On</b>
        <small>Skip the cove. The tide waits for no one.</small>
      </button>
    </div>
  </section>`;
}

// ----------------------------------------------------------------- event
export function eventHtml(run, ui) {
  const event = run.event;
  if (run.eventResult) {
    return `<section class="screen event-screen">
      <h2 class="screen-title">? ${esc(event.title)}</h2>
      <p class="event-text">${esc(run.eventResult)}</p>
      <button type="button" class="big-btn" data-action="event-continue">⛵ Sail On</button>
    </section>`;
  }
  const choices = event.choices.map((choice, i) => `
    <button type="button" class="choice-card" data-action="event-choice" data-index="${i}">
      <b>${esc(choice.label)}</b><small>${esc(choice.hint)}</small>
    </button>`).join('');
  return `<section class="screen event-screen">
    <h2 class="screen-title">? ${esc(event.title)}</h2>
    <p class="event-text">${esc(event.text)}</p>
    <div class="choice-row">${choices}</div>
  </section>`;
}

// -------------------------------------------------------------- treasure
export function treasureHtml(run, ui) {
  const t = run.treasure || {};
  return `<section class="screen treasure-screen">
    <h2 class="screen-title">💎 Sunken Treasure!</h2>
    <div class="treasure-chest">🧰</div>
    <div class="loot-row">
      <span class="loot-chip">🪙 +${t.gold || 0} gold</span>
      ${t.relic ? `<span class="loot-chip loot-relic">${t.relic.icon} ${esc(t.relic.name)} — ${esc(t.relic.text)}</span>` : '<span class="loot-chip">No relic — the sea keeps its best secrets.</span>'}
    </div>
    <button type="button" class="big-btn" data-action="leave">⛵ Sail On</button>
  </section>`;
}

// ------------------------------------------------------------ end screens
export function endHtml(run, ui, won) {
  const s = run.stats;
  return `<section class="screen end-screen ${won ? 'end-win' : 'end-lose'}">
    <div class="end-icon">${won ? '🗼✦' : '☠'}</div>
    <h2 class="end-title">${won ? 'THE LIGHT IS YOURS' : 'THE CHART DROWNS'}</h2>
    <p class="screen-sub">${won
      ? 'The Last Lighthouse goes dark, then kind. Every island settles into place — your atlas, finally true.'
      : `Your voyage ends on floor ${run.floor + 1}. The archipelago folds your chart away and redraws itself, as it always does.`}</p>
    <div class="summary-grid">
      <div><b>${score(run)}</b><small>FINAL SCORE</small></div>
      <div><b>${s.floorsCleared + (won ? 1 : 0)}/15</b><small>FLOORS</small></div>
      <div><b>${s.kills}</b><small>BEASTS SUNK</small></div>
      <div><b>${s.elitesSlain}</b><small>ELITES</small></div>
      <div><b>${run.deck.length}</b><small>DECK SIZE</small></div>
      <div><b>${run.relics.length}</b><small>RELICS</small></div>
      <div><b>${s.cardsPlayed}</b><small>CARDS PLAYED</small></div>
      <div><b>${run.gold}</b><small>GOLD LEFT</small></div>
    </div>
    <p class="dim">Seed <b>${esc(run.seed)}</b> · ${DIFFICULTIES[run.difficulty].label} · Deck: ${run.deck.map((c) => esc(cardName(c))).join(', ')}</p>
    <div class="end-btns">
      <button type="button" class="big-btn" data-action="restart-same">↻ Sail This Seed Again</button>
      <button type="button" class="ghost-btn" data-action="restart-new">🗺 New Voyage</button>
    </div>
  </section>`;
}

// --------------------------------------------------------------- overlays
export function overlayHtml(run, ui) {
  if (!ui.overlay) return '';
  if (ui.overlay === 'help') {
    return `<div class="overlay" data-action="close-overlay"><div class="overlay-box help-box">
      <h2>How to sail</h2>
      <ul>
        <li>🗺 <b>Map:</b> click a glowing harbour to sail there. Reach floor 15 and kill the Last Lighthouse.</li>
        <li>🌊 <b>Tide</b> is energy: 3 per turn. Cards cost Tide (top-left orb).</li>
        <li>⚔ <b>Intents:</b> the badge above each enemy is exactly what it will do next. Block the big ones, kill the small ones first.</li>
        <li>⛨ <b>Block</b> absorbs damage and fades each turn. <b>Vulnerable</b> = +50% damage taken. <b>Weak</b> = −25% damage dealt. <b>Brine</b> ticks down HP each turn.</li>
        <li>🃏 After each battle, <b>draft 1 of 3 cards</b>. A lean deck beats a fat one — burn weak cards at merchants.</li>
        <li>☠ <b>Elites</b> drop relics. ⛺ Rest coves heal 30% or upgrade a card. 🧪 Potions are clicked in battle.</li>
        <li>Keys: <b>1–9</b> play card · <b>E/Space</b> end turn · <b>D</b> deck · <b>H</b> help · <b>M</b> mute · <b>Esc</b> close.</li>
      </ul>
      <button type="button" class="big-btn" data-action="close-overlay">Back to the sea</button>
    </div></div>`;
  }
  if (ui.overlay === 'deck' || ui.overlay === 'picker') {
    const picker = ui.overlay === 'picker';
    const cards = run.deck.slice()
      .sort((a, b) => CARD_BY_ID[a.id].cost - CARD_BY_ID[b.id].cost || a.id.localeCompare(b.id))
      .map((inst) => cardHtml(inst, {
        size: 'mini',
        action: picker ? 'pick-card' : null,
        dim: picker && ui.pickerMode === 'upgrade' && inst.up,
      })).join('');
    return `<div class="overlay"><div class="overlay-box deck-box">
      <h2>${picker ? esc(ui.pickerTitle) : `🂠 Your Deck — ${run.deck.length} cards`}</h2>
      <div class="deck-grid">${cards}</div>
      <button type="button" class="ghost-btn" data-action="close-overlay">${picker ? 'Cancel' : 'Close (Esc)'}</button>
    </div></div>`;
  }
  return '';
}

export function bannerHtml(ui) {
  return ui.banner ? `<div class="turn-banner">${esc(ui.banner)}</div>` : '';
}
