import Phaser from 'phaser';
import type { CellType, HealthyShape, ViralShape } from './types';

export interface MhcWindowDrawParams {
  g: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  radius: number;
  cellType: CellType;
  healthyShape: HealthyShape;
  viralShape: ViralShape;
  showingViral: boolean; // For mutated cells cycling between self and viral
  mutationFlash: number; // 0..1 brief magenta flicker when mutating
  scanProgress: number; // 0..1
  focused: boolean;
  beamBlocked: boolean;
  patienceRatio: number; // 1 -> 0 remaining time
  timeSec: number;
}

/**
 * Draws the cell's patience ring, focus reticle, recessed MHC-I "shop window",
 * and the high-contrast peptide silhouette (or shuttered blackout plate).
 */
export function drawCellMhcWindow(p: MhcWindowDrawParams): void {
  const {
    g,
    x,
    y,
    radius,
    cellType,
    healthyShape,
    viralShape,
    showingViral,
    mutationFlash,
    scanProgress,
    focused,
    beamBlocked,
    patienceRatio,
    timeSec,
  } = p;

  // 1. Patience countdown arc around outer membrane
  const ringR = radius + 6;
  const clampedPatience = Phaser.Math.Clamp(patienceRatio, 0, 1);
  const patienceColor =
    clampedPatience > 0.45 ? 0x00f0ff : clampedPatience > 0.22 ? 0xfbbf24 : 0xff3b7f;

  g.lineStyle(3, 0x0d263d, 0.7);
  g.strokeCircle(x, y, ringR);

  if (clampedPatience > 0.01) {
    g.lineStyle(3.5, patienceColor, 0.92);
    g.beginPath();
    g.arc(
      x,
      y,
      ringR,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * clampedPatience,
      false,
    );
    g.strokePath();
  }

  // 2. Focus targeting brackets
  if (focused) {
    const pulse = 1 + Math.sin(timeSec * 8) * 0.04;
    const br = (radius + 14) * pulse;
    const cornerLen = 14;
    const bracketColor = beamBlocked ? 0xfbbf24 : 0x00f0ff;
    g.lineStyle(3, bracketColor, 0.95);

    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (const [cx, cy] of corners) {
      const px = x + cx * br * 0.85;
      const py = y + cy * br * 0.85;
      g.beginPath();
      g.moveTo(px - cx * cornerLen, py);
      g.lineTo(px, py);
      g.lineTo(px, py - cy * cornerLen);
      g.strokePath();
    }
  }

  // 3. Recessed MHC-I Shop Window (rounded rectangular viewport centered on cell)
  const winW = radius * 1.16;
  const winH = radius * 0.84;
  const wx = x - winW / 2;
  const wy = y - winH / 2;

  // Window backing plate
  g.fillStyle(0x040b14, 0.92);
  g.fillRoundedRect(wx, wy, winW, winH, 8);

  // Frame border color
  let frameColor = focused ? 0x00f0ff : 0x2c6e8a;
  if (mutationFlash > 0.05) {
    frameColor = 0xff3b7f;
  } else if (cellType === 'hidden' && scanProgress > 0.25) {
    frameColor = 0xa855f7;
  }
  g.lineStyle(focused ? 2.5 : 1.8, frameColor, 0.95);
  g.strokeRoundedRect(wx, wy, winW, winH, 8);

  // Subtle top "MHC-I" header bar inside window
  g.fillStyle(frameColor, 0.16);
  g.fillRect(wx + 2, wy + 2, winW - 4, 8);

  // Determine visibility clarity based on scan progress & waste blockage
  const isRevealed = scanProgress >= 0.28 && !(focused && beamBlocked);
  const clarity = isRevealed ? Phaser.Math.Clamp((scanProgress - 0.15) / 0.65, 0.35, 1) : 0.18;

  // 4. Draw MHC-I Content
  const cy = y + 3;
  const shapeR = Math.min(winW, winH) * 0.29;

  if (cellType === 'hidden') {
    // Shuttered / Missing MHC-I Window
    drawHiddenShutter(g, wx, wy, winW, winH, clarity, timeSec);
  } else if (showingViral) {
    drawViralPeptide(g, x, cy, shapeR, viralShape, clarity, timeSec);
  } else {
    drawHealthyPeptide(g, x, cy, shapeR, healthyShape, clarity, timeSec);
  }

  // 5. Frosted veil when unscanned or static interference when beam blocked
  if (!isRevealed) {
    if (focused && beamBlocked) {
      // Amber static interference bars
      g.fillStyle(0x1f1407, 0.78);
      g.fillRoundedRect(wx + 2, wy + 2, winW - 4, winH - 4, 6);
      g.lineStyle(2, 0xfbbf24, 0.75);
      for (let i = 0; i < 4; i++) {
        const ly = wy + 12 + ((i * 11 + Math.floor(timeSec * 36)) % (winH - 18));
        g.beginPath();
        g.moveTo(wx + 6, ly);
        g.lineTo(wx + winW - 6, ly);
        g.strokePath();
      }
    } else {
      // Unscanned frosted cyan tint
      g.fillStyle(0x0b2238, 0.68);
      g.fillRoundedRect(wx + 2, wy + 2, winW - 4, winH - 4, 6);
      // Center scan reticle icon
      g.lineStyle(1.5, 0x00f0ff, 0.45);
      g.strokeCircle(x, cy, shapeR * 0.75);
    }
  } else if (focused && scanProgress < 1) {
    // Active horizontal scanline sweep
    const sweepY = wy + 6 + (winH - 12) * ((timeSec * 2.6) % 1);
    g.lineStyle(2, 0x00f0ff, 0.85);
    g.beginPath();
    g.moveTo(wx + 4, sweepY);
    g.lineTo(wx + winW - 4, sweepY);
    g.strokePath();
  }

  // Mutation flicker warning halo
  if (mutationFlash > 0.02 && isRevealed) {
    g.lineStyle(2.5, 0xff3b7f, mutationFlash * 0.9);
    g.strokeRoundedRect(wx - 3, wy - 3, winW + 6, winH + 6, 10);
  }
}

