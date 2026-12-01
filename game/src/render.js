// Painting the shore: sky, sea, snow, pines, firelight, wolves and the survivor. No library, one canvas.

import { FIRE, PALETTE, VIEW, WORLD } from './config.js';
import { clamp, makeRandom, mixHex, rand, rgba, smoothstep } from './rng.js';

export class Renderer {
  constructor(ctx, seed) {
    this.ctx = ctx;
    this.seed = seed;
    this.rng = makeRandom(seed ^ 0x51ed);
    this.dark = document.createElement('canvas');
    this.dark.width = VIEW.width;
    this.dark.height = VIEW.height;
    this.darkCtx = this.dark.getContext('2d');
    this.stars = [];
    for (let i = 0; i < 150; i += 1) {
      this.stars.push({
        x: rand.range(this.rng, 0, VIEW.width),
        y: rand.range(this.rng, 8, WORLD.seaLine - 30),
        r: rand.range(this.rng, 0.6, 1.9),
        tw: rand.range(this.rng, 0, 6.28),
      });
    }
    this.snow = [];
    for (let i = 0; i < 240; i += 1) {
      this.snow.push({
        x: rand.range(this.rng, 0, VIEW.width),
        y: rand.range(this.rng, 0, VIEW.height),
        r: rand.range(this.rng, 0.8, 2.6),
        vy: rand.range(this.rng, 18, 52),
        vx: rand.range(this.rng, -16, 16),
        a: rand.range(this.rng, 0.35, 0.9),
      });
    }
  }

  draw(state, time) {
    const ctx = this.ctx;
    const { clock, world, camp, player, wolves } = state;
    const sky = clock.skyColours();
    this.drawSky(ctx, sky, clock, time);
    this.drawAurora(ctx, clock, time);
    this.drawSea(ctx, clock, world, time);
    this.drawIceCracks(ctx, clock, time);
    this.drawGround(ctx, clock, world, time);
    this.drawTufts(ctx, world, clock);
    this.drawFootprints(ctx, world);
    this.drawWreck(ctx, clock, time);

    const behind = [];
    for (const node of world.nodes) behind.push({ y: node.y, kind: 'node', node });
    for (const wall of camp.walls) behind.push({ y: wall.y, kind: 'wall', wall });
    for (const fire of camp.fires) behind.push({ y: fire.y, kind: 'fire', fire });
    behind.sort((a, b) => a.y - b.y);

    for (const item of behind) {
      if (item.kind === 'node') this.drawNode(ctx, item.node, clock, time);
      else if (item.kind === 'wall') this.drawWall(ctx, item.wall, clock);
      else this.drawFire(ctx, item.fire, clock, time);
    }

    this.drawLighting(ctx, state, time);
    this.drawWeather(ctx, clock, time);
    this.drawVignette(ctx, clock);

    // the survivor and the pack are drawn over the night, so they always read
    const actors = [];
    for (const wolf of wolves.list) if (!wolf.dead) actors.push({ y: wolf.y, kind: 'wolf', wolf });
    actors.push({ y: player.y, kind: 'player' });
    actors.sort((a, b) => a.y - b.y);
    for (const item of actors) {
      if (item.kind === 'wolf') this.drawWolf(ctx, item.wolf, clock, time);
      else this.drawPlayer(ctx, player, clock, time);
    }
    this.drawForeground(ctx, clock, time);
    this.drawSparkle(ctx, clock, time);
  }

