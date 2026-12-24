import Phaser from 'phaser';
import { ALL_BLOOD_TYPES, BLOOD_PROFILES } from './bloodLogic';
import type { BloodType } from './types';

export function badgeTextureKey(type: BloodType): string {
  return `badge_${type}`;
}

/**
 * Generates crisp 256x256 power-of-two CanvasTextures for all 8 ABO + Rh
 * blood-type badges featuring bold geometric sugar-flag tokens:
 *   - A antigen: Crimson Triangle (▲)
 *   - B antigen: Clinical Teal Diamond (◆)
 *   - O (no ABO): Clean White/Silver Ring (○)
 *   - Rh+: Gold Plus (+) pill
 *   - Rh-: Ice-Blue Minus (−) pill
 */
export function ensureBloodBadgeTextures(scene: Phaser.Scene): void {
  for (const bloodType of ALL_BLOOD_TYPES) {
    const key = badgeTextureKey(bloodType);
    if (scene.textures.exists(key)) continue;

    const size = 256;
    const canvasTex = scene.textures.createCanvas(key, size, size);
    if (!canvasTex) continue;
    const ctx = canvasTex.getContext();
    const profile = BLOOD_PROFILES[bloodType];

    ctx.clearRect(0, 0, size, size);

    // Outer rounded medical card plate
    const pad = 12;
    const r = 28;
    const w = size - pad * 2;
    const h = size - pad * 2;

    roundRectPath(ctx, pad, pad, w, h, r);
    ctx.fillStyle = '#0e1b29';
    ctx.fill();

    // Accent border
    ctx.lineWidth = 10;
    ctx.strokeStyle = profile.accentHex;
    ctx.stroke();

    // Inner subtle highlight frame
    roundRectPath(ctx, pad + 8, pad + 8, w - 16, h - 16, r - 6);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.stroke();

    // Top row: Bold Blood Type Text (e.g. "A+", "O−", "AB+")
    const displayLabel = bloodType.replace('-', '−');
    ctx.font = '700 84px "ChakraPetch", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(displayLabel, size * 0.5, 86);

    // Divider line
    ctx.beginPath();
    ctx.moveTo(36, 138);
    ctx.lineTo(size - 36, 138);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(180, 210, 232, 0.25)';
    ctx.stroke();

    // Bottom row: Geometric Sugar-Flag Tokens + Rh Badge
    const iconY = 186;

    // ABO sugar-flag icon(s) on the left-center
    if (profile.hasA && profile.hasB) {
      // AB: Crimson Triangle + Teal Diamond side by side
      drawTriangleFlag(ctx, 68, iconY, 26, '#ff4d6d');
      drawDiamondFlag(ctx, 122, iconY, 25, '#2ec4b6');
    } else if (profile.hasA) {
      // A: Crimson Triangle
      drawTriangleFlag(ctx, 94, iconY, 30, '#ff4d6d');
    } else if (profile.hasB) {
      // B: Teal Diamond
      drawDiamondFlag(ctx, 94, iconY, 29, '#2ec4b6');
    } else {
      // O: Clean open ring (bare red cell — no A/B flags)
      drawOpenRing(ctx, 94, iconY, 24, '#e2eef8');
    }

    // Rh factor badge on the right
    drawRhBadge(ctx, 184, iconY, 28, profile.hasRh);

    canvasTex.refresh();
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTriangleFlag(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius * 0.96, cy + radius * 0.82);
  ctx.lineTo(cx - radius * 0.96, cy + radius * 0.82);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
}

function drawDiamondFlag(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius, cy);
  ctx.lineTo(cx, cy + radius);
  ctx.lineTo(cx - radius, cy);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
}

function drawOpenRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
): void {
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(226, 238, 248, 0.15)';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawRhBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  isPositive: boolean,
): void {
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = isPositive ? '#ffb703' : '#1e3a52';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = isPositive ? '#fff3c4' : '#7bdff2';
  ctx.stroke();

  ctx.strokeStyle = isPositive ? '#0b1622' : '#9be8f8';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';

  // Horizontal bar
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy);
  ctx.lineTo(cx + 12, cy);
  ctx.stroke();

  // Vertical bar for '+'
  if (isPositive) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx, cy + 12);
    ctx.stroke();
  }
}
