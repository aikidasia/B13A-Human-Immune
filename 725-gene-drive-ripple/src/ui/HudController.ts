import { RELEASE_CONFIG, SIM_CONSTANTS } from '../data/ecosystem';
import { EcoSimEngine } from '../sim/EcoSimEngine';
import { SoundController } from '../audio/SoundController';
import { DriveType, GameScreen, OutcomeType, ReleaseRatio, SimAlert, SimMetrics } from '../types';

export class HudController {
  private sim: EcoSimEngine;
  private sound: SoundController;
  private onStart: () => void;
  private onRestart: () => void;

  private topBar = document.getElementById('top-bar')!;
  private bottomDock = document.getElementById('bottom-dock')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private reportOverlay = document.getElementById('report-overlay')!;
  private guideCard = document.getElementById('guide-card')!;
  private quickTip = document.getElementById('quick-tip')!;
  private btnCloseTip = document.getElementById('btn-close-tip')!;
  private alertBanner = document.getElementById('alert-banner')!;

  private statGen = document.getElementById('stat-gen')!;
  private statMalaria = document.getElementById('stat-malaria')!;
  private statPredators = document.getElementById('stat-predators')!;
  private statCredits = document.getElementById('stat-credits')!;
  private statHold = document.getElementById('stat-hold')!;
  private holdFill = document.getElementById('hold-fill')!;

