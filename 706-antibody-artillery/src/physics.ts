import type { ArenaBounds } from './types';

export const PROJECTILE_GRAVITY = 380;
export const STANDARD_LAUNCH_SPEED = 760;
export const SPECIAL_LAUNCH_SPEED = 940;
export const MAX_WALL_BOUNCES = 2;

export interface TrajectoryPoint {
  x: number;
  y: number;
  bounced: boolean;
}

export interface WasteObstacleCircle {
  x: number;
  y: number;
  radius: number;
}

/**
 * Computes playable arena bounds inside the viewport so the microscope membrane
 * walls frame the ricochet playfield cleanly across desktop, editor pane, and mobile.
 */
export function computeArenaBounds(viewWidth: number, viewHeight: number): ArenaBounds {
  const sideMargin = Math.max(24, Math.min(viewWidth * 0.085, 110));
  const topMargin = Math.max(58, Math.min(viewHeight * 0.1, 78));
  const bottomMargin = Math.max(24, Math.min(viewHeight * 0.05, 42));

  const left = sideMargin;
  const right = viewWidth - sideMargin;
  const top = topMargin;
  const bottom = viewHeight - bottomMargin;
  const cannonX = viewWidth * 0.5;
  const cannonY = bottom - Math.max(26, Math.min(viewHeight * 0.06, 44));

  return {
    left,
    right,
    top,
    bottom,
    width: Math.max(200, right - left),
    height: Math.max(200, bottom - top),
    cannonX,
    cannonY,
  };
}

/**
 * Clamps the cannon aim angle to an upper hemisphere arc so shots always
 * launch upward into the micro-battlefield.
 */
export function clampAimAngle(angleRad: number): number {
  const minAngle = -Math.PI + 0.18; // nearly left-horizontal
  const maxAngle = -0.18;           // nearly right-horizontal
  return Math.max(minAngle, Math.min(maxAngle, angleRad));
}

/**
 * Simulates the exact same physics trajectory (gravity + elastic membrane wall bounces)
 * used by live antibody projectiles, stopping if it hits cellular waste or exceeds steps.
 */
export function simulateTrajectory(
  startX: number,
  startY: number,
  angleRad: number,
  speed: number,
  bounds: ArenaBounds,
  wastes: WasteObstacleCircle[],
  maxSteps = 44,
  stepDt = 0.025,
): TrajectoryPoint[] {
  const points: TrajectoryPoint[] = [];
  let x = startX;
  let y = startY;
  let vx = Math.cos(angleRad) * speed;
  let vy = Math.sin(angleRad) * speed;
  let bounces = 0;

  for (let i = 0; i < maxSteps; i++) {
    vy += PROJECTILE_GRAVITY * stepDt;
    x += vx * stepDt;
    y += vy * stepDt;

    let bounced = false;
    if (x < bounds.left + 10) {
      x = bounds.left + 10;
      vx = Math.abs(vx) * 0.94;
      bounces++;
      bounced = true;
    } else if (x > bounds.right - 10) {
      x = bounds.right - 10;
      vx = -Math.abs(vx) * 0.94;
      bounces++;
      bounced = true;
    }

    if (y < bounds.top + 10) {
      y = bounds.top + 10;
      vy = Math.abs(vy) * 0.92;
      bounces++;
      bounced = true;
    }

    points.push({ x, y, bounced });

    if (bounces > MAX_WALL_BOUNCES || y > bounds.bottom + 10) {
      break;
    }

    // Stop preview if it strikes a floating cellular waste blob
    let hitWaste = false;
    for (const w of wastes) {
      const dx = x - w.x;
      const dy = y - w.y;
      if (dx * dx + dy * dy <= (w.radius + 6) * (w.radius + 6)) {
        hitWaste = true;
        break;
      }
    }
    if (hitWaste) break;
  }

  return points;
}

/**
 * Returns true if a standard antibody hits the lower golden mutated-spike armor arc
 * of a mutated virus. Shots arriving from above/sides bypass the shield.
 */
export function isMutantShieldDeflect(
  projX: number,
  projY: number,
  virusX: number,
  virusY: number,
): boolean {
  const angleFromVirus = Math.atan2(projY - virusY, projX - virusX);
  // Lower hemisphere in screen coordinates is +PI/2 (downward).
  // Shield covers roughly [0.35 rad .. PI - 0.35 rad] (~140 degree lower arc).
  return angleFromVirus > 0.35 && angleFromVirus < Math.PI - 0.35;
}
