import Phaser from 'phaser';
import { RECEPTOR_COLORS } from './config';
import type { CellKind, ReceptorColor, ReceptorShape } from './types';

/**
 * Draws a crisp neon-vector geometric receptor shape centered at (cx, cy).
 * Used for both Antigen lock-sockets and Adaptive Defender receptor keys.
 */
export function drawReceptorShape(
  g: Phaser.GameObjects.Graphics,
  shape: ReceptorShape,
  color: ReceptorColor,
  cx: number,
  cy: number,
  radius: number,
  options?: {
    hollow?: boolean;
    alpha?: number;
    glow?: boolean;
    rotation?: number;
  }
): void {
  const palette = RECEPTOR_COLORS[color];
  const alpha = options?.alpha ?? 1;
  const hollow = options?.hollow ?? false;
  const glow = options?.glow ?? true;
  const rot = options?.rotation ?? 0;

  if (glow) {
    drawShapePath(g, shape, cx, cy, radius * 1.18, rot);
    g.lineStyle(Math.max(4, radius * 0.28), palette.hex, 0.22 * alpha);
    g.strokePath();
  }

  drawShapePath(g, shape, cx, cy, radius, rot);
  if (hollow) {
    g.fillStyle(palette.darkHex, 0.45 * alpha);
    g.fillPath();
    g.lineStyle(Math.max(2.5, radius * 0.14), palette.hex, alpha);
    g.strokePath();
  } else {
    g.fillStyle(palette.hex, 0.26 * alpha);
    g.fillPath();
    g.lineStyle(Math.max(2.5, radius * 0.14), palette.hex, alpha);
    g.strokePath();
    // Crisp bright inner core stroke for unmistakable neon-vector read
    if (shape !== 'crescent') {
      drawShapePath(g, shape, cx, cy, radius * 0.62, rot);
      g.lineStyle(Math.max(1.2, radius * 0.07), 0xffffff, 0.72 * alpha);
      g.strokePath();
    }
  }
}

