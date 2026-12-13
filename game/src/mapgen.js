// mapgen.js — the sea-chart: a branching lattice of harbours, coves and
// horrors that redraws itself from the run seed. 15 floors deep; the last
// floor is always the lighthouse. You may only sail to a node linked from
// where you stand, so every fork is a real choice.

export const NODE_TYPES = {
  battle: { icon: '⚔', label: 'Battle', color: '#e5484d' },
  elite: { icon: '☠', label: 'Elite', color: '#f76b15' },
  event: { icon: '?', label: 'Mystery', color: '#8e4ec6' },
  rest: { icon: '⛺', label: 'Rest Cove', color: '#46a758' },
  shop: { icon: '🪙', label: 'Merchant', color: '#ffb224' },
  treasure: { icon: '💎', label: 'Treasure', color: '#12a594' },
  boss: { icon: '🗼', label: 'THE LIGHTHOUSE', color: '#ffd60a' },
};

export const FLOORS = 15;

function nodeTypeFor(rng, floor) {
  if (floor === 0) return 'battle';
  if (floor === FLOORS - 1) return 'boss';
  if (floor === FLOORS - 2) return 'rest'; // one last cove before the light
  if (floor === 7) return rng.chance(0.6) ? 'treasure' : 'event';
  const pairs = [
    ['battle', 46],
    ['event', 18],
    ['rest', 12],
    ['shop', 10],
    ['treasure', 5],
  ];
  if (floor >= 3) pairs.push(['elite', 13]);
  return rng.weighted(pairs);
}

// Build the chart. Nodes carry layout coordinates (x 0..1 across, floor up)
// so render.js can draw paths without knowing the generation rules.
export function generateMap(rng) {
  const floors = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const count = floor === FLOORS - 1 ? 1 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `${floor}-${i}`,
        floor,
        slot: i,
        type: nodeTypeFor(rng, floor),
        // Spread by slot fraction so 2-node floors sit mid-chart (1/3, 2/3)
        // instead of hugging the edges, and paths braid across the middle.
        x: count === 1 ? 0.5 : 0.06 + 0.88 * ((i + 1) / (count + 1)) + rng.next() * 0.04 - 0.02,
        next: [],
        visited: false,
      });
    }
    floors.push(row);
  }

  // Link each node to 1–2 nodes on the floor above, preferring nearby slots
  // so paths braid instead of crossing the whole chart.
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const here = floors[floor];
    const above = floors[floor + 1];
    for (const node of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // Guarantee every node above is reachable from somewhere below.
    for (const target of above) {
      const linked = here.some((n) => n.next.includes(target.id));
      if (!linked) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }

  const byId = {};
  for (const row of floors) for (const node of row) byId[node.id] = node;
  return { floors, byId };
}

// Nodes the player may sail to next, given where they stand (null = start).
export function reachableNodes(map, currentId) {
  if (!currentId) return map.floors[0].slice();
  const current = map.byId[currentId];
  return current.next.map((id) => map.byId[id]);
}
