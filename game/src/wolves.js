// The wolves. They keep to the dark, chew through palisades, and break when a spear finds them.

import { PALETTE, PLAYER, VIEW, WOLF } from './config.js';
import { clamp, makeRandom } from './rng.js';

export class Wolves {
  constructor(seed) {
    this.rng = makeRandom(seed ^ 0x9e37);
    this.list = [];
    this.night = 0;
    this.hunt = 0;          // 0..1 how hard the pack is pressing
  }

  spawnNight(night) {
    this.night = night;
    this.list = [];
    const count = Math.min(5, 1 + Math.floor(night * 0.8));
    for (let i = 0; i < count; i += 1) {
      const edge = i % 2 === 0 ? -40 : VIEW.width + 40;
      this.list.push(this.makeWolf(edge, 300 + this.rng() * 380, (this.rng() - 0.5) * 0.4));
    }
  }

  makeWolf(x, y, angle) {
    return {
      x, y, angle,
      speed: WOLF.speed * (0.85 + this.rng() * 0.3),
      state: 'stalk',
      bite: 0,
      hp: WOLF.health,
      ring: 170 + this.rng() * 90,
      anim: this.rng() * 6.28,
      fade: 1,
      dead: 0,
    };
  }

  alive() {
    return this.list.filter((w) => !w.dead);
  }

  addPack(n) {
    for (let i = 0; i < n; i += 1) {
      const edge = this.rng() < 0.5 ? -40 : VIEW.width + 40;
      this.list.push(this.makeWolf(edge, 300 + this.rng() * 380, 0));
    }
  }

  update(dt, { player, camp, clock, onBite }) {
    for (const wolf of this.list) {
      if (wolf.dead) {
        wolf.dead -= dt;
        continue;
      }
      wolf.anim += dt * 8;
      wolf.bite = Math.max(0, wolf.bite - dt);

      if (clock.phase === 'dawn' || clock.phase === 'won' || clock.phase === 'day') {
        // the pack melts back into the trees
        wolf.fade -= dt * 1.6;
        wolf.x += Math.cos(wolf.angle + Math.PI) * 40 * dt;
        continue;
      }

      const lit = camp.lightAt(wolf.x, wolf.y);
      const playerLit = camp.inLight(player.x, player.y);
      const dx = player.x - wolf.x;
      const dy = player.y - wolf.y;
      const dist = Math.hypot(dx, dy) || 1;

      // fire is the one thing they will not cross
      if (lit > 0.35) {
        wolf.state = 'recoil';
        const away = Math.atan2(wolf.y - player.y, wolf.x - player.x);
        wolf.x += Math.cos(away) * wolf.speed * 1.25 * dt;
        wolf.y += Math.sin(away) * wolf.speed * 1.25 * dt;
        wolf.angle = away;
        continue;
      }

      if (playerLit || wolf.state === 'stalk') {
        // circle at a distance, waiting for the survivor to step out of the light
        const targetAngle = Math.atan2(dy, dx) + (wolf.ring > 200 ? 0.5 : -0.5);
        const tx = player.x - Math.cos(targetAngle) * wolf.ring;
        const ty = player.y - Math.sin(targetAngle) * wolf.ring;
        const a = Math.atan2(ty - wolf.y, tx - wolf.x);
        wolf.x += Math.cos(a) * wolf.speed * dt;
        wolf.y += Math.sin(a) * wolf.speed * dt;
        wolf.angle = a;
        if (!playerLit) wolf.state = 'charge';
        continue;
      }

      const wall = camp.wallBetween(wolf.x, wolf.y, player.x, player.y);
      if (wall && dist < 150) {
        // gnaw the palisade down instead of walking through it
        wall.hp -= 9 * dt;
        wall.shake = 1;
        wolf.angle = Math.atan2(wall.y - wolf.y, wall.x - wolf.x);
        wolf.x += Math.cos(wolf.angle) * wolf.speed * 0.5 * dt;
        wolf.y += Math.sin(wolf.angle) * wolf.speed * 0.5 * dt;
        continue;
      }

      wolf.state = 'charge';
      const a = Math.atan2(dy, dx);
      wolf.angle = a;
      const speed = WOLF.chargeSpeed * (dist < 60 ? 1.1 : 1);
      wolf.x += Math.cos(a) * speed * dt;
      wolf.y += Math.sin(a) * speed * dt;

      if (dist < 26 + PLAYER.radius && wolf.bite <= 0) {
        wolf.bite = WOLF.biteCooldown;
        onBite(WOLF.biteDamage);
        wolf.state = 'bite';
      }
    }
    this.list = this.list.filter((w) => !(w.dead <= 0 && w.dead !== 0) && w.fade > -0.2);
    this.hunt = clamp(this.alive().length / 4, 0, 1);
  }

  // The spear's arc: the nearest wolf in front takes it.
  strike(player) {
    let best = null;
    let bestDist = PLAYER.strikeRange;
    for (const wolf of this.alive()) {
      const d = Math.hypot(wolf.x - player.x, wolf.y - player.y);
      const towards = Math.atan2(wolf.y - player.y, wolf.x - player.x);
      const delta = Math.abs(((towards - player.facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (d < bestDist && delta < PLAYER.strikeArc) {
        best = wolf;
        bestDist = d;
      }
    }
    if (!best) return null;
    best.hp -= 1;
    if (best.hp <= 0) {
      best.dead = 0.001;
      return best;
    }
    return null;
  }
}
