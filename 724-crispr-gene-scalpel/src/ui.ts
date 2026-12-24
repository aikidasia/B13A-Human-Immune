import { computePurityRank } from './data/genes';
import { sound } from './audio';
import type { GearId, HudSnapshot, RnaBase, RunStats, SaveData } from './types';

export interface UiHandlers {
  onSelectGear: (gear: GearId) => void;
  onStartRun: () => void;
  onInputBase: (base: RnaBase) => void;
  onCutOrSplice: () => void;
  onPulseClear: () => void;
  onTogglePause: () => void;
  onReturnToGearLab: () => void;
}

export class GameUi {
  private titleOverlay = document.getElementById('title-overlay')!;
  private hudOverlay = document.getElementById('hud-overlay')!;
  private pauseOverlay = document.getElementById('pause-overlay')!;
  private gameoverOverlay = document.getElementById('gameover-overlay')!;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
  private btnRestartPause = document.getElementById('btn-restart-pause') as HTMLButtonElement;
  private btnGearPause = document.getElementById('btn-gear-pause') as HTMLButtonElement;
  private btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;
  private btnChangeGear = document.getElementById('btn-change-gear') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnCut = document.getElementById('btn-cut') as HTMLButtonElement;
  private btnPulse = document.getElementById('btn-pulse') as HTMLButtonElement;

  private cutMain = document.getElementById('cut-main')!;
  private cutSub = document.getElementById('cut-sub')!;
  private pulseSub = document.getElementById('pulse-sub')!;
  private titleControlsStrip = document.getElementById('title-controls-strip')!;
  private titleBestBadge = document.getElementById('title-best-badge')!;

  private hudStageLabel = document.getElementById('hud-stage-label')!;
  private hudGeneName = document.getElementById('hud-gene-name')!;
  private hudPurityVal = document.getElementById('hud-purity-val')!;
  private hudPurityFill = document.getElementById('hud-purity-fill')!;
  private hudShieldPlate = document.getElementById('hud-shield-plate')!;
  private hudShieldVal = document.getElementById('hud-shield-val')!;
  private hudScoreVal = document.getElementById('hud-score-val')!;
  private hudComboVal = document.getElementById('hud-combo-val')!;
  private hudGrnaCount = document.getElementById('hud-grna-count')!;
  private hudGrnaCells = document.getElementById('hud-grna-cells')!;
  private hudStatusBanner = document.getElementById('hud-status-banner')!;

  private gearCards = Array.from(document.querySelectorAll<HTMLButtonElement>('.gear-card'));
  private baseButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.base-btn'));

  private isTouchDevice = false;

  constructor(private handlers: UiHandlers) {
    this.isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.applyControlCopy();
    this.bindEvents();
    this.updateMuteLabel();
  }

  private applyControlCopy(): void {
    if (this.isTouchDevice) {
      this.titleControlsStrip.innerHTML =
        '<span><strong>TAP A / U / C / G</strong> Match Base</span>' +
        '<span><strong>TAP CAS9 CUT</strong> Cut &amp; Splice</span>' +
        '<span><strong>TAP BLOCKER</strong> Clear Viral Shield</span>';
      this.pulseSub.textContent = 'TAP BLOCKER';
    } else {
      this.titleControlsStrip.innerHTML =
        '<span><strong>A / U(T) / C / G</strong> Match Base</span>' +
        '<span><strong>SPACE</strong> Cas9 Cut &amp; Splice</span>' +
        '<span><strong>E / Click</strong> Clear Viral Blocker</span>';
      this.pulseSub.textContent = 'KEY E / CLICK';
    }
  }

