// The shore: its nodes to gather from, its scattered detail, and the ground queries the rest asks for.

import { SPAWN, VIEW, WORLD } from './config.js';
import { makeRandom, rand } from './rng.js';

const YIELD = {
  tree: { item: 'wood', amount: 2, uses: 3, respawn: 3 },
  rock: { item: 'stone', amount: 1, uses: 2, respawn: 2 },
  bush: { item: 'berry', amount: 2, uses: 2, respawn: 2 },
};

export class World {
  constructor(seed) {
    this.seed = seed;
    this.rng = makeRandom(seed);
    this.nodes = [];
    this.tufts = [];
    this.floes = [];
    this.footprints = [];
    this.buildNodeList();
    this.scatterDetail();
  }

  buildNodeList() {
    const add = (type, list) => {
      for (const [x, y, scale] of list) {
        this.nodes.push({
          type, x, y, scale,
          uses: YIELD[type].uses,
          maxUses: YIELD[type].uses,
          sway: this.rng() * Math.PI * 2,
        });
      }
    };
    add('tree', SPAWN.trees);
    add('rock', SPAWN.rocks);
    add('bush', SPAWN.bushes);
  }

  scatterDetail() {
    const rng = this.rng;
    for (let i = 0; i < 190; i += 1) {
      const y = rand.range(rng, WORLD.shoreLine + 6, VIEW.height - 8);
      this.tufts.push({ x: rand.range(rng, 8, VIEW.width - 8), y, r: rand.range(rng, 1.2, 3.4), a: rand.range(rng, 0.1, 0.4) });
    }
    for (let i = 0; i < 9; i += 1) {
      this.floes.push({
        x: rand.range(rng, 40, VIEW.width - 40),
        y: rand.range(rng, 44, WORLD.seaLine - 26),
        w: rand.range(rng, 34, 120),
        h: rand.range(rng, 8, 20),
        drift: rand.range(rng, -6, 6),
      });
    }
  }

  // What the player is standing next to, if anything.
  nearestNode(x, y, reach) {
    let best = null;
    let bestDist = reach * reach;
    for (const node of this.nodes) {
      if (node.uses <= 0) continue;
      const dx = node.x - x;
      const dy = node.y - y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  }

  gather(node) {
    if (!node || node.uses <= 0) return null;
    node.uses -= 1;
    const spec = YIELD[node.type];
    return { item: spec.item, amount: spec.amount };
  }

  dawn() {
    for (const node of this.nodes) node.uses = node.maxUses;
  }

  addFootprint(x, y, angle) {
    this.footprints.push({ x, y, angle, life: 9 });
    if (this.footprints.length > 90) this.footprints.shift();
  }

  update(dt) {
    for (const print of this.footprints) print.life -= dt;
    this.footprints = this.footprints.filter((p) => p.life > 0);
    for (const floe of this.floes) {
      floe.x += floe.drift * dt * 0.35;
      if (floe.x < -140) floe.x = VIEW.width + 120;
      if (floe.x > VIEW.width + 140) floe.x = -120;
    }
  }
}
