// What the survivor builds: fires that hold the dark back, and palisades that hold the wolves back.

import { FIRE, PLAYER, RECIPES } from './config.js';
import { clamp } from './rng.js';

export class Camp {
  constructor() {
    this.fires = [];
    this.walls = [];
    this.prompt = '';
    this.flash = 0;
  }

  get fireCount() {
    return this.fires.length;
  }

  placeFire(x, y) {
    if (this.fires.length >= 2) return false;
    this.fires.push({ x, y, fuel: FIRE.fuelMax * 0.8, flicker: Math.random() * 6.28, embers: [] });
    return true;
  }

  placeWall(x, y, angle) {
    if (this.walls.length >= 8) return false;
    this.walls.push({ x, y, angle, hp: 46, maxHp: 46, shake: 0 });
    return true;
  }

  nearestFire(x, y) {
    let best = null;
    let bestDist = Infinity;
    for (const fire of this.fires) {
      if (fire.fuel <= 0) continue;
      const d = Math.hypot(fire.x - x, fire.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = fire;
      }
    }
    return best ? { fire: best, distance: bestDist, radius: this.radiusOf(best) } : null;
  }

  radiusOf(fire) {
    return FIRE.radius * (0.5 + 0.5 * Math.sqrt(clamp(fire.fuel / FIRE.fuelMax, 0, 1)));
  }

  lightAt(x, y) {
    let best = 0;
    for (const fire of this.fires) {
      if (fire.fuel <= 0) continue;
      const r = this.radiusOf(fire);
      const d = Math.hypot(fire.x - x, fire.y - y);
      if (d < r) best = Math.max(best, 1 - (d / r) * 0.55);
    }
    return best;
  }

  inLight(x, y) {
    return this.lightAt(x, y) > 0.22;
  }

  refuelNearest(x, y, reach) {
    const near = this.nearestFire(x, y);
    if (!near || near.distance > reach + 30) return null;
    if (near.fire.fuel >= FIRE.fuelMax - 1) return null;
    near.fire.fuel = clamp(near.fire.fuel + FIRE.refuel, 0, FIRE.fuelMax);
    return near.fire;
  }

  // A wall takes the bite meant for the survivor.
  wallBetween(fromX, fromY, toX, toY) {
    for (const wall of this.walls) {
      if (wall.hp <= 0) continue;
      const dx = toX - fromX;
      const dy = toY - fromY;
      const len = Math.hypot(dx, dy) || 1;
      const px = wall.x - fromX;
      const py = wall.y - fromY;
      const proj = (px * dx + py * dy) / len;
      if (proj < 0 || proj > len) continue;
      const perp = Math.abs(px * dy - py * dx) / len;
      if (perp < 34) return wall;
    }
    return null;
  }

  update(dt) {
    this.flash = Math.max(0, this.flash - dt * 2);
    for (const fire of this.fires) {
      fire.fuel = clamp(fire.fuel - FIRE.burnPerSecond * dt, 0, FIRE.fuelMax);
      fire.flicker += dt * 7.4;
      if (fire.fuel > 6 && Math.random() < dt * 22) {
        fire.embers.push({ x: (Math.random() - 0.5) * 26, y: 0, vy: -26 - Math.random() * 44, life: 1.1, size: 1.4 + Math.random() * 2 });
      }
      for (const ember of fire.embers) {
        ember.y += ember.vy * dt;
        ember.x += Math.sin(ember.y * 0.08) * 12 * dt;
        ember.life -= dt * 0.85;
      }
      fire.embers = fire.embers.filter((e) => e.life > 0);
    }
    for (const wall of this.walls) wall.shake = Math.max(0, wall.shake - dt * 3);
  }

  // The build slots the HUD shows, priced and enabled against what the survivor carries.
  recipesFor(player) {
    return RECIPES.map((recipe) => {
      const affordable = player.has(recipe.cost);
      let reason = '';
      if (recipe.id === 'campfire' && this.fires.length >= 2) reason = 'two fires is all the wood you have';
      else if (recipe.id === 'wall' && this.walls.length >= 8) reason = 'the ring is closed';
      else if (recipe.id === 'spear' && player.spear) reason = 'already carrying one';
      else if (!affordable) reason = 'not enough';
      return { ...recipe, affordable: affordable && !reason, reason };
    });
  }

  // Returns the item cost actually spent, or null.
  craft(recipe, player, x, y) {
    if (!recipe.affordable) return null;
    if (recipe.id === 'meal') {
      return player.eat() ? { spent: recipe.cost } : null;
    }
    player.spend(recipe.cost);
    if (recipe.id === 'campfire') this.placeFire(x, y);
    else if (recipe.id === 'wall') this.placeWall(x, y, Math.atan2(y - player.y, x - player.x) + Math.PI / 2);
    else if (recipe.id === 'spear') player.add('spear', 1);
    this.flash = 1;
    return { spent: recipe.cost };
  }
}

export function buildPoint(player) {
  return {
    x: player.x + Math.cos(player.facing) * PLAYER.reach,
    y: player.y + Math.sin(player.facing) * PLAYER.reach,
  };
}