  private bindEvents(): void {
    this.gearCards.forEach((card) => {
      card.addEventListener('click', () => {
        const gear = (card.dataset.gear === 'shield' ? 'shield' : 'booster') as GearId;
        this.setSelectedGear(gear);
        sound.playUi();
        this.handlers.onSelectGear(gear);
      });
    });

    this.btnStart.addEventListener('click', () => {
      this.handlers.onStartRun();
    });

    this.btnPlayAgain.addEventListener('click', () => {
      this.gameoverOverlay.classList.add('hidden');
      this.handlers.onStartRun();
    });

    this.btnChangeGear.addEventListener('click', () => {
      this.gameoverOverlay.classList.add('hidden');
      this.titleOverlay.classList.remove('hidden');
      this.hudOverlay.classList.add('hidden');
      sound.playUi();
      this.handlers.onReturnToGearLab();
    });

    this.btnPause.addEventListener('click', () => {
      sound.playUi();
      this.handlers.onTogglePause();
    });

    this.btnResume.addEventListener('click', () => {
      sound.playUi();
      this.handlers.onTogglePause();
    });

    this.btnRestartPause.addEventListener('click', () => {
      this.pauseOverlay.classList.add('hidden');
      this.handlers.onStartRun();
    });

    this.btnGearPause.addEventListener('click', () => {
      this.pauseOverlay.classList.add('hidden');
      this.titleOverlay.classList.remove('hidden');
      this.hudOverlay.classList.add('hidden');
      sound.playUi();
      this.handlers.onReturnToGearLab();
    });

    this.btnMute.addEventListener('click', () => {
      sound.toggleMute();
      this.updateMuteLabel();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key.toLowerCase() === 'm' && !e.repeat) {
        sound.toggleMute();
        this.updateMuteLabel();
      }
    });

