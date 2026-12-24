import { CurrentZone } from './types';
import { WORLD_HEIGHT, WORLD_WIDTH } from './levels';

export const PHAGE_GRAVITY = 135; // gentle micro-environment buoyancy/gravity
export const PHAGE_DRAG = 0.08; // slight fluid drag
export const MIN_LAUNCH_SPEED = 420;
export const MAX_LAUNCH_SPEED = 960;

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Computes combined acceleration (px/s^2) from all bloodstream current zones at (x, y).
 * Used identically by both the live trajectory preview arc and active phages in flight.
 */
export function sampleCurrentForce(x: number, y: number, currents: CurrentZone[]): Vec2 {
  let ax = 0;
  let ay = PHAGE_GRAVITY;

  for (let i = 0; i < currents.length; i++) {
    const c = currents[i];
    if (c.kind === 'stream') {
      const halfW = c.width * 0.5;
      const halfH = c.height * 0.5;
      const dx = Math.abs(x - c.x);
      const dy = Math.abs(y - c.y);
      if (dx <= halfW && dy <= halfH) {
        // Smooth edge feathering over outer 18% of zone for organic feel
        const fx = dx > halfW * 0.82 ? Math.max(0, 1 - (dx - halfW * 0.82) / (halfW * 0.18)) : 1;
        const fy = dy > halfH * 0.82 ? Math.max(0, 1 - (dy - halfH * 0.82) / (halfH * 0.18)) : 1;
        const weight = fx * fy;
        ax += c.ax * weight;
        ay += c.ay * weight;
      }
    } else {
      const dx = x - c.x;
      const dy = y - c.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < c.radius * c.radius && distSq > 4) {
        const dist = Math.sqrt(distSq);
        const norm = 1 - dist / c.radius;
        const weight = 0.35 + 0.65 * norm;
        // Tangent unit vector (clockwise when swirl > 0)
        const tx = -dy / dist;
        const ty = dx / dist;
        ax += tx * c.swirl * weight - (dx / dist) * c.pull * weight;
        ay += ty * c.swirl * weight - (dy / dist) * c.pull * weight;
      }
    }
  }

  return { x: ax, y: ay };
}

/**
 * Integrates one fixed physics step for a phage particle.
 */
export function stepPhageKinematics(
  pos: Vec2,
  vel: Vec2,
  dt: number,
  currents: CurrentZone[],
): boolean {
  const force = sampleCurrentForce(pos.x, pos.y, currents);
  const damping = Math.max(0, 1 - PHAGE_DRAG * dt);
  vel.x = (vel.x + force.x * dt) * damping;
  vel.y = (vel.y + force.y * dt) * damping;
  pos.x += vel.x * dt;
  pos.y += vel.y * dt;

  let bounced = false;
  const pad = 26;
  if (pos.y < pad) {
    pos.y = pad;
    vel.y = Math.abs(vel.y) * 0.78;
    bounced = true;
  } else if (pos.y > WORLD_HEIGHT - pad) {
    pos.y = WORLD_HEIGHT - pad;
    vel.y = -Math.abs(vel.y) * 0.78;
    bounced = true;
  }
  if (pos.x > WORLD_WIDTH - pad) {
    pos.x = WORLD_WIDTH - pad;
    vel.x = -Math.abs(vel.x) * 0.76;
    bounced = true;
  } else if (pos.x < pad) {
    pos.x = pad;
    vel.x = Math.abs(vel.x) * 0.76;
    bounced = true;
  }
  return bounced;
}

/**
 * Simulates a dotted preview arc matching actual phage kinematics and healthy-cell bounces.
 */
export function simulateTrajectory(
  startX: number,
  startY: number,
  vx: number,
  vy: number,
  currents: CurrentZone[],
  healthyCells: { x: number; y: number; radius: number }[] = [],
  steps = 44,
  stepDt = 0.036,
): Vec2[] {
  const pts: Vec2[] = [];
  const pos = { x: startX, y: startY };
  const vel = { x: vx, y: vy };

  for (let i = 0; i < steps; i++) {
    stepPhageKinematics(pos, vel, stepDt, currents);
    for (let c = 0; c < healthyCells.length; c++) {
      const cell = healthyCells[c];
      const dx = pos.x - cell.x;
      const dy = pos.y - cell.y;
      const minDist = cell.radius + 20;
      const distSq = dx * dx + dy * dy;
      if (distSq < minDist * minDist && distSq > 0.01) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        pos.x = cell.x + nx * (minDist + 2);
        pos.y = cell.y + ny * (minDist + 2);
        const dot = vel.x * nx + vel.y * ny;
        if (dot < 0) {
          vel.x = (vel.x - 2 * dot * nx) * 0.92;
          vel.y = (vel.y - 2 * dot * ny) * 0.92;
        }
      }
    }
    pts.push({ x: pos.x, y: pos.y });
  }
  return pts;
}
