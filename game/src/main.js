// LAMPLIGHT: boot the shore, run the clock, and let the survivor answer the dark.

import { CLOCK, PLAYER, VIEW, WORLD } from './config.js';
import { DayNight } from './daynight.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Camp } from './build.js';
import { Wolves } from './wolves.js';
import { Renderer } from './render.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { gatherNearby, refuelNearby, buildSlot, useSpear } from './interact.js';
import { applyScene } from './shot.js';

class Game {
  constructor(canvas, seed) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.seed = seed;
    this.time = 0;
    this.footTimer = 0;
    this.renderer = new Renderer(this.ctx, seed);
    this.hud = new Hud();
    this.input = new Input(canvas);
    this.reset();
  }

  reset() {
    this.clock = new DayNight(0);
    this.world = new World(this.seed);
    this.player = new Player(WORLD.campX, WORLD.campY + 40);
    this.camp = new Camp();
    this.wolves = new Wolves(this.seed);
    this.player.health = 100;
    this.player.hunger = 68;
    this.player.warmth = 92;
    this.clock.phase = 'day';
    this.hud.say('gather wood and stone before dusk');
  }

  get nearFire() {
    const near = this.camp.nearestFire(this.player.x, this.player.y);
    return Boolean(near && near.distance < near.radius);
  }

  step(dt) {
    const clock = this.clock;
    const wasNight = clock.isNight;
    clock.update(dt);
    this.time += dt;

    if (clock.isNight && !wasNight && clock.phase === 'night') {
      this.wolves.spawnNight(clock.night);
      this.hud.say('night falls — get inside the firelight');
    }
    if (clock.phase === 'day' && !wasNight && this.wolves.list.length) {
      this.wolves.list = [];
      this.world.dawn();
      this.hud.say('dawn — the shore is yours to strip again');
    }

    const axis = this.input.axis();
    if (axis.x || axis.y) {
      this.player.aim(axis.x, axis.y);
      this.player.move(axis.x, axis.y, dt);
      this.footTimer += dt;
      if (this.footTimer > 0.16) {
        this.footTimer = 0;
        this.world.addFootprint(this.player.x, this.player.y + 2, this.player.walking || 0);
      }
    } else {
      this.player.move(0, 0, dt);
    }

    this.camp.update(dt);
    this.player.update(dt, { clock, nearFire: this.nearFire, blizzard: clock.blizzard });
    this.wolves.update(dt, {
      player: this.player,
      camp: this.camp,
      clock,
      onBite: (damage) => {
        this.player.hurt(damage, 'were taken by the pack');
        this.hud.say('a wolf drew blood');
      },
    });
    this.world.update(dt);
    this.hud.update(dt);
    this.handleKeys();
    if (!this.player.alive) clock.phase = 'lost';
  }

  handleKeys() {
    const input = this.input;
    if (input.consume('KeyE')) {
      const got = gatherNearby(this);
      if (got) {
        this.hud.say(`+${got.amount} ${got.item}`);
        this.hud.float(`+${got.amount} ${got.item}`, this.player.x, this.player.y - 46);
      } else {
        this.hud.say('nothing within reach');
      }
    }
    if (input.consume('KeyF')) {
      const fire = refuelNearby(this);
      this.hud.say(fire ? 'the fire takes the wood' : 'step closer to a fire with wood');
    }
    if (input.consume('Space')) {
      const swing = useSpear(this);
      if (!swing.swung) this.hud.say('you need a spear');
      else if (swing.killed) this.hud.say('the wolf goes down');
    }
    for (const [code, id] of [['Digit1', 'campfire'], ['Digit2', 'wall'], ['Digit3', 'spear'], ['Digit4', 'meal']]) {
      if (input.consume(code)) {
        const built = buildSlot(this, id);
        this.hud.say(built ? 'made it' : 'not enough to make that');
      }
    }
    if (input.consume('KeyR') && (!this.player.alive || this.clock.phase === 'won')) this.reset();
    input.endFrame();
  }

  render() {
    this.renderer.draw(this, this.time);
    const node = this.world.nearestNode(this.player.x, this.player.y, PLAYER.reach);
    const near = this.camp.nearestFire(this.player.x, this.player.y);
    this.hud.draw(this.ctx, this, {
      node,
      fire: near && near.distance < PLAYER.reach + 30 ? near.fire : null,
    });
  }
}

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');
const game = new Game(canvas, seed);

if (shot) {
  applyScene(game, shot);
  game.render();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= 1 / 60) {
      game.step(1 / 60);
      acc -= 1 / 60;
    }
    game.render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

window.__lamplight = {
  game,
  step: (seconds, dt = 1 / 60) => {
    const n = Math.round(seconds / dt);
    for (let i = 0; i < n; i += 1) game.step(dt);
    return { night: game.clock.night, phase: game.clock.phase };
  },
  render: () => game.render(),
  state: () => ({
    phase: game.clock.phase,
    night: game.clock.night,
    health: game.player.health,
    hunger: game.player.hunger,
    warmth: game.player.warmth,
    inventory: { ...game.player.inventory },
    spear: game.player.spear,
    fires: game.camp.fires.length,
    walls: game.camp.walls.length,
    wolves: game.wolves.alive().length,
    alive: game.player.alive,
  }),
};