    this.baseButtons.forEach((btn) => {
      const base = btn.dataset.rna as RnaBase;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        setTimeout(() => btn.classList.remove('pressed'), 100);
        this.handlers.onInputBase(base);
      });
    });

    this.btnCut.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.handlers.onCutOrSplice();
    });

    this.btnPulse.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.handlers.onPulseClear();
    });
  }

  public setReady(): void {
    this.btnStart.disabled = false;
  }

  public setSelectedGear(gear: GearId): void {
    this.gearCards.forEach((c) => {
      c.classList.toggle('selected', c.dataset.gear === gear);
    });
  }

  public updateRecords(save: SaveData): void {
    if (save.bestScore > 0) {
      this.titleBestBadge.textContent = `BEST: ${save.bestScore.toLocaleString()} • RANK ${save.bestRank ?? 'C'}`;
    } else {
      this.titleBestBadge.textContent = 'BEST: -- • RANK --';
    }
  }

  private updateMuteLabel(): void {
    this.btnMute.textContent = sound.isMuted() ? 'OFF' : 'SFX';
  }

  public setPaused(paused: boolean): void {
    this.pauseOverlay.classList.toggle('hidden', !paused);
  }

  public updateHud(snap: HudSnapshot): void {
    const inGame =
      snap.phase === 'playing' ||
      snap.phase === 'splicing' ||
      snap.phase === 'stage_clear' ||
      snap.phase === 'paused';

    this.titleOverlay.classList.toggle('hidden', snap.phase !== 'title');
    this.hudOverlay.classList.toggle('hidden', !inGame);

    if (!inGame) return;

    this.hudStageLabel.textContent = `GENE ${snap.stageIndex + 1} / ${snap.totalStages}`;
    this.hudGeneName.textContent = snap.geneName;
    this.hudPurityVal.textContent = `${snap.purity}%`;
    this.hudPurityFill.style.width = `${snap.purity}%`;
    this.hudPurityFill.classList.toggle('low', snap.purity < 40);

    this.hudShieldPlate.classList.toggle('hidden', snap.gear !== 'shield');
    this.hudShieldVal.textContent = `${snap.shields}`;

    this.hudScoreVal.textContent = snap.score.toLocaleString();
    this.hudComboVal.textContent = `x${Math.max(1, snap.combo)}`;
    this.hudGrnaCount.textContent = `${snap.matchedCount} / ${snap.requiredCount} LOCKED`;

    // Build / update 20-nt guide-RNA cells + PAM marker
    const totalCells = snap.grnaCells.length + 1;
    if (this.hudGrnaCells.childElementCount !== totalCells) {
      this.hudGrnaCells.innerHTML = '';
      for (let i = 0; i < totalCells; i++) {
        const div = document.createElement('div');
        div.className = 'grna-cell';
        this.hudGrnaCells.appendChild(div);
      }
    }
    for (let i = 0; i < snap.grnaCells.length; i++) {
      const cell = snap.grnaCells[i];
      const el = this.hudGrnaCells.children[i] as HTMLElement;
      el.textContent = cell.base;
      el.className = 'grna-cell';
      if (cell.kind === 'mutated') {
        if (cell.matched) {
          el.classList.add('target-locked');
        } else if (cell.active) {
          el.classList.add('target-active');
        } else {
          el.classList.add('target-pending');
        }
      }
    }
    const pamEl = this.hudGrnaCells.children[snap.grnaCells.length] as HTMLElement;
    pamEl.textContent = snap.pamTag;
    pamEl.className = 'grna-cell pam-cell';
    pamEl.style.flex = '2.4 1 0';

    // Status banner
    this.hudStatusBanner.textContent = snap.statusText;
    this.hudStatusBanner.className = 'status-banner';
    if (snap.statusTone !== 'normal') {
      this.hudStatusBanner.classList.add(snap.statusTone);
    }

    // Highlight next complementary base button subtly to keep matching snappy & readable
    this.baseButtons.forEach((btn) => {
      const rna = btn.dataset.rna as RnaBase;
      btn.classList.toggle('hint-glow', snap.phase === 'playing' && snap.nextExpectedRna === rna);
    });

    // Dynamic Cas9 Cut / Splice button
    this.btnCut.classList.remove('ready', 'splice');
    if (snap.phase === 'splicing') {
      this.btnCut.classList.add('splice');
      this.cutMain.textContent = 'SPLICE REPAIR!';
      this.cutSub.textContent = this.isTouchDevice ? 'TAP TO INSERT' : 'PRESS SPACE';
    } else if (snap.allMatched && snap.pamAligned) {
      this.btnCut.classList.add('ready');
      this.cutMain.textContent = 'PAM LOCK — CUT!';
      this.cutSub.textContent = this.isTouchDevice ? 'TAP NOW!' : 'PRESS SPACE NOW!';
    } else {
      this.cutMain.textContent = 'CAS9 CUT';
      this.cutSub.textContent = this.isTouchDevice ? 'AT PAM TAG' : 'SPACE AT PAM TAG';
    }

    // Viral blocker pulse clear button glow
    this.btnPulse.classList.toggle('blocker-active', snap.hasActiveBlocker);
  }

  public showGameOver(stats: RunStats): void {
    this.hudOverlay.classList.add('hidden');
    this.pauseOverlay.classList.add('hidden');
    this.gameoverOverlay.classList.remove('hidden');

    const { rank, title, summary } = computePurityRank(stats.purity, stats.offTargetCuts, stats.victory);

    document.getElementById('report-kicker')!.textContent = stats.victory ? 'GENETIC PURITY REPORT' : 'SEQUENCE ABORTED';
    document.getElementById('report-title')!.textContent = stats.victory ? 'GENOME RESTORED' : 'MUTATION CASCADE';
    document.getElementById('report-rank-title')!.textContent = title;
    document.getElementById('report-summary')!.textContent = summary;
    document.getElementById('report-rank-letter')!.textContent = rank;

    const circle = document.getElementById('report-rank-circle')!;
    const rankColor = rank === 'S' ? '#00ffa6' : rank === 'A' ? '#00f0ff' : rank === 'B' ? '#ffb020' : '#ff3b5c';
    circle.style.borderColor = rankColor;
    circle.style.boxShadow = `0 0 26px ${rankColor}88`;

    document.getElementById('stat-score')!.textContent = stats.score.toLocaleString();
    document.getElementById('stat-purity')!.textContent = `${stats.purity}%`;
    document.getElementById('stat-offtarget')!.textContent = `${stats.offTargetCuts}`;
    document.getElementById('stat-blockers')!.textContent = `${stats.blockersCleared}`;
  }
}