  // The ribs of a boat that did not make it ashore, half-buried where the shingle meets the snow.
  drawWreck(ctx, clock, time) {
    const bx = 706;
    const by = 288;
    const wood = mixHex('#4b3a2c', '#1b2733', clock.dark * 0.85);
    const rib = mixHex('#6b543d', '#243342', clock.dark * 0.85);
    const snow = mixHex('#e6eff7', '#3b5a74', clock.dark * 0.85);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-0.1);
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.moveTo(-58, 0);
    ctx.quadraticCurveTo(-30, -26, 30, -22);
    ctx.quadraticCurveTo(62, -18, 74, 6);
    ctx.quadraticCurveTo(20, 16, -58, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rib;
    ctx.lineWidth = 4;
    for (let i = -3; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 16, 2);
      ctx.quadraticCurveTo(i * 16 + 4, -18, i * 16 + 10, -22);
      ctx.stroke();
    }
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.ellipse(-4, -20, 46, 7, -0.1, 0, 6.283);
    ctx.fill();
    // a broken mast leaning out of the hull
    ctx.strokeStyle = wood;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(14, -18);
    ctx.lineTo(36, -66);
    ctx.stroke();
    ctx.fillStyle = snow;
    ctx.beginPath();
    ctx.ellipse(36, -66, 7, 3, -0.5, 0, 6.283);
    ctx.fill();
    ctx.restore();
  }

  // Fractures in the ice sheet, fixed by the seed so the sea reads as frozen, not as water.
  drawIceCracks(ctx, clock, time) {
    const rng = makeRandom(this.seed ^ 0x2b1f);
    ctx.strokeStyle = rgba('#dff1ff', 0.16 + 0.1 * (1 - clock.dark));
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 11; i += 1) {
      let x = rand.range(rng, 0, VIEW.width);
      let y = rand.range(rng, WORLD.seaLine - 96, WORLD.seaLine - 12);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s += 1) {
        x += rand.range(rng, -46, 60);
        y += rand.range(rng, -9, 9);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // A bough hanging into the top of the frame: the depth cue that says the shore is bigger than the shot.
  drawForeground(ctx, clock, time) {
    const dark = mixHex('#12252b', '#060e14', clock.dark * 0.6);
    const sway = Math.sin(time * 0.5) * 3;
    ctx.save();
    ctx.translate(-10, -18);
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(150, 26 + sway, 268, 96 + sway);
    ctx.quadraticCurveTo(150, 62 + sway, 0, 52);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8;
      const px = 30 + t * 220;
      const py = 18 + t * 74 + sway;
      const len = 34 - t * 12;
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 6, py + len);
      ctx.lineTo(px - 5, py + len * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + len * 0.8, py + len * 0.5);
      ctx.lineTo(px + 2, py + 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Snow catching the light: small, sparse, never busy.
  drawSparkle(ctx, clock, time) {
    const rng = makeRandom(this.seed ^ 0x77c1);
    ctx.fillStyle = rgba('#ffffff', 0.5 + 0.2 * (1 - clock.dark));
    for (let i = 0; i < 46; i += 1) {
      const x = rand.range(rng, 0, VIEW.width);
      const y = rand.range(rng, WORLD.shoreLine, VIEW.height - 40);
      const tw = 0.5 + 0.5 * Math.sin(time * 2.2 + i);
      if (tw < 0.45) continue;
      ctx.globalAlpha = (tw - 0.45) * 0.9;
      ctx.fillRect(x, y, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  }

  drawSky(ctx, sky, clock, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD.seaLine + 40);
    grad.addColorStop(0, sky[0]);
    grad.addColorStop(0.62, sky[1]);
    grad.addColorStop(1, sky[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, WORLD.seaLine + 40);

    // the sun by day, the moon by night, both riding the same arc
    const p = clock.progress;
    if (clock.phase === 'day' || clock.phase === 'dusk') {
      const sunX = 220 + p * 840;
      const sunY = 150 - Math.sin(p * Math.PI) * 84;
      const glow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 190);
      glow.addColorStop(0, rgba(PALETTE.sun, 0.9));
      glow.addColorStop(0.25, rgba(PALETTE.sun, 0.28));
      glow.addColorStop(1, rgba(PALETTE.sun, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
      ctx.fillStyle = PALETTE.sun;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 26, 0, 6.283);
      ctx.fill();
    }

    if (clock.starAlpha > 0.02) {
      for (const star of this.stars) {
        const a = clock.starAlpha * (0.45 + 0.55 * Math.abs(Math.sin(star.tw + time * 1.4)));
        ctx.fillStyle = rgba('#dfeaff', a * 0.9);
        ctx.fillRect(star.x, star.y, star.r, star.r);
      }
      const moonX = 320 + (1 - p) * 700;
      const moonY = 96 - Math.sin((1 - p) * Math.PI) * 40;
      const halo = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 130);
      halo.addColorStop(0, rgba(PALETTE.moon, 0.55 * clock.starAlpha));
      halo.addColorStop(1, rgba(PALETTE.moon, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(moonX - 140, moonY - 140, 280, 280);
      ctx.fillStyle = rgba(PALETTE.moon, 0.95 * clock.starAlpha + 0.05);
      ctx.beginPath();
      ctx.arc(moonX, moonY, 20, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = rgba('#9fb4cf', 0.35 * clock.starAlpha);
      ctx.beginPath();
      ctx.arc(moonX - 7, moonY - 5, 5, 0, 6.283);
      ctx.arc(moonX + 6, moonY + 6, 3.4, 0, 6.283);
      ctx.fill();
    }
  }

  drawAurora(ctx, clock, time) {
    const alpha = clock.auroraAlpha;
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 3; band += 1) {
      const colour = band === 1 ? PALETTE.aurora2 : PALETTE.aurora;
      ctx.beginPath();
      const baseY = 30 + band * 22;
      ctx.moveTo(-40, baseY);
      for (let x = -40; x <= VIEW.width + 40; x += 40) {
        const wave = Math.sin(x * 0.006 + time * 0.5 + band * 1.7) * 26
          + Math.sin(x * 0.013 - time * 0.32 + band) * 12;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(VIEW.width + 40, baseY + 150);
      for (let x = VIEW.width + 40; x >= -40; x -= 40) {
        const wave = Math.sin(x * 0.006 + time * 0.5 + band * 1.7 + 1.1) * 34
          + Math.sin(x * 0.011 - time * 0.28) * 14;
        ctx.lineTo(x, baseY + 96 + wave);
      }
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, baseY - 20, 0, baseY + 180);
      grad.addColorStop(0, rgba(colour, Math.min(1, alpha) * 0.42));
      grad.addColorStop(0.55, rgba(colour, Math.min(1, alpha) * 0.18));
      grad.addColorStop(1, rgba(colour, 0));
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();
  }

  drawSea(ctx, clock, world, time) {
    const top = WORLD.seaLine - 118;
    const grad = ctx.createLinearGradient(0, top, 0, WORLD.seaLine);
    const day = mixHex(PALETTE.seaDay, PALETTE.seaNight, clock.dark);
    grad.addColorStop(0, mixHex(day, '#0a1520', 0.35));
    grad.addColorStop(1, day);
    ctx.fillStyle = grad;
    ctx.fillRect(0, top, VIEW.width, WORLD.seaLine - top);

    // swell lines
    ctx.strokeStyle = rgba('#cfe3ee', 0.16);
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i += 1) {
      const y = top + 14 + i * 16;
      ctx.beginPath();
      for (let x = 0; x <= VIEW.width; x += 22) {
        const wave = Math.sin(x * 0.02 + time * (0.6 + i * 0.14) + i) * (1.2 + i * 0.3);
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }

    // ice floes
    for (const floe of world.floes) {
      ctx.fillStyle = rgba(PALETTE.ice, 0.55);
      ctx.beginPath();
      ctx.ellipse(floe.x, floe.y, floe.w / 2, floe.h / 2, 0, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = rgba('#ffffff', 0.5);
      ctx.beginPath();
      ctx.ellipse(floe.x - floe.w * 0.1, floe.y - 1.5, floe.w / 3.4, floe.h / 3.6, 0, 0, 6.283);
      ctx.fill();
    }

    // the far shelf
    ctx.fillStyle = mixHex('#dbe9f4', '#16283a', clock.dark * 0.9);
    ctx.beginPath();
    ctx.moveTo(0, WORLD.seaLine - 6);
    for (let x = 0; x <= VIEW.width; x += 60) {
      ctx.lineTo(x, WORLD.seaLine - 10 - Math.sin(x * 0.004) * 9 - Math.cos(x * 0.011) * 4);
    }
    ctx.lineTo(VIEW.width, WORLD.seaLine + 2);
    ctx.lineTo(0, WORLD.seaLine + 2);
    ctx.closePath();
    ctx.fill();
  }

  drawGround(ctx, clock, world, time) {
    const snow = mixHex(PALETTE.snow, '#33536e', clock.dark * 0.9);
    const shade = mixHex(PALETTE.snowShade, '#26445c', clock.dark * 0.9);
    ctx.fillStyle = snow;
    ctx.fillRect(0, WORLD.shoreLine - 6, VIEW.width, VIEW.height - WORLD.shoreLine + 6);

    // frozen shingle at the water's edge
    ctx.fillStyle = mixHex(PALETTE.snowShade, PALETTE.ice, 0.5);
    ctx.fillRect(0, WORLD.shoreLine - 18, VIEW.width, 16);

    // drifts
    ctx.fillStyle = shade;
    for (let i = 0; i < 7; i += 1) {
      const y = WORLD.shoreLine + 30 + i * 62;
      const w = 190 + ((i * 137) % 260);
      const x = ((i * 347) % VIEW.width) - w / 2;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y, w / 2, 13 + (i % 3) * 4, 0, Math.PI, 0);
      ctx.fill();
    }

    // the thin blue light of evening settles over the snow
    const dusk = ctx.createLinearGradient(0, WORLD.shoreLine, 0, VIEW.height);
    dusk.addColorStop(0, rgba('#8fb6d8', 0.16 * (1 - clock.dark)));
    dusk.addColorStop(1, rgba('#6f90b4', 0));
    ctx.fillStyle = dusk;
    ctx.fillRect(0, WORLD.shoreLine - 6, VIEW.width, VIEW.height);
  }

  drawTufts(ctx, world, clock) {
    for (const tuft of world.tufts) {
      ctx.fillStyle = rgba('#8aa4bb', tuft.a * (0.35 + (1 - clock.dark) * 0.5));
      ctx.beginPath();
      ctx.ellipse(tuft.x, tuft.y, tuft.r * 1.7, tuft.r * 0.7, 0, 0, 6.283);
      ctx.fill();
    }
  }

  drawFootprints(ctx, world) {
    for (const print of world.footprints) {
      const a = clamp(print.life / 9, 0, 1) * 0.35;
      ctx.fillStyle = rgba('#7f97ad', a);
      ctx.save();
      ctx.translate(print.x, print.y);
      ctx.rotate(print.angle);
      ctx.beginPath();
      ctx.ellipse(0, -3.5, 2.6, 4.2, 0, 0, 6.283);
      ctx.ellipse(0, 3.5, 2.6, 4.2, 0, 0, 6.283);
      ctx.fill();
      ctx.restore();
    }
  }

  drawNode(ctx, node, clock, time) {
    if (node.type === 'tree') this.drawPine(ctx, node, clock, time);
    else if (node.type === 'rock') this.drawRock(ctx, node, clock);
    else this.drawBush(ctx, node, clock);
  }

  drawPine(ctx, node, clock, time) {
    const s = node.scale;
    const sway = Math.sin(time * 0.7 + node.sway) * 1.6 * s;
    const trunk = mixHex(PALETTE.wood, '#22303c', clock.dark * 0.9);
    const needle = mixHex(PALETTE.pine, '#123844', clock.dark * 0.85);
    const deep = mixHex(PALETTE.pineDark, '#0c2c36', clock.dark * 0.85);
    const cap = mixHex(PALETTE.pineSnow, '#597c93', clock.dark * 0.8);

    ctx.fillStyle = trunk;
    ctx.fillRect(node.x - 4 * s, node.y - 14 * s, 8 * s, 18 * s);

    const tiers = [
      { w: 46, h: 66, y: -12 },
      { w: 36, h: 58, y: -52 },
      { w: 24, h: 46, y: -90 },
    ];
    tiers.forEach((tier, i) => {
      const wobble = sway * (i + 1) * 0.5;
      ctx.fillStyle = i === 1 ? needle : deep;
      ctx.beginPath();
      ctx.moveTo(node.x + wobble, node.y + (tier.y - tier.h) * s);
      ctx.lineTo(node.x - tier.w * s, node.y + tier.y * s);
      ctx.lineTo(node.x + tier.w * s, node.y + tier.y * s);
      ctx.closePath();
      ctx.fill();

      // snow sitting on the branches
      ctx.fillStyle = rgba(cap, 0.9);
      ctx.beginPath();
      ctx.moveTo(node.x + wobble, node.y + (tier.y - tier.h) * s);
      ctx.lineTo(node.x - tier.w * 0.72 * s, node.y + (tier.y - 8) * s);
      ctx.lineTo(node.x - tier.w * 0.3 * s, node.y + (tier.y - 12) * s);
      ctx.lineTo(node.x + wobble, node.y + (tier.y - tier.h * 0.62) * s);
      ctx.closePath();
      ctx.fill();
    });

    if (node.uses <= 0) {
      ctx.strokeStyle = rgba('#b3425a', 0.55);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(node.x - 12, node.y - 26);
      ctx.lineTo(node.x + 12, node.y - 40);
      ctx.stroke();
    }
  }

  drawRock(ctx, node, clock) {
    const s = node.scale;
    const body = mixHex(PALETTE.rock, '#1b2630', clock.dark * 0.85);
    const lit = mixHex(PALETTE.rockLight, '#3c4c5c', clock.dark * 0.85);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(node.x - 22 * s, node.y);
    ctx.lineTo(node.x - 14 * s, node.y - 20 * s);
    ctx.lineTo(node.x + 4 * s, node.y - 27 * s);
    ctx.lineTo(node.x + 20 * s, node.y - 12 * s);
    ctx.lineTo(node.x + 22 * s, node.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.moveTo(node.x - 14 * s, node.y - 20 * s);
    ctx.lineTo(node.x + 4 * s, node.y - 27 * s);
    ctx.lineTo(node.x + 8 * s, node.y - 15 * s);
    ctx.lineTo(node.x - 8 * s, node.y - 10 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgba('#eef4fa', 0.85);
    ctx.beginPath();
    ctx.ellipse(node.x + 1 * s, node.y - 27 * s, 11 * s, 4.4 * s, 0, 0, 6.283);
    ctx.fill();
  }

  drawBush(ctx, node, clock) {
    const s = node.scale;
    const leaf = mixHex('#2c4f4a', '#0b1a1e', clock.dark * 0.85);
    ctx.fillStyle = leaf;
    for (const [dx, dy, r] of [[-12, -6, 14], [10, -8, 13], [0, -16, 15], [-4, 0, 12]]) {
      ctx.beginPath();
      ctx.ellipse(node.x + dx * s, node.y + dy * s, r * s, r * 0.82 * s, 0, 0, 6.283);
      ctx.fill();
    }
    ctx.fillStyle = rgba('#dfeaf3', 0.5);
    ctx.beginPath();
    ctx.ellipse(node.x, node.y - 26 * s, 15 * s, 4 * s, 0, 0, 6.283);
    ctx.fill();
    if (node.uses > 0) {
      ctx.fillStyle = PALETTE.berry;
      for (const [dx, dy] of [[-9, -12], [7, -16], [1, -5], [12, -7]]) {
        ctx.beginPath();
        ctx.arc(node.x + dx * s, node.y + dy * s, 2.6 * s, 0, 6.283);
        ctx.fill();
      }
    }
  }

  drawWall(ctx, wall, clock) {
    const shake = wall.shake * 2.4;
    ctx.save();
    ctx.translate(wall.x + (Math.random() - 0.5) * shake, wall.y);
    ctx.rotate(wall.angle);
    const stake = mixHex('#8a6240', '#3a281c', clock.dark * 0.55);
    for (let i = -3; i <= 3; i += 1) {
      const h = 40 - Math.abs(i) * 2.2;
      ctx.fillStyle = stake;
      ctx.beginPath();
      ctx.moveTo(i * 11 - 4.4, 0);
      ctx.lineTo(i * 11, -h);
      ctx.lineTo(i * 11 + 4.4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(24,14,8,0.75)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = rgba('#eaf3fb', 0.8);
      ctx.beginPath();
      ctx.moveTo(i * 11, -h);
      ctx.lineTo(i * 11 + 4.4, -h + 5);
      ctx.lineTo(i * 11 - 4.4, -h + 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = rgba('#2a1a10', 0.85);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-40, -26);
    ctx.lineTo(40, -26);
    ctx.stroke();
    ctx.restore();
  }

  drawFire(ctx, fire, clock, time) {
    const alive = fire.fuel > 0;
    const radius = FIRE.radius * (0.5 + 0.5 * Math.sqrt(clamp(fire.fuel / FIRE.fuelMax, 0, 1)));
    // warm pool on the snow
    const pool = ctx.createRadialGradient(fire.x, fire.y, 4, fire.x, fire.y, radius * 0.92);
    pool.addColorStop(0, rgba('#ffc463', alive ? 0.34 : 0.06));
    pool.addColorStop(0.4, rgba('#e2622c', alive ? 0.14 : 0.02));
    pool.addColorStop(1, rgba('#e2622c', 0));
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(fire.x, fire.y + 4, radius * 0.92, radius * 0.5, 0, 0, 6.283);
    ctx.fill();

    // the ring of stones
    ctx.fillStyle = mixHex('#586472', '#141d26', clock.dark * 0.7);
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * 6.283;
      ctx.beginPath();
      ctx.ellipse(fire.x + Math.cos(a) * 22, fire.y + Math.sin(a) * 9 + 2, 5.4, 4, 0, 0, 6.283);
      ctx.fill();
    }

    if (alive) {
      const flick = 0.86 + Math.sin(fire.flicker) * 0.1 + Math.sin(fire.flicker * 2.3) * 0.06;
      const h = (22 + fire.fuel * 0.14) * flick;
      const grad = ctx.createLinearGradient(fire.x, fire.y - h, fire.x, fire.y);
      grad.addColorStop(0, PALETTE.fireCore);
      grad.addColorStop(0.45, PALETTE.fireMid);
      grad.addColorStop(1, PALETTE.fireEdge);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fire.x - 13, fire.y + 2);
      ctx.quadraticCurveTo(fire.x - 15, fire.y - h * 0.5, fire.x - 3, fire.y - h);
      ctx.quadraticCurveTo(fire.x + 1, fire.y - h * 0.62, fire.x + 8, fire.y - h * 0.94);
      ctx.quadraticCurveTo(fire.x + 16, fire.y - h * 0.42, fire.x + 12, fire.y + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = rgba(PALETTE.fireCore, 0.92);
      ctx.beginPath();
      ctx.moveTo(fire.x - 5, fire.y + 1);
      ctx.quadraticCurveTo(fire.x - 7, fire.y - h * 0.4, fire.x, fire.y - h * 0.66);
      ctx.quadraticCurveTo(fire.x + 7, fire.y - h * 0.36, fire.x + 5, fire.y + 1);
      ctx.closePath();
      ctx.fill();

      // logs
      ctx.strokeStyle = '#2a1a12';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(fire.x - 15, fire.y + 3);
      ctx.lineTo(fire.x + 14, fire.y - 2);
      ctx.moveTo(fire.x - 12, fire.y - 3);
      ctx.lineTo(fire.x + 12, fire.y + 4);
      ctx.stroke();

      // the wood and stone dragged in from the treeline, stacked beside the fire
      ctx.strokeStyle = '#7a5638';
      ctx.lineWidth = 7;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(fire.x + 26, fire.y + 14 + i * 5);
        ctx.lineTo(fire.x + 46, fire.y + 12 + i * 5);
        ctx.stroke();
      }
      ctx.fillStyle = '#6b7682';
      for (const [dx, dy, r] of [[52, 16, 5], [59, 19, 4], [55, 24, 4.6]]) {
        ctx.beginPath();
        ctx.ellipse(fire.x + dx, fire.y + dy, r, r * 0.8, 0, 0, 6.283);
        ctx.fill();
      }

      for (const ember of fire.embers) {
        ctx.fillStyle = rgba('#ffca6a', clamp(ember.life, 0, 1) * 0.85);
        ctx.beginPath();
        ctx.arc(fire.x + ember.x, fire.y - 12 + ember.y, ember.size, 0, 6.283);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#20262c';
      ctx.beginPath();
      ctx.ellipse(fire.x, fire.y, 14, 5, 0, 0, 6.283);
      ctx.fill();
    }
  }

  drawWolf(ctx, wolf, clock, time) {
    const fade = clamp(wolf.fade, 0, 1);
    const scale = wolf.scale || 1;
    ctx.save();
    ctx.translate(wolf.x, wolf.y);
    ctx.globalAlpha = fade;
    const dir = Math.cos(wolf.angle) < 0 ? -1 : 1;
    ctx.scale(dir * scale, scale);
    const body = mixHex(PALETTE.wolf, '#0a0f15', clock.dark * 0.6);
    const step = Math.sin(wolf.anim) * 3;

    ctx.fillStyle = body;
    // tail
    ctx.beginPath();
    ctx.moveTo(-16, -14);
    ctx.quadraticCurveTo(-30, -18 + Math.sin(wolf.anim * 0.7) * 4, -34, -6);
    ctx.quadraticCurveTo(-26, -12, -16, -9);
    ctx.closePath();
    ctx.fill();
    // body
    ctx.beginPath();
    ctx.ellipse(0, -12, 18, 9.5, 0, 0, 6.283);
    ctx.fill();
    // legs
    ctx.strokeStyle = body;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-12 + step, 2);
    ctx.moveTo(-4, -6);
    ctx.lineTo(-2 - step, 2);
    ctx.moveTo(8, -6);
    ctx.lineTo(10 + step, 2);
    ctx.moveTo(13, -6);
    ctx.lineTo(15 - step, 2);
    ctx.stroke();
    // head
    ctx.beginPath();
    ctx.ellipse(17, -17, 9, 6.4, -0.18, 0, 6.283);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(24, -18);
    ctx.lineTo(31, -14.5);
    ctx.lineTo(23, -12.5);
    ctx.closePath();
    ctx.fill();
    // ears
    ctx.beginPath();
    ctx.moveTo(11, -22);
    ctx.lineTo(9, -30);
    ctx.lineTo(16, -24);
    ctx.closePath();
    ctx.fill();
    // eye
    const glow = ctx.createRadialGradient(21, -19, 0.5, 21, -19, 7);
    glow.addColorStop(0, rgba(PALETTE.wolfEye, 0.95));
    glow.addColorStop(1, rgba(PALETTE.wolfEye, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(21, -19, 7, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#ffd08a';
    ctx.beginPath();
    ctx.arc(21, -19, 1.9, 0, 6.283);
    ctx.fill();

    // cold rim light so the silhouette reads against the snow at night
    if (clock.dark > 0.3) {
      ctx.strokeStyle = rgba('#a6cbe6', 0.4 * clock.dark + 0.12);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, -12, 18, 9.5, 0, 0, 6.283);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(17, -17, 9, 6.4, -0.18, 0, 6.283);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.quadraticCurveTo(10, -23, 17, -19);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPlayer(ctx, player, clock, time) {
    if (!player.alive) {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.fillStyle = '#26313d';
      ctx.beginPath();
      ctx.ellipse(0, -4, 16, 7, 0, 0, 6.283);
      ctx.fill();
      ctx.restore();
      return;
    }
    const bob = player.moving ? Math.sin(player.walkPhase) * 1.8 : Math.sin(time * 2) * 0.8;
    ctx.save();
    ctx.translate(player.x, player.y + bob);
    const dir = Math.cos(player.facing) < 0 ? -1 : 1;

    // the figure has weight: a contact shadow keeps it off the snow
    ctx.fillStyle = 'rgba(6,12,18,0.42)';
    ctx.beginPath();
    ctx.ellipse(2, 1.5, 20, 7.5, 0, 0, 6.283);
    ctx.fill();

    ctx.scale(dir * 1.35, 1.35);

    // lantern pool
    const lamp = ctx.createRadialGradient(14, -22, 2, 14, -22, 64);
    lamp.addColorStop(0, rgba('#ffd98a', 0.5));
    lamp.addColorStop(1, rgba('#ffd98a', 0));
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(14, -22, 64, 0, 6.283);
    ctx.fill();

    // cloak
    const flap = player.moving ? Math.sin(player.walkPhase * 0.9) * 3 : 0;
    ctx.fillStyle = '#2f4a58';
    ctx.beginPath();
    ctx.moveTo(-10, -30);
    ctx.quadraticCurveTo(-16 - flap, -12, -13, 0);
    ctx.lineTo(13, 0);
    ctx.quadraticCurveTo(15, -14, 9, -30);
    ctx.closePath();
    ctx.fill();
    // hood
    ctx.fillStyle = '#3d5f6d';
    ctx.beginPath();
    ctx.arc(0, -34, 11, Math.PI, 0);
    ctx.lineTo(8, -26);
    ctx.lineTo(-8, -26);
    ctx.closePath();
    ctx.fill();

    // ink outline + warm rim: the silhouette has to hold against lit snow
    ctx.strokeStyle = 'rgba(8,16,22,0.9)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-10, -30);
    ctx.quadraticCurveTo(-16 - flap, -12, -13, 0);
    ctx.lineTo(13, 0);
    ctx.quadraticCurveTo(15, -14, 9, -30);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -34, 11, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,150,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -34, 10.2, Math.PI * 1.02, Math.PI * 1.72);
    ctx.stroke();

    // face
    ctx.fillStyle = '#e8c9a8';
    ctx.beginPath();
    ctx.arc(2, -33, 6.4, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#26313d';
    ctx.beginPath();
    ctx.arc(4.5, -34, 1.5, 0, 6.283);
    ctx.fill();

    // lantern on a stick
    ctx.strokeStyle = '#6b4a33';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(10, -22);
    ctx.lineTo(16, -30);
    ctx.stroke();
    ctx.fillStyle = '#ffcf5f';
    ctx.beginPath();
    ctx.arc(16, -22, 4.4, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = rgba('#fff2c4', 0.9);
    ctx.beginPath();
    ctx.arc(16, -22, 2.2, 0, 6.283);
    ctx.fill();

    // spear, when one is carried
    if (player.spear) {
      const thrust = player.strikeFlash > 0 ? 1 : 0;
      ctx.strokeStyle = '#8a6a44';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, -20);
      ctx.lineTo(26 + thrust * 12, -30 - thrust * 4);
      ctx.stroke();
      ctx.fillStyle = '#dfe9f1';
      ctx.beginPath();
      ctx.moveTo(26 + thrust * 12, -30 - thrust * 4);
      ctx.lineTo(38 + thrust * 12, -33 - thrust * 4);
      ctx.lineTo(27 + thrust * 12, -24 - thrust * 4);
      ctx.closePath();
      ctx.fill();
    }

    // the axe, swinging while something is being stripped or raised
    if (player.actionTimer > 0) {
      const k = 1 - player.actionTimer / 0.42;
      const swing = player.action === 'chop' ? -1.25 + k * 2.1 : -0.5 + k * 1.4;
      ctx.save();
      ctx.translate(7, -21);
      ctx.rotate(swing);
      ctx.strokeStyle = '#8a6a44';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -19);
      ctx.stroke();
      ctx.fillStyle = '#dbe7f0';
      ctx.beginPath();
      ctx.moveTo(-3, -19);
      ctx.lineTo(9, -25);
      ctx.lineTo(9, -13);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // breath in the cold
    if (clock.isNight) {
      const puff = Math.sin(player.breath * 1.8);
      if (puff > 0) {
        ctx.fillStyle = rgba('#dfeaf3', 0.22 * puff);
        ctx.beginPath();
        ctx.arc(12 + puff * 6, -30 - puff * 4, 2.6 + puff * 2.4, 0, 6.283);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Night: a dark sheet with the fire and the lantern cut out of it, then a warm additive pass.
  drawLighting(ctx, state, time) {
    const { clock, camp, player } = state;
    const darkness = clock.dark;
    if (darkness < 0.03) return;
    const dctx = this.darkCtx;
    dctx.clearRect(0, 0, VIEW.width, VIEW.height);
    dctx.fillStyle = rgba('#06101f', 0.5 * darkness);
    dctx.fillRect(0, 0, VIEW.width, VIEW.height);
    dctx.globalCompositeOperation = 'destination-out';
    for (const fire of camp.fires) {
      if (fire.fuel <= 0) continue;
      const radius = camp.radiusOf(fire) * 1.5;
      const hole = dctx.createRadialGradient(fire.x, fire.y - 8, 12, fire.x, fire.y - 8, radius);
      hole.addColorStop(0, 'rgba(0,0,0,0.98)');
      hole.addColorStop(0.45, 'rgba(0,0,0,0.7)');
      hole.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = hole;
      dctx.beginPath();
      dctx.arc(fire.x, fire.y - 8, radius, 0, 6.283);
      dctx.fill();
    }
    if (player.alive) {
      const lamp = dctx.createRadialGradient(player.x + 14, player.y - 26, 6, player.x + 14, player.y - 26, 150);
      lamp.addColorStop(0, 'rgba(0,0,0,0.92)');
      lamp.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = lamp;
      dctx.beginPath();
      dctx.arc(player.x + 14, player.y - 26, 150, 0, 6.283);
      dctx.fill();
    }
    dctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.dark, 0, 0);

    // moonlight settling on the snow, so the dark shore still reads
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const moon = ctx.createRadialGradient(360, 120, 40, 360, 120, 780);
    moon.addColorStop(0, rgba('#9ccbee', 0.22 * darkness));
    moon.addColorStop(1, rgba('#5f86ad', 0));
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();

    // the fire's warmth on everything nearby
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const fire of camp.fires) {
      if (fire.fuel <= 0) continue;
      const radius = camp.radiusOf(fire) * 1.35;
      const warm = ctx.createRadialGradient(fire.x, fire.y - 10, 8, fire.x, fire.y - 10, radius);
      warm.addColorStop(0, rgba('#ffb44d', 0.2 * darkness + 0.05));
      warm.addColorStop(0.5, rgba('#e2622c', 0.07 * darkness + 0.02));
      warm.addColorStop(1, rgba('#e2622c', 0));
      ctx.fillStyle = warm;
      ctx.beginPath();
      ctx.arc(fire.x, fire.y - 10, radius, 0, 6.283);
      ctx.fill();
    }
    ctx.restore();
  }

  drawWeather(ctx, clock, time) {
    const wind = clock.phase === 'night' ? 1 : 0.4;
    for (const flake of this.snow) {
      flake.y += flake.vy * 0.016;
      flake.x += (flake.vx + Math.sin(time + flake.y * 0.02) * 8) * 0.016 * wind;
      if (flake.y > VIEW.height + 4) {
        flake.y = -4;
        flake.x = rand.range(this.rng, 0, VIEW.width);
      }
      if (flake.x > VIEW.width + 4) flake.x = -4;
      if (flake.x < -4) flake.x = VIEW.width + 4;
      ctx.fillStyle = rgba('#eaf3fb', flake.a * (0.4 + 0.6 * (1 - clock.dark)));
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, 6.283);
      ctx.fill();
    }
    if (clock.phase === 'night' && clock.blizzard > 0.3) {
      ctx.strokeStyle = rgba('#dfeaf3', 0.10 * clock.blizzard);
      ctx.lineWidth = 2;
      for (let i = 0; i < 26; i += 1) {
        const y = (i * 61 + time * 90) % VIEW.height;
        const x = (i * 137 + time * 210) % (VIEW.width + 200) - 100;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 46, y + 12);
        ctx.stroke();
      }
    }
  }

  drawVignette(ctx, clock) {
    const vg = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.34, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(2,6,12,${0.16 + clock.dark * 0.18})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