  private btnPlayPause = document.getElementById('btn-play-pause')!;
  private btnMute = document.getElementById('btn-mute')!;
  private btnHelp = document.getElementById('btn-help')!;
  private btnCloseGuide = document.getElementById('btn-close-guide')!;
  private speedButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-speed]'));

  private selNodeName = document.getElementById('sel-node-name')!;
  private selNodeBiome = document.getElementById('sel-node-biome')!;
  private selNodeQBadge = document.getElementById('sel-node-qbadge')!;
  private selWild = document.getElementById('sel-wild')!;
  private selDrive = document.getElementById('sel-drive')!;
  private selRes = document.getElementById('sel-res')!;
  private selPred = document.getElementById('sel-pred')!;

  private driveButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-drive]'));
  private ratioButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ratio]'));
  private btnDeploy = document.getElementById('btn-deploy') as HTMLButtonElement;
  private btnQuarantine = document.getElementById('btn-quarantine') as HTMLButtonElement;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private reportEyebrow = document.getElementById('report-eyebrow')!;
  private reportTitle = document.getElementById('report-title')!;
  private reportSummary = document.getElementById('report-summary')!;
  private repGens = document.getElementById('rep-gens')!;
  private repMalaria = document.getElementById('rep-malaria')!;
  private repPredators = document.getElementById('rep-predators')!;

  private alertTimer: number | null = null;
  private hasShownInitialGuide = false;

  constructor(
    sim: EcoSimEngine,
    sound: SoundController,
    onStart: () => void,
    onRestart: () => void
  ) {
    this.sim = sim;
    this.sound = sound;
    this.onStart = onStart;
    this.onRestart = onRestart;

    this.bindDomEvents();
    this.bindSimEvents();
    this.syncMuteLabel();
  }

  private bindDomEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playSelect();
      this.onStart();
    });

    this.btnRestart.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playSelect();
      this.onRestart();
    });

    this.btnPlayPause.addEventListener('click', () => {
      this.sound.playSelect();
      this.sim.togglePause();
    });

    for (const btn of this.speedButtons) {
      btn.addEventListener('click', () => {
        const sp = Number(btn.dataset.speed) as 1 | 2 | 4;
        this.sound.playSelect();
        this.sim.setSpeed(sp);
      });
    }

    this.btnMute.addEventListener('click', () => {
      this.sound.toggleMute();
      this.syncMuteLabel();
    });

    this.btnHelp.addEventListener('click', () => {
      this.sound.playSelect();
      this.quickTip.classList.remove('open');
      this.guideCard.classList.toggle('open');
    });

    this.btnCloseGuide.addEventListener('click', () => {
      this.sound.playSelect();
      this.guideCard.classList.remove('open');
    });

    this.btnCloseTip.addEventListener('click', () => {
      this.sound.playSelect();
      this.quickTip.classList.remove('open');
    });

    for (const btn of this.driveButtons) {
      btn.addEventListener('click', () => {
        const drive = btn.dataset.drive as DriveType;
        this.sound.playSelect();
        this.sim.setDriveType(drive);
      });
    }

    for (const btn of this.ratioButtons) {
      btn.addEventListener('click', () => {
        const ratio = btn.dataset.ratio as ReleaseRatio;
        this.sound.playSelect();
        this.sim.setReleaseRatio(ratio);
      });
    }

    this.btnDeploy.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      if (this.sim.deployDrive()) {
        this.guideCard.classList.remove('open');
        this.quickTip.classList.remove('open');
      }
    });

    this.btnQuarantine.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.quickTip.classList.remove('open');
      this.sim.toggleQuarantine();
    });
  }

  private bindSimEvents(): void {
    this.sim.on('state', (metrics) => this.render(metrics));
    this.sim.on('alert', (alert) => this.showAlert(alert));
    this.sim.on('deploy', (_nodeId, type) => this.sound.playDeploy(type));
    this.sim.on('quarantine', (_nodeId, active) => this.sound.playQuarantine(active));
    this.sim.on('wave', () => this.sound.playWave());
    this.sim.on('outcome', (outcome, metrics) => this.showReport(outcome, metrics));
  }

  public setScreen(screen: GameScreen): void {
    if (screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.reportOverlay.classList.add('hidden');
      this.topBar.classList.add('hidden');
      this.bottomDock.classList.add('hidden');
      this.guideCard.classList.remove('open');
      this.quickTip.classList.remove('open');
    } else if (screen === 'playing') {
      this.titleOverlay.classList.add('hidden');
      this.reportOverlay.classList.add('hidden');
      this.topBar.classList.remove('hidden');
      this.bottomDock.classList.remove('hidden');
      if (!this.hasShownInitialGuide) {
        this.hasShownInitialGuide = true;
        this.quickTip.classList.add('open');
      }
      this.render(this.sim.getMetrics());
    } else if (screen === 'gameover') {
      this.titleOverlay.classList.add('hidden');
      this.guideCard.classList.remove('open');
      this.quickTip.classList.remove('open');
      this.reportOverlay.classList.remove('hidden');
    }
  }

  public syncMuteLabel(): void {
    const muted = this.sound.isMuted();
    this.btnMute.textContent = muted ? 'Muted' : 'Audio';
    this.btnMute.classList.toggle('active', !muted);
  }

  public showAlert(alert: SimAlert): void {
    this.quickTip.classList.remove('open');
    this.alertBanner.textContent = alert.text;
    this.alertBanner.className = 'visible';
    if (alert.tone === 'warn') {
      this.alertBanner.classList.add('warn');
      if (alert.text.toLowerCase().includes('resistant')) {
        this.sound.playResistanceAlert();
      }
    } else if (alert.tone === 'good') {
      this.alertBanner.classList.add('good');
    }

    if (this.alertTimer !== null) {
      window.clearTimeout(this.alertTimer);
    }
    this.alertTimer = window.setTimeout(() => {
      this.alertBanner.classList.remove('visible');
      this.alertTimer = null;
    }, 3400);
  }

  private showReport(outcome: OutcomeType, metrics: SimMetrics): void {
    const isWin = outcome === 'victory';
    this.reportEyebrow.textContent = isWin ? 'Bioethics Model Succeeded' : 'Ecological Alert — Run Terminated';
    this.reportTitle.textContent = isWin
      ? 'ECOSYSTEM STABILIZED'
      : outcome === 'collapse'
        ? 'PREDATOR COLLAPSE'
        : 'RESISTANT OUTBREAK';
    this.reportSummary.textContent = metrics.outcomeReason;

    const malariaDrop = Math.max(
      0,
      metrics.initialMalariaPrevalence - metrics.malariaPrevalence
    );
    this.repGens.textContent = `GEN ${metrics.generation}`;
    this.repMalaria.textContent = `-${malariaDrop.toFixed(1)}%`;
    this.repPredators.textContent = `${metrics.predatorStability.toFixed(1)}%`;

    if (isWin) {
      this.sound.playVictory();
    } else {
      this.sound.playDefeat();
    }
    this.setScreen('gameover');
  }

  public render(metrics: SimMetrics): void {
    this.statGen.textContent = `GEN ${metrics.generation}`;
    this.statMalaria.textContent = `${metrics.malariaPrevalence.toFixed(1)}%`;
    this.statPredators.textContent = `${metrics.predatorStability.toFixed(1)}%`;
    this.statCredits.textContent = `${metrics.credits}`;
    this.statHold.textContent = `${metrics.stabilityHoldGens} / ${metrics.targetHoldGens}`;
    const holdPct = Math.min(100, (metrics.stabilityHoldGens / metrics.targetHoldGens) * 100);
    this.holdFill.style.width = `${holdPct}%`;

    // Play/Pause & Speed buttons
    this.btnPlayPause.textContent = this.sim.paused ? 'Play' : 'Pause';
    this.btnPlayPause.classList.toggle('active', !this.sim.paused);
    for (const btn of this.speedButtons) {
      btn.classList.toggle('active', Number(btn.dataset.speed) === this.sim.speed);
    }

    // Selected Habitat Node Inspector
    const node = this.sim.getSelectedNode();
    const totalMosq = Math.max(
      0.01,
      node.wild + node.crisprDrive + node.daisyDrive + node.resistant
    );
    const wildPct = Math.round((node.wild / totalMosq) * 100);
    const drivePct = Math.round(((node.crisprDrive + node.daisyDrive) / totalMosq) * 100);
    const resPct = Math.round((node.resistant / totalMosq) * 100);

    this.selNodeName.textContent = node.name;
    this.selNodeBiome.textContent =
      node.daisyLinks > 0 ? `${node.biome} · Daisy ${node.daisyLinks}G` : node.biome;
    this.selNodeQBadge.style.display = node.quarantined ? 'inline-block' : 'none';

    this.selWild.textContent = `${wildPct}%`;
    this.selDrive.textContent = `${drivePct}%`;
    this.selRes.textContent = `${resPct}%`;
    this.selPred.textContent = `${Math.round(node.predators)}%`;

    // Drive & Ratio Segmented Controls
    for (const btn of this.driveButtons) {
      btn.classList.remove('active-crispr', 'active-daisy');
      if (btn.dataset.drive === this.sim.driveType) {
        btn.classList.add(this.sim.driveType === 'crispr' ? 'active-crispr' : 'active-daisy');
      }
    }
    for (const btn of this.ratioButtons) {
      btn.classList.toggle('active-ratio', btn.dataset.ratio === this.sim.releaseRatio);
    }

    // Deploy & Quarantine Action Buttons
    const rel = RELEASE_CONFIG[this.sim.releaseRatio];
    this.btnDeploy.textContent = `Deploy (${rel.cost} CR)`;
    this.btnDeploy.classList.toggle('daisy-mode', this.sim.driveType === 'daisy');
    this.btnDeploy.disabled = metrics.credits < rel.cost || metrics.outcome !== 'none';

    if (node.quarantined) {
      this.btnQuarantine.textContent = 'Lift Quarantine';
      this.btnQuarantine.classList.add('active');
    } else {
      this.btnQuarantine.textContent = `Quarantine (${SIM_CONSTANTS.QUARANTINE_ACTIVATION_COST} CR)`;
      this.btnQuarantine.classList.remove('active');
    }
  }
}
