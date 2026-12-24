import type { BoneAudio } from './audio';
import { ECONOMY } from './config';
import type { BoneTrussSim } from './simulation';
import type { HudSnapshot } from './types';

export class HudController {
  private uiRoot = document.getElementById('ui-root')!;
  private overlayTitle = document.getElementById('overlay-title')!;
  private overlayEnd = document.getElementById('overlay-end')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private pillDensity = document.getElementById('pill-density')!;
  private valDensity = document.getElementById('val-density')!;
  private barDensity = document.getElementById('bar-density')!;
  private pillCalcium = document.getElementById('pill-calcium')!;
  private valCalcium = document.getElementById('val-calcium')!;
  private valVitD = document.getElementById('val-vitd')!;
  private valCycle = document.getElementById('val-cycle')!;
  private badgeEnv = document.getElementById('badge-env')!;
  private barCycle = document.getElementById('bar-cycle')!;
  private valScore = document.getElementById('val-score')!;
  private alertBanner = document.getElementById('alert-banner')!;

  private toolBlast = document.getElementById('tool-osteoblast') as HTMLButtonElement;
  private toolClast = document.getElementById('tool-osteoclast') as HTMLButtonElement;
  private subBlast = document.getElementById('sub-blast')!;
  private hintStrip = document.getElementById('hint-strip')!;

  private actPrimary = document.getElementById('act-primary') as HTMLButtonElement;
  private lblPrimary = document.getElementById('lbl-primary')!;
  private subPrimary = document.getElementById('sub-primary')!;
  private cdPrimary = document.getElementById('cd-primary')!;

  private actSecondary = document.getElementById('act-secondary') as HTMLButtonElement;
  private lblSecondary = document.getElementById('lbl-secondary')!;
  private subSecondary = document.getElementById('sub-secondary')!;
  private cdSecondary = document.getElementById('cd-secondary')!;

  private actVitD = document.getElementById('act-vitd') as HTMLButtonElement;
  private subVitD = document.getElementById('sub-vitd')!;
  private cdVitD = document.getElementById('cd-vitd')!;

  private endEyebrow = document.getElementById('end-eyebrow')!;
  private endTitle = document.getElementById('end-title')!;
  private endSubtitle = document.getElementById('end-subtitle')!;
  private endScore = document.getElementById('end-score')!;
  private endDensity = document.getElementById('end-density')!;
  private endCycles = document.getElementById('end-cycles')!;

  private isTouch = window.matchMedia('(pointer: coarse)').matches;

  constructor(
    private sim: BoneTrussSim,
    private audio: BoneAudio,
    private onStart: () => void,
    private onRestart: () => void
  ) {
    this.bindEvents();
    this.syncMuteButton();
  }

  markReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'START REMODELING';
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.onStart();
    });

    this.btnRestart.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.onRestart();
    });

    this.btnMute.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.toggleMute();
      this.syncMuteButton();
    });

    this.toolBlast.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.sim.setTool('osteoblast');
      this.render(this.sim.getHudSnapshot());
    });

    this.toolClast.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.sim.setTool('osteoclast');
      this.render(this.sim.getHudSnapshot());
    });

    this.actPrimary.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      if (!this.sim.triggerPrimaryWorkout()) {
        this.audio.playError();
      }
    });

    this.actSecondary.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      if (!this.sim.triggerSecondaryWorkout()) {
        this.audio.playError();
      }
    });

    this.actVitD.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      if (!this.sim.triggerVitDBoost()) {
        this.audio.playError();
      }
    });
  }

  private syncMuteButton(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  render(snap: HudSnapshot): void {
    // Screen visibility
    const playing = snap.screen === 'playing';
    this.uiRoot.classList.toggle('hud-hidden', !playing);
    this.overlayTitle.classList.toggle('hud-hidden', snap.screen !== 'title');
    this.overlayEnd.classList.toggle(
      'hud-hidden',
      snap.screen !== 'gameover' && snap.screen !== 'victory'
    );

    if (snap.screen === 'gameover' || snap.screen === 'victory') {
      const won = snap.screen === 'victory';
      this.endEyebrow.textContent = won
        ? 'Mission Accomplished • Grade ' + (snap.density >= 80 ? 'S' : snap.density >= 60 ? 'A' : 'B')
        : 'Structural Failure';
      this.endTitle.textContent = won ? 'SCAFFOLD MASTERED' : 'BONE FRACTURE';
      this.endSubtitle.textContent = won
        ? `You guided living bone remodeling through Earth 1G workouts, nutrient droughts, and orbital microgravity! (${snap.strutsBuilt} built, ${snap.meteorsIntercepted} pods intercepted)`
        : `Bone density fell below the 25% fracture threshold during Cycle ${snap.cycleIndex + 1} (${snap.cycleTitle}).`;
      this.endScore.textContent = String(snap.score);
      this.endDensity.textContent = `${snap.peakDensity}%`;
      this.endCycles.textContent = `${won ? snap.totalCycles : snap.cycleIndex} / ${snap.totalCycles}`;
      return;
    }

    if (!playing) return;

    // Density meter
    this.valDensity.textContent = `${snap.density}%`;
    this.barDensity.style.width = `${Math.max(0, Math.min(100, snap.density))}%`;
    this.pillDensity.classList.toggle('crit', snap.density < 38);
    this.pillDensity.classList.toggle('warn', snap.density >= 38 && snap.density < 55);
    this.valDensity.className =
      'stat-val ' + (snap.density < 38 ? 'red' : snap.density < 55 ? 'amber' : 'cyan');
    this.barDensity.style.background =
      snap.density < 38
        ? 'linear-gradient(90deg, #FF5A5F, #FF9F1C)'
        : snap.density < 55
          ? 'linear-gradient(90deg, #FF9F1C, #F5F0E6)'
          : 'linear-gradient(90deg, #EDE4D3, #22E5F2)';

    // Resources
    this.valCalcium.textContent = String(snap.calcium);
    this.pillCalcium.classList.toggle('warn', snap.droughtActive || snap.calcium < snap.strutCost);
    this.valVitD.textContent = String(snap.vitD);
    this.valScore.textContent = String(snap.score);

    // Cycle & Environment
    this.valCycle.textContent = `CYCLE ${snap.cycleIndex + 1}/${snap.totalCycles} • ${snap.cycleTitle.toUpperCase()}`;
    this.badgeEnv.textContent = snap.gravityLabel;
    this.badgeEnv.classList.toggle('space', snap.environment === 'space');
    this.barCycle.style.width = `${Math.round(snap.cycleProgress * 100)}%`;

    // Alert banner
    if (snap.alertText) {
      this.alertBanner.textContent = snap.alertText;
      this.alertBanner.className = `visible ${snap.alertKind}`;
    } else if (snap.droughtActive) {
      this.alertBanner.textContent = 'ACUTE NUTRIENT DROUGHT — RECYCLE IDLE STRUTS!';
      this.alertBanner.className = 'visible drought';
    } else {
      this.alertBanner.className = '';
    }

    // Tool buttons
    this.toolBlast.classList.toggle('active-blast', snap.tool === 'osteoblast');
    this.toolClast.classList.toggle('active-clast', snap.tool === 'osteoclast');
    this.subBlast.textContent = `Build ${snap.strutCost} Ca`;

    // Contextual hint
    if (snap.environment === 'space') {
      this.hintStrip.textContent = this.isTouch
        ? '0G Active: Tap drifting micrometeorites for Ca/Vit-D and reinforce glowing vectors.'
        : '0G Active: Click drifting micrometeorites for Ca/Vit-D • Keys [1/2] Tools • [Q/W/E] Actions';
    } else if (snap.tool === 'osteoclast') {
      this.hintStrip.textContent = this.isTouch
        ? 'Osteoclast Sweep: Drag across weak or idle struts to dissolve & reclaim Calcium.'
        : 'Osteoclast Sweep: Click or drag across idle struts to reclaim Calcium • [1] Osteoblast';
    } else {
      this.hintStrip.textContent = this.isTouch
        ? 'Drag nodes or tap glowing force vectors to build & reinforce ivory struts.'
        : 'Drag nodes or click glowing vectors to build • Aligned +50% • [1/2] Tools [Q/W/E] Workouts';
    }

    // Workout action buttons
    const isSpace = snap.environment === 'space';
    this.lblPrimary.innerHTML = `<span class="dot cyan"></span>${isSpace ? 'Harness' : 'Walk Load'}`;
    this.subPrimary.textContent =
      snap.cooldowns.primary > 0
        ? `Ready ${snap.cooldowns.primary.toFixed(1)}s`
        : isSpace
          ? 'Halt 0G +Ca'
          : '+Ca & Density';
    this.actPrimary.disabled = snap.cooldowns.primary > 0;
    this.actPrimary.classList.toggle('ready-glow', snap.cooldowns.primary <= 0);
    this.cdPrimary.style.width = `${(snap.cooldowns.primary / snap.cooldowns.primaryMax) * 100}%`;

    this.lblSecondary.innerHTML = `<span class="dot amber"></span>${isSpace ? 'Centrifuge' : 'Jump Pulse'}`;
    this.subSecondary.textContent =
      snap.cooldowns.secondary > 0
        ? `Ready ${snap.cooldowns.secondary.toFixed(1)}s`
        : `${ECONOMY.secondaryCostVitD} Vit-D • Burst`;
    this.actSecondary.disabled =
      snap.cooldowns.secondary > 0 || snap.vitD < ECONOMY.secondaryCostVitD;
    this.actSecondary.classList.toggle(
      'ready-glow',
      snap.cooldowns.secondary <= 0 && snap.vitD >= ECONOMY.secondaryCostVitD
    );
    this.cdSecondary.style.width = `${(snap.cooldowns.secondary / snap.cooldowns.secondaryMax) * 100}%`;

    this.subVitD.textContent =
      snap.vitDBoostRemaining > 0
        ? `Active ${snap.vitDBoostRemaining.toFixed(0)}s`
        : snap.cooldowns.vitd > 0
          ? `Ready ${snap.cooldowns.vitd.toFixed(1)}s`
          : `${ECONOMY.vitDBoostCost} Vit-D • -25% Ca`;
    this.actVitD.disabled =
      snap.cooldowns.vitd > 0 || snap.vitD < ECONOMY.vitDBoostCost;
    this.actVitD.classList.toggle(
      'ready-glow',
      snap.cooldowns.vitd <= 0 && snap.vitD >= ECONOMY.vitDBoostCost
    );
    this.cdVitD.style.width = `${(snap.cooldowns.vitd / snap.cooldowns.vitdMax) * 100}%`;
  }
}
