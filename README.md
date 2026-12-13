# ⚓ Saltcinder Atlas

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Kauliah/best-roguelike-deckbuilder-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Kauliah/best-roguelike-deckbuilder-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder in the browser. You are the tide-cartographer,
sailing a drowned archipelago that redraws itself every voyage. Your deck is a
hand of charts — harpoons, lanterns, squalls and anchors. Read each sea-beast's
intent, spend your Tide wisely, draft a leaner deck, gather relics, and reach
the Last Lighthouse on floor 15.

## How to play

1. **Pick a sea** — Calm (78 HP), Storm (72 HP, the intended voyage) or
   Maelstrom (66 HP) — and a seed. The default seed is today's date, so the
   daily chart is the same for everyone; `?seed=anything` deep-links a voyage.
2. **Sail the sea-chart.** A branching map of 15 floors: battles ⚔, elites ☠,
   mysteries ?, rest coves ⛺, merchants 🪙, treasure 💎, and the boss 🗼.
   You can only sail to harbours linked from where you stand, so every fork
   is a real choice — detour for a relic, or run for a rest cove?
3. **Fight with intent.** You get **3 Tide** (energy) and 5 cards per turn.
   The badge above each enemy is exactly what it will do next — ⚔ attack for
   that much, ⛨ block, ▲ buff, ☠ hex. Block the big hits, kill the small
   beasts first, and watch the "incoming ⚔" total on the End Turn button.
4. **Build the deck.** After each battle, draft 1 of 3 cards (or skip for
   gold). Merchants sell cards, relics and potions — and will burn a card
   you hate. Rest coves heal 30% or upgrade a card. Elites and treasure
   drop **relics**: passive treasures that bend the rules.
5. **Win or drown.** Kill the Last Lighthouse for victory; hit 0 HP and the
   chart folds you away. Either way you get a score and a run summary.

Keywords: **Block** absorbs damage and fades each turn · **Vulnerable** takes
50% more attack damage · **Weak** deals 25% less · **Brine** ticks HP down
each turn · **Strength/Dexterity** raise attack/Block numbers · **Barnacles**
hurt attackers back · **Exhaust** removes a card for the battle · **Retain**
keeps it in hand.

## Controls

- **Mouse / touch:** click a card to play it; single-target cards then ask
  you to click an enemy. Click potions in battle to quaff them.
- **Keys:** `1`–`9` play a card · `E` / `Space` end turn · `D` deck viewer ·
  `H` help · `M` mute · `Esc` close / cancel targeting.

## What's inside

- **48 cards** (44 draftable): attacks, skills and powers across common /
  uncommon / rare, every one upgradeable, with combos like Brine + Undertow,
  Vulnerable + multi-hit, and powers that tick every dawn.
- **18 enemies**: 14 sea beasts and drowned keepers, 3 elites, and the boss —
  each with its own intent pattern that scales with depth.
- **15 relics** and **6 potions**, **6 mystery events**, merchants, rest
  coves, treasure, seeded maps, three difficulties, synthesized sound
  (WebAudio, no audio files), and all art drawn in code as inline SVG.
- No dependencies, no network, no build step — plain ES modules.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
node serve.ts --port 8791
```

Or open `game/index.html` through any static file server.

Screenshot scenes (staged through the game's own state):
`?shot=cover`, `?shot=map`, `?shot=draft`, `?shot=boss`, each with
`&seed=saltcinder-7`.

## Source layout

| File | Job |
| --- | --- |
| `game/src/rng.js` | Seeded RNG + daily seed |
| `game/src/cards.js` | The 48-card pool, keywords, draft rarities |
| `game/src/enemies.js` | Enemy catalogue, encounters, intent badges |
| `game/src/relics.js` | Relics and potions |
| `game/src/mapgen.js` | Branching 15-floor sea-chart generation |
| `game/src/combat.js` | DOM-free turn engine (headlessly testable) |
| `game/src/run.js` | Run state, rewards, shop, events, score |
| `game/src/render.js` | All screens as HTML + inline SVG art |
| `game/src/audio.js` | WebAudio synth SFX and ambient sea-hum |
| `game/src/shots.js` | Staged screenshot scenes |
| `game/src/main.js` | Boot, input, event-to-theatre wiring |
| `game/src/style.css` | The look: big, legible, brass and deep sea |
