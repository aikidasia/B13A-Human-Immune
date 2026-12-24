import { TOOL_COSTS, getShieldTier } from './config';
import { BastionAudio } from './audio';
import { BastionSimulation } from './simulation';
import { GameSnapshot, ToolId } from './types';

export class BastionUI {
  private sim: BastionSimulation;
  private audio: BastionAudio;

  private topHud = document.getElementById('top-hud')!;
  private bottomHud = document.getElementById('bottom-hud')!;
  private titleModal = document.getElementById('title-modal')!;
  private summaryModal = document.getElementById('summary-modal')!;
  private alertBanner = document.getElementById('alert-banner')!;

  private hudMonth = document.getElementById('hud-month')!;
  private hudTimelineFill = document.getElementById('hud-timeline-fill')!;
  private hudRp = document.getElementById('hud-rp')!;
  private hudIncome = document.getElementById('hud-income')!;
  private hudCoverage = document.getElementById('hud-coverage')!;
  private hudBastions = document.getElementById('hud-bastions')!;
  private hudIntegrity = document.getElementById('hud-integrity')!;
  private hudRisk = document.getElementById('hud-risk')!;
  private hudActiveOutbreaks = document.getElementById('hud-active-outbreaks')!;

  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private costResearch = document.getElementById('cost-research')!;
  private descResearch = document.getElementById('desc-research')!;
  private descVaccinate = document.getElementById('desc-vaccinate')!;

  private inspName = document.getElementById('insp-name')!;
  private inspTier = document.getElementById('insp-tier')!;
  private inspCov = document.getElementById('insp-cov')!;
  private inspMem = document.getElementById('insp-mem')!;
  private inspRsk = document.getElementById('insp-rsk')!;

  private summaryEyebrow = document.getElementById('summary-eyebrow')!;
  private summaryTitle = document.getElementById('summary-title')!;
  private summaryCopy = document.getElementById('summary-copy')!;
  private statMemory = document.getElementById('stat-memory')!;
  private statPeakCov = document.getElementById('stat-peak-cov')!;
  private statContained = document.getElementById('stat-contained')!;
  private statBastions = document.getElementById('stat-bastions')!;

  private toolButtons: HTMLButtonElement[] = [];

