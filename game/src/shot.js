// The four scenes the screenshots are taken from: the same game, posed by hand, seeds fixed.

export const SCENES = ['dusk-siege', 'night-siege', 'gathering', 'dawn'];

function wolf(x, y, angle, state = 'charge', fade = 1, scale = 1) {
  return { x, y, angle, speed: 96, state, bite: 0, hp: 1, ring: 190, anim: 1.4, fade, dead: 0, scale };
}

export function applyScene(game, name) {
  const { player, camp, clock, wolves, world } = game;
  clock.phase = 'day';
  clock.night = 1;
  clock.t = 8;
  camp.fires = [];
  camp.walls = [];
  wolves.list = [];
  player.spear = 0;
  player.inventory = { wood: 0, stone: 0, berry: 0 };
  player.health = 100;
  player.hunger = 70;
  player.warmth = 90;
  player.alive = true;
  player.strikeFlash = 0;
  player.walking = false;
  game.hud.toastLife = 0;
  game.hud.floats = [];

  if (name === 'dusk-siege') {
    clock.phase = 'day';
    clock.night = 2;
    clock.t = 49;
    player.x = 664;
    player.y = 512;
    player.facing = -0.55;
    player.health = 78;
    player.hunger = 52;
    player.warmth = 63;
    player.spear = 1;
    player.strikeFlash = 0.18;
    player.inventory = { wood: 6, stone: 3, berry: 2 };
    player.walkPhase = 1.2;
    player.moving = true;
    camp.fires = [
      { x: 566, y: 520, fuel: 82, flicker: 1.7, embers: [] },
      { x: 776, y: 428, fuel: 52, flicker: 3.9, embers: [] },
    ];
    camp.walls = [
      { x: 528, y: 590, angle: -0.3, hp: 44, maxHp: 46, shake: 0 },
      { x: 588, y: 622, angle: 0.1, hp: 46, maxHp: 46, shake: 0 },
      { x: 688, y: 610, angle: -0.1, hp: 38, maxHp: 46, shake: 0.6 },
      { x: 748, y: 548, angle: 2.9, hp: 46, maxHp: 46, shake: 0 },
      { x: 512, y: 494, angle: 0.7, hp: 46, maxHp: 46, shake: 0 },
    ];
    world.footprints = [
      { x: 612, y: 548, angle: 0.4, life: 8 },
      { x: 636, y: 536, angle: 0.35, life: 7.4 },
      { x: 660, y: 524, angle: 0.3, life: 6.6 },
    ];
    wolves.list = [wolf(838, 566, 3.05, 'charge', 1, 1.3), wolf(452, 592, -0.5, 'stalk', 1, 1.05), wolf(946, 414, 2.2, 'stalk', 1, 0.95), wolf(506, 614, -2.1, 'gnaw', 1, 1.15)];
  } else if (name === 'night-siege') {
    clock.phase = 'night';
    clock.night = 3;
    clock.t = 16;
    player.x = 636;
    player.y = 512;
    player.facing = -0.5;
    player.health = 64;
    player.hunger = 46;
    player.warmth = 73;
    player.spear = 1;
    player.strikeFlash = 0.2;
    player.inventory = { wood: 5, stone: 2, berry: 3 };
    camp.fires = [
      { x: 556, y: 528, fuel: 74, flicker: 1.2, embers: [] },
      { x: 742, y: 436, fuel: 48, flicker: 3.4, embers: [] },
    ];
    const ring = [[520, 640, -0.4], [600, 652, 0.2], [700, 640, -0.2], [772, 566, 3.0], [700, 470, 2.4], [500, 452, 0.9]];
    camp.walls = ring.map(([x, y, a]) => ({ x, y, angle: a, hp: 40, maxHp: 46, shake: 0 }));
    wolves.list = [wolf(806, 588, 3.05, 'charge'), wolf(438, 604, -0.4, 'stalk')];
  } else if (name === 'gathering') {
    clock.phase = 'day';
    clock.night = 1;
    clock.t = 21;
    player.x = 508;
    player.y = 596;
    player.facing = -1.9;
    player.health = 92;
    player.hunger = 58;
    player.warmth = 96;
    player.inventory = { wood: 4, stone: 1, berry: 3 };
    player.gatherPulse = 0.8;
    camp.fires = [{ x: 640, y: 470, fuel: 62, flicker: 0.4, embers: [] }];
    camp.walls = [{ x: 596, y: 500, angle: 0.1, hp: 46, maxHp: 46, shake: 0 }];
    const bush = world.nodes.find((n) => n.type === 'bush' && n.x === 470);
    if (bush) bush.uses = 1;
    player.action = 'chop';
    player.actionTimer = 0.24;
    game.hud.float('+2 berries', 470, 512, '#ffb3b3');
    game.hud.float('+2 wood', 566, 470, '#ffd98a');
  } else if (name === 'building') {
    clock.phase = 'day';
    clock.night = 2;
    clock.t = 46;
    player.x = 690;
    player.y = 540;
    player.facing = -2.4;
    player.health = 84;
    player.hunger = 52;
    player.warmth = 64;
    player.inventory = { wood: 9, stone: 1, berry: 1 };
    camp.fires = [{ x: 604, y: 520, fuel: 84, flicker: 2.1, embers: [] }];
    camp.walls = [
      { x: 640, y: 480, angle: -0.2, hp: 46, maxHp: 46, shake: 0 },
      { x: 700, y: 470, angle: 0.1, hp: 46, maxHp: 46, shake: 0 },
      { x: 566, y: 552, angle: 1.5, hp: 46, maxHp: 46, shake: 0 },
    ];
  } else if (name === 'dawn') {
    clock.phase = 'dawn';
    clock.night = 4;
    clock.t = 36;
    player.x = 606;
    player.y = 566;
    player.facing = 0.3;
    player.health = 31;
    player.hunger = 22;
    player.warmth = 19;
    player.inventory = { wood: 1, stone: 0, berry: 1 };
    player.spear = 1;
    camp.fires = [{ x: 640, y: 520, fuel: 26, flicker: 4.2, embers: [] }];
    camp.walls = [
      { x: 560, y: 500, angle: 0.2, hp: 12, maxHp: 46, shake: 0.4 },
      { x: 700, y: 496, angle: -0.1, hp: 46, maxHp: 46, shake: 0 },
      { x: 620, y: 640, angle: 3.0, hp: 30, maxHp: 46, shake: 0 },
      { x: 748, y: 596, angle: 2.6, hp: 46, maxHp: 46, shake: 0 },
    ];
    wolves.list = [wolf(1010, 330, 0.1, 'charge', 0.5), wolf(300, 380, 0.2, 'charge', 0.35), wolf(872, 600, 3.0, 'charge', 0.8, 1.2)];
  }
  return game;
}
