// The HUD: what is left in the body, what is in the pack, and what can be built next.

import { CLOCK, PALETTE, RECIPES, VIEW } from './config.js';
import { clamp, rgba } from './rng.js';

const FONT = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(7,15,24,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = rgba('#7fa8c4', 0.28);
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, value, max, colour, back = 'rgba(255,255,255,0.14)') {
  ctx.fillStyle = back;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  const filled = clamp(value / max, 0, 1) * w;
  if (filled > 1) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.roundRect(x, y, filled, h, h / 2);
    ctx.fill();
  }
}

function label(ctx, text, x, y, size, colour, weight = '700', align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

function heart(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.32);
  ctx.bezierCurveTo(x - s * 0.55, y - s * 0.28, x - s * 0.9, y + s * 0.34, x, y + s);
  ctx.bezierCurveTo(x + s * 0.9, y + s * 0.34, x + s * 0.55, y - s * 0.28, x, y + s * 0.32);
  ctx.fill();
}

function berryIcon(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x - s * 0.34, y, s * 0.42, 0, 6.283);
  ctx.arc(x + s * 0.34, y, s * 0.42, 0, 6.283);
  ctx.arc(x, y - s * 0.36, s * 0.42, 0, 6.283);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,140,0.9)';
  ctx.lineWidth = Math.max(1.4, s * 0.12);
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.72);
  ctx.lineTo(x + s * 0.2, y - s * 1.05);
  ctx.stroke();
}

function logIcon(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x - s * 0.8, y - s * 0.34, s * 1.6, s * 0.68, s * 0.3);
  ctx.fill();
  ctx.fillStyle = 'rgba(40,24,14,0.85)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.8, y, s * 0.2, s * 0.34, 0, 0, 6.283);
  ctx.fill();
}

function stoneIcon(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.8, y + s * 0.42);
  ctx.lineTo(x - s * 0.5, y - s * 0.44);
  ctx.lineTo(x + s * 0.2, y - s * 0.6);
  ctx.lineTo(x + s * 0.78, y);
  ctx.lineTo(x + s * 0.5, y + s * 0.44);
  ctx.closePath();
  ctx.fill();
}

function spearIcon(ctx, x, y, s, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2, s * 0.16);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.75, y + s * 0.55);
  ctx.lineTo(x + s * 0.5, y - s * 0.45);
  ctx.stroke();
  ctx.fillStyle = '#e8f1f8';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.34, y - s * 0.4);
  ctx.lineTo(x + s * 0.95, y - s * 0.72);
  ctx.lineTo(x + s * 0.6, y - s * 0.12);
  ctx.closePath();
  ctx.fill();
}

function flameIcon(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.9);
  ctx.quadraticCurveTo(x + s * 0.62, y - s * 0.1, x + s * 0.3, y + s * 0.62);
  ctx.quadraticCurveTo(x, y + s * 0.9, x - s * 0.3, y + s * 0.5);
  ctx.quadraticCurveTo(x - s * 0.58, y - s * 0.14, x, y - s * 0.9);
  ctx.fill();
}

export class Hud {
  constructor() {
    this.toast = '';
    this.toastLife = 0;
  }

  say(text) {
    this.toast = text;
    this.toastLife = 2.2;
  }

  update(dt) {
    this.toastLife = Math.max(0, this.toastLife - dt);
  }

