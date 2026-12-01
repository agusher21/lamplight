// The survivor: what they carry, what they feel, and how they answer a wolf.

import { CLOCK, PLAYER, STATS } from './config.js';
import { clamp } from './rng.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.facing = 0;          // radians, where the body last aimed
    this.walkPhase = 0;
    this.moving = false;
    this.health = STATS.healthMax;
    this.hunger = 68;
    this.warmth = 92;
    this.inventory = { wood: 0, stone: 0, berry: 0 };
    this.spear = 0;           // 0 or 1
    this.action = '';         // 'chop' | 'build' | ''
    this.actionTimer = 0;
    this.strikeTimer = 0;
    this.strikeFlash = 0;
    this.hurtFlash = 0;
    this.gatherPulse = 0;
    this.breath = 0;
    this.alive = true;
    this.deathCause = '';
  }

  aim(dx, dy) {
    if (dx === 0 && dy === 0) return;
    this.facing = Math.atan2(dy, dx);
  }

  move(dx, dy, dt) {
    const len = Math.hypot(dx, dy);
    if (len === 0) {
      this.moving = false;
      return;
    }
    const speed = PLAYER.speed * (this.warmth < 25 ? 0.72 : 1) * (this.hunger < 15 ? 0.8 : 1);
    this.x = clamp(this.x + (dx / len) * speed * dt, 40, 1240);
    this.y = clamp(this.y + (dy / len) * speed * dt, 232, 700);
    this.moving = true;
    this.walkPhase += dt * 9.5;
  }

  add(item, amount) {
    if (item === 'spear') {
      this.spear = 1;
      return;
    }
    this.inventory[item] = (this.inventory[item] || 0) + amount;
  }

  has(cost) {
    return Object.entries(cost).every(([item, n]) => (this.inventory[item] || 0) >= n);
  }

  spend(cost) {
    for (const [item, n] of Object.entries(cost)) this.inventory[item] -= n;
  }

  eat() {
    if ((this.inventory.berry || 0) < 1) return false;
    this.inventory.berry -= 1;
    this.hunger = clamp(this.hunger + 22, 0, STATS.hungerMax);
    return true;
  }

  strike() {
    if (!this.spear || this.strikeTimer > 0) return false;
    this.strikeTimer = PLAYER.strikeCooldown;
    this.strikeFlash = 0.22;
    return true;
  }

  hurt(amount, cause) {
    this.health = clamp(this.health - amount, 0, STATS.healthMax);
    this.hurtFlash = 0.45;
    if (this.health <= 0 && this.alive) {
      this.alive = false;
      this.deathCause = cause;
    }
  }

  // Hunger, warmth and the two ways the cold kills.
  update(dt, { clock, nearFire, blizzard }) {
    if (!this.alive) return;
    this.strikeTimer = Math.max(0, this.strikeTimer - dt);
    this.actionTimer = Math.max(0, this.actionTimer - dt);
    this.strikeFlash = Math.max(0, this.strikeFlash - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    this.gatherPulse = Math.max(0, this.gatherPulse - dt * 2.2);
    this.breath = (this.breath + dt) % 3.4;

    const draining = clock.isNight ? STATS.hungerDrainNight : STATS.hungerDrainDay;
    this.hunger = clamp(this.hunger - draining * dt, 0, STATS.hungerMax);

    if (nearFire) {
      this.warmth = clamp(this.warmth + STATS.warmthRefill * dt, 0, STATS.warmthMax);
    } else if (clock.isNight) {
      const wind = blizzard > 0.5 ? STATS.warmthDrainWind : STATS.warmthDrainNight;
      this.warmth = clamp(this.warmth - wind * dt, 0, STATS.warmthMax);
    } else {
      this.warmth = clamp(this.warmth + STATS.warmthRefillDay * dt, 0, STATS.warmthMax);
    }

    if (this.warmth <= 0) this.hurt(STATS.freezeDamage * dt, 'froze');
    if (this.hunger <= 0) this.hurt(STATS.starveDamage * dt, 'starved');
    // the fire mends what the night takes, but only if there is something left to burn
    if (nearFire && this.hunger > 32 && this.warmth > 55 && this.health < STATS.healthMax) {
      this.health = clamp(this.health + STATS.healByFire * dt, 0, STATS.healthMax);
    }
    if (clock.phase === 'won') this.alive = true;
  }

  get starving() {
    return this.hunger < 12;
  }

  get freezing() {
    return this.warmth < 22;
  }
}
