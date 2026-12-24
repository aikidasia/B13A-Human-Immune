import type { CardiacSim } from './simulation';

export interface HudCallbacks {
  onPlay: () => void;
  onRestart: () => void;
  onSA: () => void;
  onAV: () => void;
  onFib: () => void;
  onToggleMute: () => boolean;
}

export class HudController {
  private hudLayer: HTMLElement;
  private titleOverlay: HTMLElement;
  private gameoverOverlay: HTMLElement;
  private btnPlay: HTMLButtonElement;
  private btnRestart: HTMLButtonElement;
  private btnSA: HTMLButtonElement;
  private btnAV: HTMLButtonElement;
  private btnFib: HTMLButtonElement;
  private btnMute: HTMLButtonElement;

  private staminaVal: HTMLElement;
  private staminaFill: HTMLElement;
  private phaseBadge: HTMLElement;
  private bpmActual: HTMLElement;
  private bpmTarget: HTMLElement;
  private strokeVol: HTMLElement;
  private scoreEl: HTMLElement;
  private streakEl: HTMLElement;
  private alertBanner: HTMLElement;

  private goScore: HTMLElement;
  private goBest: HTMLElement;
  private goStreak: HTMLElement;
  private goReason: HTMLElement;

  private saSub: HTMLElement;
  private avSub: HTMLElement;
  private fibSub: HTMLElement;
  private controlHint: HTMLElement;
  private legendSaCopy: HTMLElement;
  private legendAvCopy: HTMLElement;

  private lastScreen: string = '';

  constructor(private callbacks: HudCallbacks) {
    this.hudLayer = document.getElementById('hud-layer')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.gameoverOverlay = document.getElementById('gameover-overlay')!;
    this.btnPlay = document.getElementById('btn-play') as HTMLButtonElement;
    this.btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
    this.btnSA = document.getElementById('btn-sa') as HTMLButtonElement;
    this.btnAV = document.getElementById('btn-av') as HTMLButtonElement;
    this.btnFib = document.getElementById('btn-fib') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.staminaVal = document.getElementById('hud-stamina-val')!;
    this.staminaFill = document.getElementById('hud-stamina-fill')!;
    this.phaseBadge = document.getElementById('hud-phase-badge')!;
    this.bpmActual = document.getElementById('hud-bpm-actual')!;
    this.bpmTarget = document.getElementById('hud-bpm-target')!;
    this.strokeVol = document.getElementById('hud-stroke-vol')!;
    this.scoreEl = document.getElementById('hud-score')!;
    this.streakEl = document.getElementById('hud-streak')!;
    this.alertBanner = document.getElementById('alert-banner')!;

    this.goScore = document.getElementById('go-score')!;
    this.goBest = document.getElementById('go-best')!;
    this.goStreak = document.getElementById('go-streak')!;
    this.goReason = document.getElementById('gameover-reason')!;

    this.saSub = document.getElementById('sa-sub')!;
    this.avSub = document.getElementById('av-sub')!;
    this.fibSub = document.getElementById('fib-sub')!;
    this.controlHint = document.getElementById('control-hint')!;
    this.legendSaCopy = document.getElementById('legend-sa-copy')!;
    this.legendAvCopy = document.getElementById('legend-av-copy')!;

    this.applyDeviceCopy();
    this.bindEvents();
  }

  private applyDeviceCopy(): void {
    const isTouch =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) {
      this.saSub.textContent = 'TAP · ATRIA';
      this.avSub.textContent = 'TAP · VENTRICLES';
      this.fibSub.textContent = 'TAP SPARK';
      this.controlHint.textContent = 'Tap SA then AV Node in rhythm · Tap erratic sparks';
      this.legendSaCopy.textContent = 'Tap SA Node as the cyan timing ring converges.';
      this.legendAvCopy.textContent = 'Follow by tapping AV Node on the crimson ring.';
    }
  }

  private bindEvents(): void {
    this.btnPlay.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onPlay();
    });

    this.btnRestart.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onRestart();
    });

    // Use pointerdown for zero-latency rhythm response on both mouse & touch
    this.btnSA.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.flashPad(this.btnSA);
      this.callbacks.onSA();
    });

    this.btnAV.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.flashPad(this.btnAV);
      this.callbacks.onAV();
    });

    this.btnFib.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.flashPad(this.btnFib);
      this.callbacks.onFib();
    });

    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      const muted = this.callbacks.onToggleMute();
      this.setMutedVisual(muted);
    });
  }

  public setReady(muted: boolean): void {
    this.btnPlay.disabled = false;
    this.btnPlay.textContent = 'START PACEMAKER';
    this.setMutedVisual(muted);
  }

  public setMutedVisual(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    this.btnMute.style.borderColor = muted
      ? 'rgba(248, 113, 113, 0.5)'
      : 'rgba(96, 165, 250, 0.35)';
  }

  public flashSA(): void {
    this.flashPad(this.btnSA);
  }

  public flashAV(): void {
    this.flashPad(this.btnAV);
  }

  private flashPad(el: HTMLElement): void {
    el.classList.add('pressed');
    window.setTimeout(() => el.classList.remove('pressed'), 110);
  }

  public sync(sim: CardiacSim): void {
    if (sim.screen !== this.lastScreen) {
      this.lastScreen = sim.screen;
      this.titleOverlay.classList.toggle('hidden', sim.screen !== 'title');
      this.hudLayer.classList.toggle('hidden', sim.screen !== 'playing');
      this.gameoverOverlay.classList.toggle('hidden', sim.screen !== 'gameover');

      if (sim.screen === 'gameover') {
        this.goScore.textContent = String(sim.score);
        this.goBest.textContent = String(sim.highScore);
        this.goStreak.textContent = String(sim.bestStreak);
        this.goReason.textContent = sim.gameOverReason;
      }
    }

    if (sim.screen !== 'playing') return;

    const stam = Math.round(sim.stamina);
    this.staminaVal.textContent = `${stam}%`;
    this.staminaFill.style.width = `${Math.max(0, Math.min(100, sim.stamina))}%`;

    const phase = sim.currentPhase;
    const cycleTag = sim.cycleNumber > 1 ? ` · C${sim.cycleNumber}` : '';
    this.phaseBadge.textContent = `${phase.label}${cycleTag}`;
    this.phaseBadge.classList.toggle('ramp', phase.isRamp);
    this.phaseBadge.classList.toggle('sprint', phase.hasFibrillation);

    this.bpmActual.textContent = String(Math.round(sim.actualBpm));
    this.bpmTarget.textContent = String(Math.round(sim.targetBpm));
    this.strokeVol.textContent = `${Math.round(sim.strokeVolume)}mL`;

    this.scoreEl.textContent = String(sim.score);
    this.streakEl.textContent = `STREAK ${sim.streak}`;

    // Cue highlight on SA / AV buttons right when their timing window is active
    this.btnSA.classList.toggle('cue', sim.getSaApproach() > 0.72 && !sim.saFiredThisCycle);
    this.btnAV.classList.toggle('cue', sim.getAvApproach() > 0.72 && !sim.avFiredThisCycle);
    this.btnFib.classList.toggle('active', sim.fibSparks.length > 0);

    // Contextual alert banner
    if (sim.alertTimer > 0 && sim.alertText) {
      this.alertBanner.textContent = sim.alertText;
      this.alertBanner.className = `visible ${sim.alertKind}`;
    } else {
      this.alertBanner.className = '';
    }
  }
}