  // state from game, context the world around the survivor
  draw(ctx, state, context) {
    const { player, clock, camp, wolves } = state;
    this.statusPanels(ctx, player);
    this.nightBadge(ctx, clock);
    this.threatBadge(ctx, wolves, player, camp);
    this.inventory(ctx, player);
    this.buildBar(ctx, player, camp);
    this.campBadge(ctx, camp);
    this.helps(ctx, context);
    if (this.toastLife > 0) {
      const a = clamp(this.toastLife / 0.5, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(7,15,24,0.82)';
      const w = ctx.measureText(this.toast).width + 40;
      ctx.beginPath();
      ctx.roundRect(VIEW.width / 2 - Math.max(120, w / 2), 96, Math.max(240, w), 40, 20);
      ctx.fill();
      label(ctx, this.toast, VIEW.width / 2, 122, 19, PALETTE.gold, '700', 'center');
      ctx.globalAlpha = 1;
    }
    if (!player.alive || clock.phase === 'won') this.endCard(ctx, state);
  }

  statusPanels(ctx, player) {
    panel(ctx, 22, 20, 268, 108);
    heart(ctx, 44, 34, 11, PALETTE.danger);
    bar(ctx, 66, 36, 176, 13, player.health, 100, player.health < 30 ? PALETTE.danger : '#e2564f');
    label(ctx, `${Math.round(player.health)}`, 250, 49, 17, PALETTE.hudInk, '800', 'right');

    berryIcon(ctx, 44, 70, 9, PALETTE.berry);
    bar(ctx, 66, 64, 176, 13, player.hunger, 100, player.hunger < 25 ? PALETTE.danger : '#d98b4a');
    label(ctx, `${Math.round(player.hunger)}`, 250, 77, 17, PALETTE.hudInk, '800', 'right');

    flameIcon(ctx, 44, 98, 9, PALETTE.fireMid);
    bar(ctx, 66, 92, 176, 13, player.warmth, 100, player.warmth < 30 ? PALETTE.danger : '#6fd0e8');
    label(ctx, `${Math.round(player.warmth)}`, 250, 105, 17, PALETTE.hudInk, '800', 'right');

    label(ctx, 'HEALTH', 66, 30, 10, PALETTE.hudDim, '700');
    label(ctx, 'HUNGER', 66, 58, 10, PALETTE.hudDim, '700');
    label(ctx, 'WARMTH', 66, 86, 10, PALETTE.hudDim, '700');
  }

  nightBadge(ctx, clock) {
    panel(ctx, VIEW.width / 2 - 132, 20, 264, 58, 0.66);
    const text = clock.phase === 'won' ? 'SURVIVED' : clock.label();
    label(ctx, text, VIEW.width / 2, 47, 25, clock.isNight ? '#ffd08a' : PALETTE.hudInk, '800', 'center');
    label(ctx, `of ${CLOCK.nights} nights`, VIEW.width / 2, 68, 12, PALETTE.hudDim, '600', 'center');
    const w = 214;
    const p = clock.phase === 'won' ? 1 : clock.progress;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - w / 2, 74, w, 4, 2);
    ctx.fill();
    ctx.fillStyle = clock.isNight ? '#ffd08a' : '#8fd4ff';
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - w / 2, 74, w * p, 4, 2);
    ctx.fill();
  }

  threatBadge(ctx, wolves, player, camp) {
    const pack = wolves.alive();
    const close = pack.some((w) => Math.hypot(w.x - player.x, w.y - player.y) < 190);
    const x = VIEW.width - 300;
    panel(ctx, x, 20, 278, 58, close ? 0.8 : 0.6);
    ctx.fillStyle = close ? PALETTE.danger : PALETTE.wolfEye;
    ctx.beginPath();
    ctx.arc(x + 30, 49, 13, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#1a1208';
    ctx.beginPath();
    ctx.ellipse(x + 30, 49, 4.4, 9, 0, 0, 6.283);
    ctx.fill();
    label(ctx, pack.length === 0 ? 'NO WOLVES' : `WOLVES  ×${pack.length}`, x + 56, 46, 20, close ? '#ffb3b3' : PALETTE.hudInk, '800');
    const lit = camp.fires.length ? camp.inLight(player.x, player.y) : false;
    label(ctx, pack.length === 0 ? 'the dark is quiet' : lit ? 'you are inside the firelight' : 'you are in the open', x + 56, 66, 13, lit || !pack.length ? PALETTE.hudDim : PALETTE.danger, '600');
  }

  inventory(ctx, player) {
    const x = 22;
    const y = VIEW.height - 104;
    panel(ctx, x, y, 336, 82);
    label(ctx, 'PACK', x + 16, y + 22, 11, PALETTE.hudDim, '800');
    const slots = [
      { icon: logIcon, colour: PALETTE.wood, count: player.inventory.wood, name: 'wood' },
      { icon: stoneIcon, colour: PALETTE.rockLight, count: player.inventory.stone, name: 'stone' },
      { icon: berryIcon, colour: PALETTE.berry, count: player.inventory.berry, name: 'berries' },
      { icon: spearIcon, colour: '#a8794c', count: player.spear, name: 'spear' },
    ];
    slots.forEach((slot, i) => {
      const sx = x + 24 + i * 78;
      const sy = y + 46;
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath();
      ctx.roundRect(sx - 26, sy - 26, 68, 52, 10);
      ctx.fill();
      slot.icon(ctx, sx - 4, sy - 4, 13, slot.count > 0 ? slot.colour : 'rgba(160,175,190,0.35)');
      label(ctx, `${slot.count}`, sx + 20, sy + 8, 19, slot.count > 0 ? PALETTE.hudInk : 'rgba(160,175,190,0.5)', '800', 'center');
      label(ctx, slot.name, sx - 4, sy + 20, 9, PALETTE.hudDim, '600', 'center');
    });
  }

  buildBar(ctx, player, camp) {
    const recipes = camp.recipesFor(player);
    const w = 604;
    const x = VIEW.width / 2 - w / 2;
    const y = VIEW.height - 104;
    panel(ctx, x, y, w, 82);
    label(ctx, 'BUILD', x + 16, y + 22, 11, PALETTE.hudDim, '800');
    recipes.forEach((recipe, i) => {
      const cx = x + 22 + i * 147;
      const cy = y + 44;
      ctx.globalAlpha = recipe.affordable ? 1 : 0.42;
      ctx.fillStyle = recipe.affordable ? 'rgba(255,214,138,0.16)' : 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.roundRect(cx - 8, cy - 22, 138, 52, 10);
      ctx.fill();
      ctx.strokeStyle = recipe.affordable ? rgba('#ffd98a', 0.5) : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.roundRect(cx - 2, cy - 18, 20, 20, 5);
      ctx.fill();
      label(ctx, recipe.key, cx + 8, cy - 3, 13, PALETTE.hudInk, '800', 'center');
      label(ctx, recipe.name, cx + 26, cy - 3, 15, PALETTE.hudInk, '700');
      const cost = Object.entries(recipe.cost).map(([k, v]) => `${v} ${k}`).join('  ');
      label(ctx, cost, cx + 26, cy + 16, 12, PALETTE.hudDim, '600');
      ctx.globalAlpha = 1;
    });
  }

  campBadge(ctx, camp) {
    const x = VIEW.width - 190;
    const y = VIEW.height - 104;
    panel(ctx, x, y, 168, 82);
    label(ctx, 'CAMP', x + 16, y + 22, 11, PALETTE.hudDim, '800');
    flameIcon(ctx, x + 30, y + 46, 11, camp.fires.length ? PALETTE.fireMid : 'rgba(160,175,190,0.4)');
    label(ctx, `${camp.fires.length} fire${camp.fires.length === 1 ? '' : 's'}`, x + 48, y + 52, 15, PALETTE.hudInk, '700');
    ctx.strokeStyle = camp.walls.length ? PALETTE.wood : 'rgba(160,175,190,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 68);
    ctx.lineTo(x + 22, y + 54);
    ctx.moveTo(x + 30, y + 68);
    ctx.lineTo(x + 30, y + 52);
    ctx.moveTo(x + 38, y + 68);
    ctx.lineTo(x + 38, y + 56);
    ctx.stroke();
    label(ctx, `${camp.walls.length} palisade`, x + 48, y + 72, 15, PALETTE.hudInk, '700');
  }

  helps(ctx, context) {
    const parts = [];
    if (context.node) parts.push(`E  gather ${context.node.type}`);
    if (context.fire) parts.push('F  feed the fire');
    parts.push('SPACE  spear');
    parts.push('WASD  move');
    const text = parts.join('     ');
    label(ctx, text, VIEW.width / 2, VIEW.height - 16, 13, rgba('#c8d8e6', 0.75), '600', 'center');
  }

  endCard(ctx, state) {
    const won = state.clock.phase === 'won';
    ctx.fillStyle = 'rgba(4,8,14,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const w = 560;
    const h = 260;
    panel(ctx, VIEW.width / 2 - w / 2, VIEW.height / 2 - h / 2, w, h, 0.9);
    label(ctx, won ? 'THE LIGHT HELD' : 'THE SHORE KEPT YOU', VIEW.width / 2, VIEW.height / 2 - 56, 34, won ? PALETTE.gold : '#ffb3b3', '900', 'center');
    label(ctx,
      won ? `nine nights lit, ${state.player.inventory.wood + state.player.inventory.stone} things gathered` : `you ${state.player.deathCause} on night ${state.clock.night}`,
      VIEW.width / 2, VIEW.height / 2 - 14, 17, PALETTE.hudInk, '600', 'center');
    label(ctx, 'press R to start again', VIEW.width / 2, VIEW.height / 2 + 56, 16, PALETTE.hudDim, '600', 'center');
  }
}
