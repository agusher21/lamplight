// What the keys do: gather, feed the fire, build, and put the spear between you and a wolf.

import { PLAYER } from './config.js';
import { buildPoint } from './build.js';

export function gatherNearby(state) {
  const { world, player } = state;
  const node = world.nearestNode(player.x, player.y, PLAYER.reach);
  if (!node) return null;
  const yieldOf = world.gather(node);
  if (!yieldOf) return null;
  player.add(yieldOf.item, yieldOf.amount);
  player.gatherPulse = 1;
  player.action = 'chop';
  player.actionTimer = 0.38;
  return { node, ...yieldOf };
}

export function refuelNearby(state) {
  const { camp, player } = state;
  if ((player.inventory.wood || 0) < 1) return null;
  const fire = camp.refuelNearest(player.x, player.y, PLAYER.reach);
  if (!fire) return null;
  player.inventory.wood -= 1;
  return fire;
}

export function buildSlot(state, recipeId) {
  const { camp, player } = state;
  const recipes = camp.recipesFor(player);
  const recipe = recipes.find((r) => r.id === recipeId);
  if (!recipe) return null;
  const point = buildPoint(player);
  const built = camp.craft(recipe, player, point.x, point.y);
  if (built) {
    player.action = 'build';
    player.actionTimer = 0.42;
  }
  return built;
}

export function useSpear(state) {
  const { player, wolves } = state;
  if (!player.strike()) return { swung: false };
  const killed = wolves.strike(player);
  return { swung: true, killed };
}