  constructor(sim: BastionSimulation, audio: BastionAudio) {
    this.sim = sim;
    this.audio = audio;

    // Device-aware control hint
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const hint = document.getElementById('controls-hint');
    if (hint && isCoarse) {
      hint.textContent = 'Tap an action tool below, then tap any sector to deploy';
    }

    this.toolButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tool-btn'));
    for (const btn of this.toolButtons) {
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        const tool = btn.dataset.tool as ToolId;
        this.sim.selectTool(tool);
      });
    }

    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('shield_up', 0.7);
      this.sim.start();
    });

    this.btnRestart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('shield_up', 0.7);
      this.sim.reset('playing');
    });

    this.btnPause.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.togglePause();
    });

    this.btnSpeed.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.toggleSpeed();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.syncMuteLabel();
    });

    window.addEventListener('keydown', (ev) => {
      if (ev.code === 'KeyM') {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.syncMuteLabel();
      }
    });

    this.syncMuteLabel();
  }

  private syncMuteLabel(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    this.btnMute.classList.toggle('active', !muted);
  }

  render(snap: GameSnapshot): void {
    const playing = snap.screen === 'playing';
    const isTitle = snap.screen === 'title';
    const isOver = snap.screen === 'gameover';

    this.topHud.classList.toggle('hidden', !playing);
    this.bottomHud.classList.toggle('hidden', !playing);
    this.titleModal.classList.toggle('hidden', !isTitle);
    this.summaryModal.classList.toggle('hidden', !isOver);

    // Top HUD values
    const mStr = String(snap.monthDisplay).padStart(2, '0');
    this.hudMonth.textContent = `M${mStr} / ${snap.totalMonths}`;
    this.hudTimelineFill.style.width = `${Math.min(100, (snap.monthFloat / snap.totalMonths) * 100)}%`;

    this.hudRp.textContent = `${snap.rp} RP`;
    this.hudIncome.textContent = `+${snap.monthlyIncome}/mo`;

    this.hudCoverage.textContent = `${snap.avgCoverage}%`;
    this.hudCoverage.style.color =
      snap.avgCoverage >= 95 ? '#34d399' : snap.avgCoverage >= 70 ? '#fde047' : '#fb7185';
    this.hudBastions.textContent = `${snap.bastionCount}/12 at 95%+`;

    this.hudIntegrity.textContent = `${snap.avgIntegrity}%`;
    this.hudIntegrity.style.color =
      snap.avgIntegrity >= 70 ? '#34d399' : snap.avgIntegrity >= 50 ? '#fde047' : '#fb7185';

    this.hudRisk.textContent = `${snap.avgSecondaryRisk}%`;
    this.hudRisk.style.color =
      snap.avgSecondaryRisk >= 40 ? '#fb7185' : snap.avgSecondaryRisk >= 22 ? '#fde047' : '#38bdf8';
    this.hudActiveOutbreaks.textContent =
      snap.activeOutbreaks === 1 ? '1 active' : `${snap.activeOutbreaks} active`;

    // Controls state
    this.btnPause.textContent = snap.paused ? 'PLAY' : 'PAUSE';
    this.btnPause.classList.toggle('active', snap.paused);
    this.btnSpeed.textContent = `${snap.speed}x`;
    this.btnSpeed.classList.toggle('active', snap.speed === 2);

    // Banner
    if (playing && snap.bannerText) {
      this.alertBanner.textContent = snap.bannerText;
      this.alertBanner.className = `visible ${snap.bannerKind === 'info' ? '' : snap.bannerKind}`;
    } else {
      this.alertBanner.className = '';
    }

    // Tool palette states
    const vaxGain = 12 + snap.research.vaccineEfficacy * 3;
    this.descVaccinate.textContent = `+${vaxGain}% toward 95%`;

    if (snap.nextResearchCost > 0) {
      this.costResearch.textContent = `${snap.nextResearchCost} RP`;
      this.descResearch.textContent = `L${snap.research.totalLevel} · ${snap.nextResearchLabel}`;
    } else {
      this.costResearch.textContent = 'MAX';
      this.descResearch.textContent = 'All 6 upgrades active';
    }

    for (const btn of this.toolButtons) {
      const tool = btn.dataset.tool as ToolId;
      btn.classList.toggle('selected', tool === snap.selectedTool && tool !== 'research');
      const cost = tool === 'research' ? snap.nextResearchCost : TOOL_COSTS[tool];
      const unavailable = (tool === 'research' && cost === 0) || snap.rp < cost;
      btn.classList.toggle('disabled', unavailable);
    }

    // Selected sector inspector
    const sec = snap.sectors[snap.selectedSectorId];
    if (sec) {
      const tier = getShieldTier(sec.coverage);
      this.inspName.textContent = sec.name;
      this.inspCov.textContent = `${Math.round(sec.coverage)}%`;
      this.inspMem.textContent = `${Math.round(sec.integrity)}%`;
      this.inspRsk.textContent = `${Math.round(sec.secondaryRisk)}%`;

      if (tier === 'bastion') {
        this.inspTier.textContent = '95%+ HERD SHIELD';
        this.inspTier.className = 'insp-badge badge-herd';
      } else if (tier === 'partial') {
        this.inspTier.textContent = '70–94% PARTIAL';
        this.inspTier.className = 'insp-badge badge-part';
      } else {
        this.inspTier.textContent = '<70% VULNERABLE';
        this.inspTier.className = 'insp-badge badge-vuln';
      }
    }

    // Summary modal
    if (isOver) {
      this.summaryEyebrow.textContent = snap.stats.victory
        ? '24-Month Simulation Complete'
        : 'Archive Integrity Critical';
      this.summaryTitle.textContent = snap.stats.victory ? 'ARCHIVE PRESERVED' : 'ARCHIVE COLLAPSE';
      this.summaryCopy.textContent = snap.stats.endReason;
      this.statMemory.textContent = `${snap.avgIntegrity}%`;
      this.statPeakCov.textContent = `${Math.round(snap.stats.peakCoverage)}%`;
      this.statContained.textContent = String(snap.stats.outbreaksContained);
      this.statBastions.textContent = `${snap.bastionCount} / 12`;
    }
  }
}
