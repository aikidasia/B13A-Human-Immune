export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LaneLayout {
  index: number;
  track: Rect;
  divertBtn: Rect;
  centerY: number;
  spawnX: number;
  gateX: number;
  cellRadius: number;
}

export interface GameLayout {
  w: number;
  h: number;
  compact: boolean;
  pad: number;
  hud: Rect;
  scanner: Rect;
  scannerCenterX: number;
  scannerCenterY: number;
  scannerRadius: number;
  breachBar: Rect;
  nextBox: Rect;
  lanesArea: Rect;
  lanes: LaneLayout[];
  gate: Rect;
  chamberCenterX: number;
  chamberCenterY: number;
  chamberRadius: number;
  helperStartY: number;
  helperDockedY: number;
  btnCoStim: Rect;
  btnAbort: Rect;
  btnZap: Rect;
  btnMute: Rect;
  btnPause: Rect;
}

export function computeLayout(w: number, h: number): GameLayout {
  const safeW = Math.max(360, w);
  const safeH = Math.max(320, h);
  const compact = safeH < 460 || safeW < 900;
  const pad = compact ? 10 : 16;
  const hudH = compact ? 42 : 54;
  const gap = compact ? 8 : 14;

  const hud: Rect = {
    x: pad,
    y: pad,
    w: safeW - pad * 2,
    h: hudH,
  };

  const btnSize = compact ? 34 : 40;
  const btnPause: Rect = {
    x: hud.x + hud.w - btnSize - 4,
    y: hud.y + (hud.h - btnSize) / 2,
    w: btnSize,
    h: btnSize,
  };
  const btnMute: Rect = {
    x: btnPause.x - btnSize - 6,
    y: btnPause.y,
    w: btnSize,
    h: btnSize,
  };

  const mainY = hud.y + hud.h + gap;
  const mainH = Math.max(220, safeH - mainY - pad);
  const mainW = safeW - pad * 2;

  const scannerW = Math.round(Math.max(165, Math.min(265, mainW * 0.235)));
  const gateW = Math.round(Math.max(185, Math.min(285, mainW * 0.255)));
  const lanesW = Math.max(180, mainW - scannerW - gateW - gap * 2);

  const scanner: Rect = { x: pad, y: mainY, w: scannerW, h: mainH };
  const lanesArea: Rect = { x: scanner.x + scanner.w + gap, y: mainY, w: lanesW, h: mainH };
  const gate: Rect = { x: lanesArea.x + lanesArea.w + gap, y: mainY, w: gateW, h: mainH };

  // Scanner internals
  const scannerHeaderH = compact ? 24 : 34;
  const nextBoxH = compact ? 52 : 76;
  const breachH = compact ? 22 : 30;
  const nextBox: Rect = {
    x: scanner.x + 10,
    y: scanner.y + scanner.h - nextBoxH - 10,
    w: scanner.w - 20,
    h: nextBoxH,
  };
  const breachBar: Rect = {
    x: scanner.x + 12,
    y: nextBox.y - breachH - 10,
    w: scanner.w - 24,
    h: compact ? 10 : 14,
  };
  const blueprintSpaceTop = scanner.y + scannerHeaderH;
  const blueprintSpaceBottom = breachBar.y - (compact ? 24 : 34);
  const blueprintSpaceH = Math.max(70, blueprintSpaceBottom - blueprintSpaceTop);
  const scannerCenterX = scanner.x + scanner.w / 2;
  const scannerCenterY = blueprintSpaceTop + blueprintSpaceH * 0.5;
  const scannerRadius = Math.max(26, Math.min(scanner.w * 0.31, blueprintSpaceH * 0.42));

  // 3 Conveyor Lanes
  const laneHeaderH = compact ? 22 : 30;
  const laneGap = compact ? 8 : 12;
  const usableLaneH = mainH - laneHeaderH - laneGap * 2;
  const singleLaneH = Math.max(54, Math.floor(usableLaneH / 3));
  const divertW = Math.max(46, Math.min(64, Math.round(lanesW * 0.14)));

  const lanes: LaneLayout[] = [];
  for (let i = 0; i < 3; i++) {
    const ly = lanesArea.y + laneHeaderH + i * (singleLaneH + laneGap);
    const trackW = lanesArea.w - divertW - 6;
    const track: Rect = { x: lanesArea.x, y: ly, w: trackW, h: singleLaneH };
    const divertBtn: Rect = {
      x: track.x + track.w + 6,
      y: ly,
      w: divertW,
      h: singleLaneH,
    };
    const cellRadius = Math.max(18, Math.min(31, singleLaneH * 0.34));
    lanes.push({
      index: i,
      track,
      divertBtn,
      centerY: ly + singleLaneH / 2,
      spawnX: track.x + cellRadius + 6,
      gateX: track.x + track.w - cellRadius - 10,
      cellRadius,
    });
  }

  // Right Activation Gate internals
  const gatePad = compact ? 8 : 12;
  const btnGap = compact ? 6 : 8;
  const btnH = compact ? Math.max(34, Math.floor(mainH * 0.145)) : Math.max(44, Math.floor(mainH * 0.115));

  const btnZap: Rect = {
    x: gate.x + gatePad,
    y: gate.y + gate.h - gatePad - btnH,
    w: gate.w - gatePad * 2,
    h: btnH,
  };
  const btnAbort: Rect = {
    x: gate.x + gatePad,
    y: btnZap.y - btnGap - btnH,
    w: gate.w - gatePad * 2,
    h: btnH,
  };
  const btnCoStim: Rect = {
    x: gate.x + gatePad,
    y: btnAbort.y - btnGap - btnH,
    w: gate.w - gatePad * 2,
    h: btnH,
  };

  const gateHeaderH = compact ? 24 : 32;
  const chamberTop = gate.y + gateHeaderH + (compact ? 14 : 20);
  const chamberBottom = btnCoStim.y - (compact ? 18 : 26);
  const chamberH = Math.max(70, chamberBottom - chamberTop);
  const chamberCenterX = gate.x + gate.w / 2;
  const chamberCenterY = chamberTop + chamberH * 0.60;
  const chamberRadius = Math.max(22, Math.min(gate.w * 0.24, chamberH * 0.33));
  const helperStartY = chamberTop + Math.max(16, chamberH * 0.16);
  const helperDockedY = chamberCenterY - chamberRadius * 1.18;

  return {
    w: safeW,
    h: safeH,
    compact,
    pad,
    hud,
    scanner,
    scannerCenterX,
    scannerCenterY,
    scannerRadius,
    breachBar,
    nextBox,
    lanesArea,
    lanes,
    gate,
    chamberCenterX,
    chamberCenterY,
    chamberRadius,
    helperStartY,
    helperDockedY,
    btnCoStim,
    btnAbort,
    btnZap,
    btnMute,
    btnPause,
  };
}

export function pointInRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
