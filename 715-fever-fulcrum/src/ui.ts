import { THERMAL, clamp } from './config';
import type { HudSnapshot } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onContinueEndless: () => void;
  onSetTargetTemp: (temp: number) => void;
  onFeverBreak: () => void;
  onToggleMute: () => boolean;
}

export class HudController {
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private thermoDock = document.getElementById('thermostat-dock')!;
  private alertBanner = document.getElementById('alert-banner')!;

  private valHydration = document.getElementById('val-hydration')!;
  private barHydration = document.getElementById('bar-hydration')!;
  private valEnergy = document.getElementById('val-energy')!;
  private barEnergy = document.getElementById('bar-energy')!;
  private valWave = document.getElementById('val-wave')!;
  private valPathogens = document.getElementById('val-pathogens')!;

  private tempReadout = document.getElementById('temp-readout')!;
  private zoneBadge = document.getElementById('zone-badge')!;
  private targetReadout = document.getElementById('target-readout')!;
  private thermoRailWrap = document.getElementById('thermo-rail-wrap')!;
  private thermoActualFill = document.getElementById('thermo-actual-fill')!;
  private thermoKnob = document.getElementById('thermo-knob')!;

  private controlHint = document.getElementById('control-hint')!;
  private btnFeverBreak = document.getElementById('btn-fever-break') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private endOverlay = document.getElementById('end-overlay')!;
  private endKicker = document.getElementById('end-kicker')!;
  private endTitle = document.getElementById('end-title')!;
  private endSub = document.getElementById('end-sub')!;
  private endWave = document.getElementById('end-wave')!;
  private endKills = document.getElementById('end-kills')!;
  private endPeak = document.getElementById('end-peak')!;
  private btnEndless = document.getElementById('btn-endless') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private ready = false;
  private draggingDial = false;
  private callbacks: HudCallbacks;

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;
    this.btnStart.disabled = true;
    this.updateControlCopy();
    this.bindEvents();
  }

  setSceneReady(): void {
    this.ready = true;
    this.btnStart.disabled = false;
  }

  setMutedLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  private updateControlCopy(): void {
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse) {
      this.controlHint.innerHTML =
        '<strong>Drag Dial</strong>: °C &bull; <strong>Hold Bacteria</strong>: Siphon Energy &bull; <strong>Tap Beads</strong>: Cool';
    } else {
      this.controlHint.innerHTML =
        '<strong>Dial / W-S / Scroll</strong>: °C &bull; <strong>Hold Bacteria</strong>: Siphon &bull; <strong>Tap Beads</strong>: Cool &bull; <strong>Space</strong>: Break';
    }
  }

  private bindEvents(): void {
    const triggerStart = () => {
      if (!this.ready) return;
      this.callbacks.onStart();
    };

    this.btnStart.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerStart();
    });

    // Allow tapping anywhere on the title overlay card or backdrop to start
    this.titleOverlay.addEventListener('pointerdown', (e) => {
      if (e.target === this.btnStart) return;
      triggerStart();
    });

    this.btnRestart.addEventListener('click', () => this.callbacks.onRestart());
    this.btnEndless.addEventListener('click', () => this.callbacks.onContinueEndless());
    this.btnFeverBreak.addEventListener('click', () => this.callbacks.onFeverBreak());

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMutedLabel(muted);
    });

    // Thermostat dial drag / tap
    const updateTempFromClientY = (clientY: number) => {
      const rect = this.thermoRailWrap.getBoundingClientRect();
      const t = clamp(1 - (clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      const rawTemp = THERMAL.MIN_TEMP + t * (THERMAL.MAX_TEMP - THERMAL.MIN_TEMP);
      const snapped = Math.round(rawTemp * 10) / 10;
      this.callbacks.onSetTargetTemp(snapped);
    };

    this.thermoRailWrap.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.draggingDial = true;
      this.thermoRailWrap.setPointerCapture(e.pointerId);
      updateTempFromClientY(e.clientY);
    });

    this.thermoRailWrap.addEventListener('pointermove', (e) => {
      if (!this.draggingDial) return;
      e.stopPropagation();
      updateTempFromClientY(e.clientY);
    });

    const stopDrag = (e: PointerEvent) => {
      if (!this.draggingDial) return;
      this.draggingDial = false;
      try {
        this.thermoRailWrap.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    };
    this.thermoRailWrap.addEventListener('pointerup', stopDrag);
    this.thermoRailWrap.addEventListener('pointercancel', stopDrag);
  }

  render(snap: HudSnapshot): void {
    const isPlaying = snap.screen === 'playing';
    this.hudTop.classList.toggle('hud-hidden', !isPlaying);
    this.hudBottom.classList.toggle('hud-hidden', !isPlaying);
    this.thermoDock.classList.toggle('hud-hidden', !isPlaying);

    this.titleOverlay.classList.toggle('hidden', snap.screen !== 'title');
    this.endOverlay.classList.toggle('hidden', snap.screen !== 'victory' && snap.screen !== 'gameover');

    if (snap.screen === 'victory' || snap.screen === 'gameover') {
      const isWin = snap.screen === 'victory';
      this.endKicker.textContent = isWin ? 'Homeostasis Restored' : 'Thermal Defense Failed';
      this.endTitle.textContent = isWin ? 'Infection Cleared' : 'System Failure';
      this.endSub.textContent = snap.endReason;
      this.endWave.textContent = String(snap.wave);
      this.endKills.textContent = String(snap.kills);
      this.endPeak.textContent = `${snap.peakTemp.toFixed(1)}°C`;
      this.btnEndless.classList.toggle('hidden', !isWin);
    }

    if (!isPlaying) {
      this.alertBanner.classList.remove('visible');
      return;
    }

    // Hydration & Metabolic bars
    const hyd = Math.round(clamp(snap.hydration, 0, 100));
    const eng = Math.round(clamp(snap.energy, 0, 100));
    this.valHydration.textContent = `${hyd}%`;
    this.barHydration.style.width = `${hyd}%`;
    this.barHydration.style.background =
      hyd <= 25
        ? 'linear-gradient(90deg, #ff2e55, #ff6b6b)'
        : 'linear-gradient(90deg, #32c5d2, #5cf2e2)';

    this.valEnergy.textContent = `${eng}%`;
    this.barEnergy.style.width = `${eng}%`;
    this.barEnergy.style.background = snap.metabolicCrash
      ? 'linear-gradient(90deg, #ff2e55, #ff9234)'
      : 'linear-gradient(90deg, #ff8c37, #ffd966)';

    this.valWave.textContent = snap.endless ? `${snap.wave} ∞` : `${snap.wave} / ${snap.totalWaves}`;
    this.valPathogens.textContent = String(snap.pathogensRemaining);

    // Thermostat Readout & Rail
    this.tempReadout.textContent = `${snap.coreTemp.toFixed(1)}°C`;
    this.targetReadout.textContent = `SET ${snap.targetTemp.toFixed(1)}°`;

    const range = THERMAL.MAX_TEMP - THERMAL.MIN_TEMP;
    const actualNorm = clamp((snap.coreTemp - THERMAL.MIN_TEMP) / range, 0, 1);
    const targetNorm = clamp((snap.targetTemp - THERMAL.MIN_TEMP) / range, 0, 1);

    this.thermoActualFill.style.height = `${Math.max(4, actualNorm * 96)}%`;
    this.thermoKnob.style.bottom = `${targetNorm * 100}%`;

    this.thermoDock.classList.toggle('danger', snap.zone === 'hyperthermia');

    if (snap.zone === 'hyperthermia') {
      this.zoneBadge.textContent = 'HYPERTHERMIA';
      this.zoneBadge.style.background = 'rgba(255, 46, 85, 0.28)';
      this.zoneBadge.style.color = '#ff8fa3';
      this.zoneBadge.style.borderColor = 'rgba(255, 46, 85, 0.7)';
      this.tempReadout.style.color = '#ff5978';
    } else if (snap.zone === 'high') {
      this.zoneBadge.textContent = 'HIGH FEVER';
      this.zoneBadge.style.background = 'rgba(255, 107, 74, 0.26)';
      this.zoneBadge.style.color = '#ff9c7a';
      this.zoneBadge.style.borderColor = 'rgba(255, 107, 74, 0.65)';
      this.tempReadout.style.color = '#ff8552';
    } else if (snap.zone === 'optimal') {
      this.zoneBadge.textContent = 'FEVER BOOST';
      this.zoneBadge.style.background = 'rgba(255, 179, 71, 0.25)';
      this.zoneBadge.style.color = '#ffd97d';
      this.zoneBadge.style.borderColor = 'rgba(255, 195, 77, 0.65)';
      this.tempReadout.style.color = '#ffd97d';
    } else {
      this.zoneBadge.textContent = 'BASELINE';
      this.zoneBadge.style.background = 'rgba(76, 232, 216, 0.18)';
      this.zoneBadge.style.color = '#4ce8d8';
      this.zoneBadge.style.borderColor = 'rgba(76, 232, 216, 0.45)';
      this.tempReadout.style.color = '#7cf5ea';
    }

    // Fever Break Button
    if (snap.feverBreakActive) {
      this.btnFeverBreak.disabled = true;
      this.btnFeverBreak.textContent = 'BREAKING...';
    } else if (snap.feverBreakCooldown > 0.05) {
      this.btnFeverBreak.disabled = true;
      this.btnFeverBreak.textContent = `BREAK ${Math.ceil(snap.feverBreakCooldown)}s`;
    } else if (!snap.feverBreakReady) {
      this.btnFeverBreak.disabled = true;
      this.btnFeverBreak.textContent = 'FEVER BREAK (≥38°)';
    } else {
      this.btnFeverBreak.disabled = false;
      this.btnFeverBreak.textContent = 'FEVER BREAK';
    }

    // Alert Banner
    if (snap.alertText) {
      this.alertBanner.textContent = snap.alertText;
      this.alertBanner.classList.add('visible');
      this.alertBanner.classList.toggle('danger', snap.alertTone === 'danger');
      this.alertBanner.classList.toggle('cool', snap.alertTone === 'cool');
    } else {
      this.alertBanner.classList.remove('visible');
    }
  }
}
