import type { VascularScene } from '../scenes/VascularScene';
import type { HudSnapshot } from '../types';

export class HudController {
  private hudLayer = document.getElementById('hud-layer')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private helpOverlay = document.getElementById('help-overlay')!;
  private gameoverOverlay = document.getElementById('gameover-overlay')!;

  private pillBlood = document.getElementById('pill-blood')!;
  private pillPressure = document.getElementById('pill-pressure')!;
  private valBlood = document.getElementById('val-blood')!;
  private barBlood = document.getElementById('bar-blood')!;
  private valPressure = document.getElementById('val-pressure')!;
  private barPressure = document.getElementById('bar-pressure')!;
  private valEnergy = document.getElementById('val-energy')!;
  private barEnergy = document.getElementById('bar-energy')!;

  private valShift = document.getElementById('val-shift')!;
  private valScore = document.getElementById('val-score')!;
  private alertBanner = document.getElementById('alert-banner')!;
  private hudHint = document.getElementById('hud-hint')!;

  private btnStart = document.getElementById('btn-start')!;
  private btnResume = document.getElementById('btn-resume')!;
  private btnRestartPause = document.getElementById('btn-restart-pause')!;
  private btnPlayAgain = document.getElementById('btn-play-again')!;
  private btnHelp = document.getElementById('btn-help')!;
  private btnMute = document.getElementById('btn-mute')!;
  private btnToolWeave = document.getElementById('btn-tool-weave')!;
  private btnToolPlasmin = document.getElementById('btn-tool-plasmin')!;
  private lblToolWeave = document.getElementById('lbl-tool-weave')!;
  private lblToolPlasmin = document.getElementById('lbl-tool-plasmin')!;

  private titleRecord = document.getElementById('title-record')!;
  private gameoverReason = document.getElementById('gameover-reason')!;
  private overScore = document.getElementById('over-score')!;
  private overShifts = document.getElementById('over-shifts')!;
  private overHealed = document.getElementById('over-healed')!;
  private overRecord = document.getElementById('over-record')!;

  private scene: VascularScene;
  private isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;

  constructor(scene: VascularScene) {
    this.scene = scene;
    this.applyDeviceCopy();
    this.bindControls();
  }

  private applyDeviceCopy(): void {
    if (!this.isCoarse) return;
    this.lblToolWeave.textContent = 'WEAVE';
    this.lblToolPlasmin.textContent = 'PLASMIN';
    const step1 = document.getElementById('copy-step-1');
    const step2 = document.getElementById('copy-step-2');
    const step3 = document.getElementById('copy-step-3');
    if (step1) step1.textContent = 'Tap breach walls to anchor Platelets, then drag between them to weave Fibrin ropes. Triangles lock into reinforced trusses!';
    if (step2) step2.textContent = 'Tap drifting Rogue Clots before they jam downstream and spike pressure. Tap meddling White Blood Cells to shoo them away.';
    if (step3) step3.textContent = 'Once tissue regenerates under a sealed breach, tap PLASMIN then tap the healed patch to dissolve it for bonus energy.';
  }

  private bindControls(): void {
    this.btnStart.addEventListener('click', () => {
      if ((this.btnStart as HTMLButtonElement).disabled) return;
      this.scene.startNewGame();
    });

    window.addEventListener('keydown', (ev) => {
      if ((ev.key === 'Enter' || ev.key === ' ') && this.scene.sim.screen === 'title' && !(this.btnStart as HTMLButtonElement).disabled) {
        ev.preventDefault();
        this.scene.startNewGame();
      }
    });

    this.btnPlayAgain.addEventListener('click', () => {
      this.scene.startNewGame();
    });

    this.btnHelp.addEventListener('click', () => {
      if (this.scene.sim.screen === 'playing') {
        this.scene.setPaused(!this.scene.sim.paused);
      }
    });

    this.btnResume.addEventListener('click', () => {
      this.scene.setPaused(false);
    });

    this.btnRestartPause.addEventListener('click', () => {
      this.scene.startNewGame();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.scene.toggleMute();
      this.btnMute.textContent = muted ? '✕' : '♪';
    });

    this.btnToolWeave.addEventListener('click', () => {
      this.scene.setTool('weave');
    });

    this.btnToolPlasmin.addEventListener('click', () => {
      this.scene.setTool('plasmin');
    });
  }

  render(s: HudSnapshot): void {
    // Enable Start CTA once scene has booted and emitted its first HUD snapshot
    (this.btnStart as HTMLButtonElement).disabled = false;

    // Screen visibility
    this.titleOverlay.classList.toggle('hidden', s.screen !== 'title');
    this.gameoverOverlay.classList.toggle('hidden', s.screen !== 'gameover');
    this.helpOverlay.classList.toggle('hidden', !(s.screen === 'playing' && s.paused));
    this.hudLayer.classList.toggle('visible', s.screen === 'playing');

    // Title records
    this.titleRecord.textContent = `BEST SCORE: ${Math.floor(s.highScore)} • BEST SHIFT: ${s.bestShift}`;

    // Vitals
    const bloodPct = Math.max(0, Math.min(100, Math.round(s.bloodVolume)));
    const pressPct = Math.max(0, Math.min(100, Math.round(s.pressure)));
    const energyVal = Math.max(0, Math.min(100, Math.round(s.energy)));

    this.valBlood.textContent = `${bloodPct}%`;
    this.barBlood.style.width = `${bloodPct}%`;
    this.pillBlood.classList.toggle('danger', bloodPct <= 30);

    this.valPressure.textContent = `${pressPct}%`;
    this.barPressure.style.width = `${pressPct}%`;
    this.pillPressure.classList.toggle('danger', pressPct >= 75);

    this.valEnergy.textContent = `${energyVal}`;
    this.barEnergy.style.width = `${energyVal}%`;

    // Shift & Score
    this.valShift.textContent = `SHIFT ${s.shift} • ${s.breachesHealedInShift}/${s.breachesTargetInShift}`;
    const comboSuffix = s.combo > 1 ? ` (${s.combo.toFixed(1)}×)` : '';
    this.valScore.textContent = `${Math.floor(s.score)} PTS${comboSuffix}`;

    // Alert banner
    if (s.alertText) {
      this.alertBanner.textContent = s.alertText;
      this.alertBanner.className = `show ${s.alertKind !== 'normal' ? s.alertKind : ''}`.trim();
    } else {
      this.alertBanner.className = '';
    }

    // Tool dock
    this.btnToolWeave.classList.toggle('active', s.tool === 'weave');
    this.btnToolPlasmin.classList.toggle('active', s.tool === 'plasmin');
    this.btnToolPlasmin.classList.toggle('ready-pulse', s.hasHealedBreach && s.tool !== 'plasmin');

    // Hint strip
    this.hudHint.textContent = s.hintText;

    // Game Over summary
    if (s.screen === 'gameover') {
      this.gameoverReason.textContent = s.gameOverReason || 'Vascular stability lost.';
      this.overScore.textContent = `${Math.floor(s.score)}`;
      this.overShifts.textContent = `${s.shiftsCleared}`;
      this.overHealed.textContent = `${s.totalBreachesHealed}`;
      this.overRecord.textContent = `BEST SCORE: ${Math.floor(s.highScore)} • BEST SHIFT: ${s.bestShift}`;
    }
  }
}