function drawHiddenShutter(
  g: Phaser.GameObjects.Graphics,
  wx: number,
  wy: number,
  winW: number,
  winH: number,
  clarity: number,
  timeSec: number,
): void {
  // Dark shutter slats
  g.fillStyle(0x131626, 0.95);
  g.fillRoundedRect(wx + 3, wy + 10, winW - 6, winH - 13, 5);

  g.lineStyle(2, 0x4b3b6e, 0.65 * clarity + 0.2);
  const step = 10;
  for (let sy = wy + 14; sy < wy + winH - 6; sy += step) {
    g.beginPath();
    g.moveTo(wx + 6, sy);
    g.lineTo(wx + winW - 6, sy);
    g.strokePath();
  }

  // Pulsing violet "NO MHC-I" crossed-out circle
  const cx = wx + winW / 2;
  const cy = wy + winH / 2 + 3;
  const r = Math.min(winW, winH) * 0.24;
  const alpha = (0.65 + 0.35 * Math.sin(timeSec * 5)) * clarity;
  g.lineStyle(2.8, 0xc084fc, alpha);
  g.strokeCircle(cx, cy, r);
  g.beginPath();
  g.moveTo(cx - r * 0.72, cy - r * 0.72);
  g.lineTo(cx + r * 0.72, cy + r * 0.72);
  g.strokePath();
}

function drawHealthyPeptide(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  shape: HealthyShape,
  clarity: number,
  timeSec: number,
): void {
  const pulse = 1 + Math.sin(timeSec * 3.2) * 0.04;
  const rr = r * pulse;

  // Soft warm glow
  g.fillStyle(0x10b981, 0.2 * clarity);
  g.fillCircle(x, y, rr * 1.25);

  g.fillStyle(0x34d399, 0.88 * clarity);
  g.lineStyle(2.2, 0xfbbf24, 0.95 * clarity);

  if (shape === 'hex') {
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fillPath();
    g.strokePath();
  } else if (shape === 'diamond') {
    g.beginPath();
    g.moveTo(x, y - rr * 1.05);
    g.lineTo(x + rr * 1.05, y);
    g.lineTo(x, y + rr * 1.05);
    g.lineTo(x - rr * 1.05, y);
    g.closePath();
    g.fillPath();
    g.strokePath();
  } else {
    g.fillCircle(x, y, rr * 0.92);
    g.strokeCircle(x, y, rr * 0.92);
  }

  // Calm amber inner core dot
  g.fillStyle(0xfef08a, 0.95 * clarity);
  g.fillCircle(x, y, rr * 0.3);
}