function drawShapePath(
  g: Phaser.GameObjects.Graphics,
  shape: ReceptorShape,
  cx: number,
  cy: number,
  r: number,
  rot: number
): void {
  g.beginPath();
  if (shape === 'triangle') {
    for (let i = 0; i < 3; i++) {
      const a = rot - Math.PI / 2 + (i * Math.PI * 2) / 3;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  } else if (shape === 'hexagon') {
    for (let i = 0; i < 6; i++) {
      const a = rot + (i * Math.PI) / 3;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  } else if (shape === 'diamond') {
    const pts = [
      { x: 0, y: -r * 1.12 },
      { x: r * 0.85, y: 0 },
      { x: 0, y: r * 1.12 },
      { x: -r * 0.85, y: 0 },
    ];
    pts.forEach((p, idx) => {
      const rx = cx + p.x * Math.cos(rot) - p.y * Math.sin(rot);
      const ry = cy + p.x * Math.sin(rot) + p.y * Math.cos(rot);
      if (idx === 0) g.moveTo(rx, ry);
      else g.lineTo(rx, ry);
    });
    g.closePath();
  } else if (shape === 'crescent') {
    // Crisp vector crescent (10 outer arc points + 8 inner arc points)
    const outerSteps = 12;
    const startA = rot - Math.PI * 0.72;
    const endA = rot + Math.PI * 0.72;
    for (let i = 0; i <= outerSteps; i++) {
      const t = i / outerSteps;
      const a = startA + (endA - startA) * t;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    const innerSteps = 10;
    const offsetX = Math.cos(rot) * r * 0.42;
    const offsetY = Math.sin(rot) * r * 0.42;
    for (let i = innerSteps; i >= 0; i--) {
      const t = i / innerSteps;
      const a = startA + (endA - startA) * t;
      const x = cx + offsetX + Math.cos(a) * (r * 0.72);
      const y = cy + offsetY + Math.sin(a) * (r * 0.72);
      g.lineTo(x, y);
    }
    g.closePath();
  } else {
    // 5-point crisp star-notch
    const spikes = 5;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 === 0 ? r * 1.08 : r * 0.48;
      const a = rot - Math.PI / 2 + (i * Math.PI) / spikes;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  }
}

/**
 * Draws a Naive B-Cell or T-Cell carrying its shape-coded geometric receptor.
 */
export function drawImmuneCell(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  radius: number,
  kind: CellKind,
  shape: ReceptorShape,
  color: ReceptorColor,
  options?: {
    highlighted?: boolean;
    clogged?: boolean;
    pulse?: number;
    alpha?: number;
  }
): void {
  const palette = RECEPTOR_COLORS[color];
  const alpha = options?.alpha ?? 1;
  const pulse = options?.pulse ?? 0;
  const highlighted = options?.highlighted ?? false;
  const clogged = options?.clogged ?? false;

  // Outer selection halo
  if (highlighted) {
    g.lineStyle(3, 0xffffff, 0.9 * alpha);
    g.strokeCircle(cx, cy, radius * (1.24 + Math.sin(pulse * 6) * 0.04));
    g.lineStyle(6, palette.hex, 0.25 * alpha);
    g.strokeCircle(cx, cy, radius * 1.32);
  } else if (clogged) {
    g.lineStyle(2.5, 0xff9d00, (0.55 + 0.35 * Math.sin(pulse * 8)) * alpha);
    g.strokeCircle(cx, cy, radius * 1.18);
  }

  // Translucent cell body
  g.fillStyle(0x071b2a, 0.92 * alpha);
  g.fillCircle(cx, cy, radius);

  // Inner membrane ring (B-Cells have double cyan-tinted ring, T-Cells have dashed-feel double border)
  g.lineStyle(2.2, palette.hex, 0.85 * alpha);
  g.strokeCircle(cx, cy, radius);

  // Subtle biological receptor stem on right side (keyway cue)
  g.lineStyle(2.5, palette.hex, 0.9 * alpha);
  g.beginPath();
  g.moveTo(cx + radius * 0.82, cy - radius * 0.16);
  g.lineTo(cx + radius * 1.14, cy - radius * 0.28);
  g.moveTo(cx + radius * 0.82, cy + radius * 0.16);
  g.lineTo(cx + radius * 1.14, cy + radius * 0.28);
  g.strokePath();

  // Inner nucleus tint
  g.fillStyle(palette.darkHex, 0.55 * alpha);
  g.fillCircle(cx, cy, radius * 0.78);

  // Prominent geometric receptor in center
  drawReceptorShape(g, shape, color, cx, cy, radius * 0.54, {
    glow: true,
    alpha,
  });

  // Small B / T indicator dot on left edge
  const badgeColor = kind === 'B-Cell' ? 0x00f5ff : 0xffd147;
  g.fillStyle(badgeColor, 0.95 * alpha);
  g.fillCircle(cx - radius * 0.82, cy, Math.max(3.5, radius * 0.16));
}

/**
 * Draws a stylized neon-vector Pathogen Blueprint with spiky capsid corona and hollow lock socket.
 */
export function drawAntigenBlueprint(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  radius: number,
  shape: ReceptorShape,
  color: ReceptorColor,
  timeSec: number,
  dangerRatio: number
): void {
  const palette = RECEPTOR_COLORS[color];
  const spikes = 12;
  const spin = timeSec * 0.45;

  // Danger aura if breach timer is getting tight
  if (dangerRatio > 0.65) {
    const blink = 0.22 + 0.22 * Math.sin(timeSec * 12);
    g.fillStyle(0xff3b5c, blink);
    g.fillCircle(cx, cy, radius * 1.25);
  }

  // Outer spiky pathogen capsid
  g.lineStyle(2, palette.hex, 0.55);
  for (let i = 0; i < spikes; i++) {
    const a = spin + (i * Math.PI * 2) / spikes;
    const x1 = cx + Math.cos(a) * (radius * 0.86);
    const y1 = cy + Math.sin(a) * (radius * 0.86);
    const x2 = cx + Math.cos(a) * (radius * 1.12);
    const y2 = cy + Math.sin(a) * (radius * 1.12);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.strokePath();
    g.fillStyle(palette.hex, 0.85);
    g.fillCircle(x2, y2, Math.max(2.5, radius * 0.065));
  }

  // Dark blueprint core plate
  g.fillStyle(0x05121d, 0.95);
  g.fillCircle(cx, cy, radius * 0.88);
  g.lineStyle(2.5, palette.hex, 0.85);
  g.strokeCircle(cx, cy, radius * 0.88);

  // Hollow lock-and-key receptor socket in the center
  drawReceptorShape(g, shape, color, cx, cy, radius * 0.54, {
    hollow: true,
    glow: true,
  });
}

/**
 * Draws the Helper T-Cell co-stimulator drone (Step 2 verification unit).
 */
export function drawHelperTCell(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  radius: number,
  active: boolean,
  timeSec: number
): void {
  const glowColor = active ? 0x4cff88 : 0x3b6c85;
  const pulse = active ? 1 + 0.08 * Math.sin(timeSec * 9) : 1;

  if (active) {
    g.lineStyle(5, 0x4cff88, 0.25);
    g.strokeCircle(cx, cy, radius * 1.28 * pulse);
  }

  g.fillStyle(0x082233, 0.95);
  g.fillCircle(cx, cy, radius * pulse);
  g.lineStyle(2.5, glowColor, active ? 1 : 0.65);
  g.strokeCircle(cx, cy, radius * pulse);

  // Inner hexagon emblem
  drawShapePath(g, 'hexagon', cx, cy, radius * 0.52 * pulse, timeSec * 0.6);
  g.lineStyle(1.8, active ? 0xffffff : 0x6ba6bf, active ? 0.9 : 0.5);
  g.strokePath();

  // Co-stimulation downward prong
  g.lineStyle(2.5, glowColor, active ? 1 : 0.5);
  g.beginPath();
  g.moveTo(cx - radius * 0.28, cy + radius * 0.88);
  g.lineTo(cx, cy + radius * 1.28);
  g.lineTo(cx + radius * 0.28, cy + radius * 0.88);
  g.strokePath();
}
