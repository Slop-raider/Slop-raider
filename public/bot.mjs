// Clearly marked BOT builders so solo visitors still share the crane and never build alone.
import { getItemSpec } from './items.mjs';

export const BOT_ROSTER = [
  { key: 'bot:clank', id: 'bot:clank', name: 'CLANK BOT', color: '#4c9be8', skill: 0.82 },
  { key: 'bot:wobble', id: 'bot:wobble', name: 'WOBBLE BOT', color: '#e87a4c', skill: 0.68 },
  { key: 'bot:pip', id: 'bot:pip', name: 'PIP BOT', color: '#58b86b', skill: 0.76 },
  { key: 'bot:gizmo', id: 'bot:gizmo', name: 'GIZMO BOT', color: '#b46be8', skill: 0.72 },
];

// Choose where and how a bot will aim & drop its item.
export function planBotTurn({ bot, itemType, topX, towerCenterX, leanDir, stress, isFirstStone, random = Math.random }) {
  const skill = bot.skill ?? 0.75;
  const spec = getItemSpec(itemType);

  // Aim slightly to counterweight the tower's current lean, with playful human-like imperfection
  const counterOffset = isFirstStone ? 0 : -leanDir * Math.min(0.65, stress * 0.55);
  const spread = isFirstStone ? 0.35 : (1.15 - skill) * 1.45;
  const jitter = (random() * 2 - 1) * spread;
  const targetX = isFirstStone ? jitter : (topX * 0.65 + towerCenterX * 0.35) + counterOffset + jitter;

  // Occasionally rotate tall items like fridge sideways to be clever, or slightly tilt
  let targetRotSteps = 0;
  if (itemType === 'fridge' && random() < 0.55) {
    targetRotSteps = 3; // 90 deg horizontal!
  } else if (itemType === 'cheese' && leanDir > 0) {
    targetRotSteps = 0;
  } else if (random() < 0.14 && !isFirstStone && spec.id !== 'canoe') {
    targetRotSteps = random() < 0.5 ? 1 : 11; // slight playful 30 deg tilt
  }

  // Decide turn duration (snappy ~2.6s - 4.0s so humans never wait long!)
  const dropAt = 2.4 + random() * 1.4;
  const rotateAt = 0.7 + random() * 0.8;

  return {
    targetX,
    targetRotSteps,
    rotateAt,
    dropAt,
    rotated: false,
    wobblePhase: random() * Math.PI * 2,
  };
}

// Decide if a waiting bot will toss a helpful gift (or cheeky breeze) to a human builder.
export function planBotGift({ itemType, stress, random = Math.random }) {
  // ~45% chance a waiting bot tosses a gift during a turn
  if (random() > 0.45) return null;
  let kind = 'glue';
  if (itemType === 'canoe' || itemType === 'cake' || itemType === 'cheese') {
    kind = random() < 0.65 ? 'plank' : 'glue';
  } else if (itemType === 'cow' || stress > 0.55) {
    kind = random() < 0.7 ? 'glue' : 'plank';
  } else {
    const r = random();
    kind = r < 0.42 ? 'glue' : r < 0.76 ? 'plank' : 'gust';
  }
  return {
    kind,
    at: 1.5 + random() * 2.8,
    sent: false,
  };
}
