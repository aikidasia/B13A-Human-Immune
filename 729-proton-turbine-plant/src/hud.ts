import type { PlantSnapshot } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

export class PlantHud {
  private readonly topHud = document.getElementById('top-hud')!;
  private readonly bottomStrip = document.getElementById('bottom-strip')!;
  private readonly titleOverlay = document.getElementById('title-overlay')!;
  private readonly pauseOverlay = document.getElementById('pause-overlay')!;
  private readonly gameoverOverlay = document.getElementById('gameover-overlay')!;

  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  private readonly btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
  private readonly btnPauseRestart = document.getElementById('btn-pause-restart') as HTMLButtonElement;
  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private readonly btnPause = document.getElementById('btn-pause') as HTMLButtonElement;

  private readonly elShift = document.getElementById('hud-shift')!;
  private readonly elScore = document.getElementById('hud-score')!;
  private readonly elGrade = document.getElementById('hud-grade')!;
  private readonly elWaveName = document.getElementById('hud-wave-name')!;
  private readonly elAtpNum = document.getElementById('hud-atp-num')!;
  private readonly elReqNum = document.getElementById('hud-req-num')!;
  private readonly elIntVal = document.getElementById('hud-int-val')!;
  private readonly elIntBar = document.getElementById('hud-int-bar') as HTMLDivElement;
  private readonly elPrsVal = document.getElementById('hud-prs-val')!;
  private readonly elPrsBar = document.getElementById('hud-prs-bar') as HTMLDivElement;
  private readonly elTmpVal = document.getElementById('hud-tmp-val')!;
  private readonly elTmpBar = document.getElementById('hud-tmp-bar') as HTMLDivElement;
  private readonly elAlert = document.getElementById('alert-banner')!;
  private readonly elShiftLabel = document.getElementById('hud-shift-label')!;
  private readonly elShiftFill = document.getElementById('shift-progress-fill') as HTMLDivElement;
  private readonly elBestLabel = document.getElementById('hud-best-label')!;

  private readonly elGoReason = document.getElementById('gameover-reason')!;
  private readonly elGoScore = document.getElementById('go-score')!;
  private readonly elGoShift = document.getElementById('go-shift')!;
  private readonly elGoGrade = document.getElementById('go-grade')!;
  private readonly elGoBest = document.getElementById('go-best')!;

  private readonly scopeCanvas = document.getElementById('demand-scope') as HTMLCanvasElement;
  private readonly scopeCtx = this.scopeCanvas.getContext('2d')!;

  private lastScreen = '';

  constructor(callbacks: HudCallbacks) {
    this.btnStart.addEventListener('click', () => callbacks.onStart());
    this.btnRestart.addEventListener('click', () => callbacks.onRestart());
    this.btnResume.addEventListener('click', () => callbacks.onTogglePause());
    this.btnPauseRestart.addEventListener('click', () => callbacks.onRestart());
    this.btnPause.addEventListener('click', () => callbacks.onTogglePause());
    this.btnMute.addEventListener('click', () => callbacks.onToggleMute());
  }

  setReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Start Plant';
  }

  setMuted(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  sync(snap: PlantSnapshot, demandHistory: number[], atpHistory: number[]): void {
    if (snap.screen !== this.lastScreen) {
      this.lastScreen = snap.screen;
      this.titleOverlay.classList.toggle('hud-hidden', snap.screen !== 'title');
      this.pauseOverlay.classList.toggle('hud-hidden', snap.screen !== 'paused');
      this.gameoverOverlay.classList.toggle('hud-hidden', snap.screen !== 'gameover');
      const showHud = snap.screen === 'playing' || snap.screen === 'paused';
      this.topHud.classList.toggle('hud-hidden', !showHud);
      this.bottomStrip.classList.toggle('hud-hidden', !showHud);
      if (snap.screen === 'gameover') {
        this.elGoReason.textContent = snap.gameoverReason;
        this.elGoScore.textContent = String(snap.score);
        this.elGoShift.textContent = String(snap.shift);
        this.elGoGrade.textContent = snap.grade;
        this.elGoBest.textContent = `BEST SCORE: ${snap.bestScore}`;
      }
    }

    if (snap.screen !== 'playing' && snap.screen !== 'paused') {
      this.elAlert.classList.remove('visible');
      return;
    }

    this.elShift.textContent = String(snap.shift);
    this.elScore.textContent = String(snap.score);
    this.elGrade.textContent = snap.grade;
    this.elWaveName.textContent = snap.spikeActiveTimer > 0 ? '⚡ MUSCLE SPIKE' : snap.shiftName;
    this.elAtpNum.textContent = String(snap.atpOutput);
    this.elReqNum.textContent = String(snap.demand);

    // Mini gauges
    this.elIntVal.textContent = `${snap.integrity}%`;
    this.elIntBar.style.width = `${snap.integrity}%`;
    this.elIntBar.style.backgroundColor =
      snap.integrity < 35 ? '#ff3366' : snap.integrity < 65 ? '#ffbe2e' : '#3ef2a8';

    this.elPrsVal.textContent = `${snap.pressure}%`;
    this.elPrsBar.style.width = `${snap.pressure}%`;
    this.elPrsBar.style.backgroundColor =
      snap.pressure >= 82 ? '#ff3366' : snap.pressure >= 65 ? '#ff7a18' : '#ffbe2e';

    this.elTmpVal.textContent = `${snap.temperature}%`;
    this.elTmpBar.style.width = `${snap.temperature}%`;
    this.elTmpBar.style.backgroundColor =
      snap.temperature >= 82 ? '#ff3366' : snap.temperature >= 65 ? '#ff7a18' : '#2ce6ff';

    // Shift progress
    this.elShiftLabel.textContent = `SHIFT ${snap.shift} • ${snap.shiftName}`;
    this.elShiftFill.style.width = `${Math.round(snap.shiftProgress * 100)}%`;
    this.elBestLabel.textContent = `BEST: ${snap.bestScore}`;

    // Alert banner
    if (snap.alertText) {
      this.elAlert.textContent = snap.alertText;
      this.elAlert.className = `visible ${snap.alertKind === 'info' ? 'info' : snap.alertKind === 'spike' ? 'spike' : ''}`;
    } else {
      this.elAlert.className = '';
    }

    this.drawScope(demandHistory, atpHistory, snap.spikeWarningTimer > 0);
  }

  private drawScope(demandHist: number[], atpHist: number[], spikeWarn: boolean): void {
    const ctx = this.scopeCtx;
    const w = this.scopeCanvas.width;
    const h = this.scopeCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = 'rgba(44, 230, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    const maxVal = Math.max(85, ...demandHist, ...atpHist) * 1.1;
    const n = demandHist.length;
    if (n < 2) return;

    const mapY = (val: number) => h - 4 - (Math.min(val, maxVal) / maxVal) * (h - 8);

    // Draw ATP Output filled curve (electric orange)
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * w;
      const y = mapY(atpHist[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#ff7a18';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 122, 24, 0.18)';
    ctx.fill();

    // Draw Demand target curve (cyan / amber on spike warning)
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * w;
      const y = mapY(demandHist[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = spikeWarn ? '#ffbe2e' : '#2ce6ff';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