function drawViralPeptide(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  shape: ViralShape,
  clarity: number,
  timeSec: number,
): void {
  // Subtle erratic jitter for viral danger feel
  const jx = Math.sin(timeSec * 28) * 1.1;
  const jy = Math.cos(timeSec * 23) * 1.1;
  const cx = x + jx;
  const cy = y + jy;

  // Sharp coral/magenta aura
  g.fillStyle(0xff3b7f, 0.25 * clarity);
  g.fillCircle(cx, cy, r * 1.3);

  g.fillStyle(0xff3b7f, 0.92 * clarity);
  g.lineStyle(2.2, 0xff94b8, 0.98 * clarity);

  if (shape === 'spike') {
    // 5-point sharp asymmetric viral star
    g.beginPath();
    const pts = 10;
    for (let i = 0; i < pts; i++) {
      const a = (Math.PI * 2 * i) / pts - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 1.22 : r * 0.42;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fillPath();
    g.strokePath();
  } else if (shape === 'fork') {
    // Sharp forked viral shard
    g.beginPath();
    g.moveTo(cx - r * 1.05, cy - r * 0.85);
    g.lineTo(cx, cy - r * 0.2);
    g.lineTo(cx + r * 1.05, cy - r * 0.85);
    g.lineTo(cx + r * 0.42, cy + r * 0.15);
    g.lineTo(cx + r * 0.95, cy + r * 0.95);
    g.lineTo(cx, cy + r * 0.45);
    g.lineTo(cx - r * 0.95, cy + r * 0.95);
    g.lineTo(cx - r * 0.42, cy + r * 0.15);
    g.closePath();
    g.fillPath();
    g.strokePath();
  } else {
    // Jagged zigzag bolt
    g.beginPath();
    g.moveTo(cx - r * 1.1, cy - r * 0.45);
    g.lineTo(cx - r * 0.2, cy - r * 0.95);
    g.lineTo(cx + r * 0.1, cy - r * 0.15);
    g.lineTo(cx + r * 1.1, cy - r * 0.55);
    g.lineTo(cx + r * 0.25, cy + r * 0.95);
    g.lineTo(cx - r * 0.05, cy + r * 0.2);
    g.lineTo(cx - r * 1.05, cy + r * 0.65);
    g.closePath();
    g.fillPath();
    g.strokePath();
  }

  // Dark menacing core dot
  g.fillStyle(0x2a0518, 0.95 * clarity);
  g.fillCircle(cx, cy, r * 0.22);
}

/**
 * Draws the Killer T-Cell Scanner Emitter beam from (ex, ey) to (tx, ty).
 */
export function drawScannerBeam(
  g: Phaser.GameObjects.Graphics,
  ex: number,
  ey: number,
  tx: number,
  ty: number,
  blocked: boolean,
  lockedDown: boolean,
  timeSec: number,
): void {
  // Emitter hub at bottom center
  const hubColor = lockedDown ? 0xff3358 : blocked ? 0xfbbf24 : 0x00f0ff;
  g.fillStyle(0x07182b, 0.95);
  g.fillCircle(ex, ey, 16);
  g.lineStyle(3, hubColor, 0.95);
  g.strokeCircle(ex, ey, 16);
  g.fillStyle(hubColor, 0.85);
  g.fillCircle(ex, ey, 6);

  if (lockedDown) {
    // Pulsing crimson lockdown ring around emitter
    const r = 24 + Math.sin(timeSec * 14) * 4;
    g.lineStyle(3, 0xff3358, 0.85);
    g.strokeCircle(ex, ey, r);
    return;
  }

  // Outer translucent scanner cone
  const angle = Math.atan2(ty - ey, tx - ex);
  const perpX = -Math.sin(angle);
  const perpY = Math.cos(angle);
  const endSpread = blocked ? 10 : 28;

  g.fillStyle(hubColor, blocked ? 0.16 : 0.13);
  g.beginPath();
  g.moveTo(ex + perpX * 5, ey + perpY * 5);
  g.lineTo(tx + perpX * endSpread, ty + perpY * endSpread);
  g.lineTo(tx - perpX * endSpread, ty - perpY * endSpread);
  g.lineTo(ex - perpX * 5, ey - perpY * 5);
  g.closePath();
  g.fillPath();

  // Crisp center laser line
  g.lineStyle(blocked ? 3 : 2.5, hubColor, 0.92);
  g.beginPath();
  g.moveTo(ex, ey);
  g.lineTo(tx, ty);
  g.strokePath();

  // If blocked by waste, draw crisp impact sparks at hit point
  if (blocked) {
    g.lineStyle(2.5, 0xfbbf24, 0.95);
    for (let i = 0; i < 6; i++) {
      const a = timeSec * 12 + (i * Math.PI * 2) / 6;
      const len = 8 + (i % 2) * 7;
      g.beginPath();
      g.moveTo(tx + Math.cos(a) * 4, ty + Math.sin(a) * 4);
      g.lineTo(tx + Math.cos(a) * (4 + len), ty + Math.sin(a) * (4 + len));
      g.strokePath();
    }
  }
}
