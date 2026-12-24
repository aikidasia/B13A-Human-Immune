import { CircadianSim, TOTAL_CYCLE_HOURS } from './simulation';
import { NeuralAudio } from './audio';
import { MiniGameController } from './minigames';
import { type CircadianMode, type MiniGameType } from './types';

export class UIManager {
  private sim: CircadianSim;
  private audio: NeuralAudio;
  private miniGames: MiniGameController;

  private hudEl: HTMLElement;
  private titleEl: HTMLElement;
  private helpEl: HTMLElement;
  private endgameEl: HTMLElement;
  private dangerVignette: HTMLElement;

  private dayEl: HTMLElement;
  private clockEl: HTMLElement;
  private timelineFill: HTMLElement;

  private valFocus: HTMLElement;
  private barFocus: HTMLElement;
  private subFocus: HTMLElement;
  private cardFocus: HTMLElement;

  private valWaste: HTMLElement;
  private barWaste: HTMLElement;
  private subWaste: HTMLElement;
  private cardWaste: HTMLElement;

  private valLtm: HTMLElement;
  private barStm: HTMLElement;
  private subStm: HTMLElement;

  private valFatigue: HTMLElement;
  private barFatigue: HTMLElement;
  private subFatigue: HTMLElement;

  private statusBanner: HTMLElement;
  private purgeBtn: HTMLButtonElement;
  private pauseBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;

  private caffeineBtn: HTMLButtonElement;
  private caffeineCount: HTMLElement;
  private caffeineDesc: HTMLElement;

  private anchorBtn: HTMLButtonElement;
  private anchorCount: HTMLElement;
  private anchorDesc: HTMLElement;

  private modeButtons: NodeListOf<HTMLButtonElement>;
  private speedButtons: NodeListOf<HTMLButtonElement>;

  private bannerLockTimer = 0;
  private prevSpeedBeforePause: 1 | 2 | 3 = 1;

  constructor(sim: CircadianSim, audio: NeuralAudio, miniGames: MiniGameController) {
    this.sim = sim;
    this.audio = audio;
    this.miniGames = miniGames;

    this.hudEl = document.getElementById('hud')!;
    this.titleEl = document.getElementById('title-overlay')!;
    this.helpEl = document.getElementById('help-modal')!;
    this.endgameEl = document.getElementById('endgame-modal')!;
    this.dangerVignette = document.getElementById('danger-vignette')!;

    this.dayEl = document.getElementById('hud-day')!;
    this.clockEl = document.getElementById('hud-clock')!;
    this.timelineFill = document.getElementById('hud-timeline-fill')!;

    this.valFocus = document.getElementById('val-focus')!;
    this.barFocus = document.getElementById('bar-focus')!;
    this.subFocus = document.getElementById('sub-focus')!;
    this.cardFocus = document.getElementById('card-focus')!;

    this.valWaste = document.getElementById('val-waste')!;
    this.barWaste = document.getElementById('bar-waste')!;
    this.subWaste = document.getElementById('sub-waste')!;
    this.cardWaste = document.getElementById('card-waste')!;

    this.valLtm = document.getElementById('val-ltm')!;
    this.barStm = document.getElementById('bar-stm')!;
    this.subStm = document.getElementById('sub-stm')!;

    this.valFatigue = document.getElementById('val-fatigue')!;
    this.barFatigue = document.getElementById('bar-fatigue')!;
    this.subFatigue = document.getElementById('sub-fatigue')!;

    this.statusBanner = document.getElementById('status-banner')!;
    this.purgeBtn = document.getElementById('btn-purge-alert') as HTMLButtonElement;
    this.pauseBtn = document.getElementById('btn-pause') as HTMLButtonElement;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

    this.caffeineBtn = document.getElementById('btn-caffeine') as HTMLButtonElement;
    this.caffeineCount = document.getElementById('count-caffeine')!;
    this.caffeineDesc = document.getElementById('desc-caffeine')!;

    this.anchorBtn = document.getElementById('btn-anchor') as HTMLButtonElement;
    this.anchorCount = document.getElementById('count-anchor')!;
    this.anchorDesc = document.getElementById('desc-anchor')!;

    this.modeButtons = document.querySelectorAll('.mode-btn');
    this.speedButtons = document.querySelectorAll('[data-speed]');

    this.bindControls();
    this.syncMuteIcon();
  }

  private bindControls(): void {
    document.getElementById('btn-start')!.addEventListener('click', () => {
      this.startGame();
    });

    document.getElementById('btn-restart')!.addEventListener('click', () => {
      this.startGame();
    });

    document.getElementById('btn-help')!.addEventListener('click', () => {
      this.audio.playClick();
      this.helpEl.classList.remove('hidden');
      if (this.sim.state.speed !== 0) {
        this.prevSpeedBeforePause = this.sim.state.speed;
        this.sim.setSpeed(0);
      }
      this.render();
    });

    document.getElementById('btn-close-help')!.addEventListener('click', () => {
      this.audio.playClick();
      this.helpEl.classList.add('hidden');
      if (this.sim.state.screen === 'playing' && this.sim.state.speed === 0) {
        this.sim.setSpeed(this.prevSpeedBeforePause);
      }
      this.render();
    });

    this.pauseBtn.addEventListener('click', () => this.togglePause());

    this.speedButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const sp = Number(btn.dataset.speed) as 1 | 2 | 3;
        this.audio.playClick();
        this.prevSpeedBeforePause = sp;
        this.sim.setSpeed(sp);
        this.render();
      });
    });

    this.muteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.syncMuteIcon();
    });

    this.modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode as CircadianMode;
        this.selectMode(mode);
      });
    });

    this.caffeineBtn.addEventListener('click', () => {
      if (this.sim.useCaffeine()) {
        this.audio.playToolUse('caffeine');
        this.showBanner('Caffeine Patch applied! +Focus & slower fatigue (6h)', false, 3.0);
        this.render();
      }
    });

    this.anchorBtn.addEventListener('click', () => {
      if (this.sim.useAnchor()) {
        this.audio.playToolUse('anchor');
        this.showBanner('Memory Anchor locked! Short-Term Memories protected (8h)', false, 3.0);
        this.render();
      }
    });

    this.purgeBtn.addEventListener('click', () => {
      if (this.sim.state.screen === 'playing' && !this.sim.state.miniGameActive) {
        this.launchMiniGame(this.sim.nextMiniGameType());
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyM') {
        this.audio.toggleMute();
        this.syncMuteIcon();
        return;
      }
      if (this.sim.state.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.sim.state.screen !== 'playing' || this.sim.state.miniGameActive) return;

      if (e.code === 'Digit1') this.selectMode('study');
      else if (e.code === 'Digit2') this.selectMode('deep');
      else if (e.code === 'Digit3') this.selectMode('rem');
      else if (e.code === 'KeyQ') this.caffeineBtn.click();
      else if (e.code === 'KeyE') this.anchorBtn.click();
      else if (e.code === 'Space') {
        e.preventDefault();
        this.togglePause();
      }
    });
  }

  public startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.miniGames.forceClose();
    this.sim.reset(true);
    this.titleEl.classList.add('hidden');
    this.endgameEl.classList.add('hidden');
    this.helpEl.classList.add('hidden');
    this.hudEl.classList.remove('hidden');
    this.showBanner('Day 1 Morning · Tap glowing cortical nodes or switch sleep modes anytime', false, 4.0);
    this.render();
  }

  public selectMode(mode: CircadianMode): void {
    if (this.sim.state.screen !== 'playing' || this.sim.state.miniGameActive) return;
    this.audio.unlockAndStartBgm();
    this.sim.setMode(mode);
    if (mode === 'study') {
      this.audio.playClick();
      this.showBanner('Wakeful Study: Generating Short-Term Memories (+STM)', false, 2.5);
    } else if (mode === 'deep') {
      this.audio.playFlushWhoosh();
      this.showBanner('Deep Sleep: Brain cells shrink — CSF waves flushing Beta-Amyloid!', false, 2.8);
    } else {
      this.audio.playRemChime();
      this.showBanner('REM Sleep: Consolidating Short-Term Memories into Long-Term Score', false, 2.8);
    }
    this.render();
  }

  public togglePause(): void {
    if (this.sim.state.screen !== 'playing' || this.sim.state.miniGameActive) return;
    this.audio.playClick();
    if (this.sim.state.speed === 0) {
      this.sim.setSpeed(this.prevSpeedBeforePause);
    } else {
      this.prevSpeedBeforePause = this.sim.state.speed;
      this.sim.setSpeed(0);
    }
    this.render();
  }

  public launchMiniGame(type: MiniGameType): void {
    this.sim.state.miniGameActive = true;
    this.miniGames.start(type, (success, summary) => {
      this.sim.resolveMiniGame(success);
      this.showBanner(summary, !success, 3.8);
      this.render();
    });
  }

  public showBanner(text: string, warning = false, duration = 2.5): void {
    this.statusBanner.textContent = text;
    this.statusBanner.classList.toggle('warning', warning);
    this.bannerLockTimer = duration;
  }

  public showEndgame(): void {
    const s = this.sim.state;
    this.miniGames.forceClose();
    this.endgameEl.classList.remove('hidden');

    const kicker = document.getElementById('end-kicker')!;
    const title = document.getElementById('end-title')!;
    const desc = document.getElementById('end-desc')!;

    if (s.outcome === 'win') {
      this.audio.playSuccess();
      kicker.textContent = '72-Hour Cycle Complete';
      title.textContent = 'CIRCADIAN HARMONY';
      desc.textContent = `You guided the cortex through all 72 hours with ${Math.round(s.ltm)} consolidated memories and ${Math.round(s.focus)}% final focus.`;
    } else {
      this.audio.playCollapse();
      kicker.textContent = `Neural Collapse at ${s.hours.toFixed(1)}h`;
      title.textContent = 'SYNAPTIC COLLAPSE';
      desc.textContent = s.collapseReason || 'Extreme sleep deprivation overwhelmed the cortex.';
    }

    document.getElementById('end-score')!.textContent = String(s.score);
    document.getElementById('end-grade')!.textContent = s.grade;
    document.getElementById('end-ltm')!.textContent = String(Math.round(s.ltm));
    document.getElementById('end-mg')!.textContent = String(s.miniGamesCleared);
  }

  private syncMuteIcon(): void {
    const muted = this.audio.isMuted();
    this.muteBtn.textContent = muted ? 'MUTE' : 'SFX';
    this.muteBtn.classList.toggle('active', !muted);
  }

  public render(dt = 0): void {
    const s = this.sim.state;
    if (this.bannerLockTimer > 0) {
      this.bannerLockTimer = Math.max(0, this.bannerLockTimer - dt);
    }

    // Clock & timeline
    const tod = this.sim.getTimeOfDay();
    const hh = String(Math.floor(tod.clockHour)).padStart(2, '0');
    const mm = String(Math.floor((tod.clockHour % 1) * 60)).padStart(2, '0');
    this.dayEl.textContent = `DAY ${tod.day} · ${tod.label}`;
    this.clockEl.textContent = `${hh}:${mm} · ${s.hours.toFixed(1)}/72h`;
    this.timelineFill.style.width = `${(s.hours / TOTAL_CYCLE_HOURS) * 100}%`;

    // Focus meter
    const focusInt = Math.round(s.focus);
    this.valFocus.textContent = `${focusInt}%`;
    this.barFocus.style.width = `${focusInt}%`;
    this.subFocus.textContent = focusInt >= 70 ? 'Sharp Reaction' : focusInt >= 35 ? 'Sluggish' : 'Near Collapse!';
    this.cardFocus.classList.toggle('danger', focusInt < 30);

    // Waste meter
    const wasteInt = Math.round(s.waste);
    this.valWaste.textContent = `${wasteInt}%`;
    this.barWaste.style.width = `${wasteInt}%`;
    this.subWaste.textContent =
      wasteInt >= 70 ? 'CRITICAL PLAQUE!' : wasteInt >= 45 ? 'Accumulating' : 'Clear Cortex';
    this.cardWaste.classList.toggle('danger', wasteInt >= 65);

    // Warning red vignette + warning pulse
    if (s.screen === 'playing' && s.waste >= 62) {
      const ratio = Math.min(1, (s.waste - 62) / 34);
      this.dangerVignette.style.opacity = String(0.35 + ratio * 0.65);
      if (s.waste >= 70 && !s.miniGameActive) {
        this.audio.playWarningPulse();
      }
    } else {
      this.dangerVignette.style.opacity = '0';
    }

    // Memory meter
    this.valLtm.textContent = `${Math.round(s.ltm)} LTM`;
    this.barStm.style.width = `${Math.round(s.stm)}%`;
    this.subStm.textContent =
      s.anchorRemainingH > 0
        ? `STM: ${Math.round(s.stm)} (Anchored)`
        : `STM Buffer: ${Math.round(s.stm)}`;

    // Fatigue meter
    const fatInt = Math.round(s.fatigue);
    this.valFatigue.textContent = `${fatInt}%`;
    this.barFatigue.style.width = `${fatInt}%`;
    this.subFatigue.textContent = fatInt >= 75 ? 'Exhausted' : fatInt >= 45 ? 'Drowsy' : 'Rested';

    // Contextual status banner (when not locked by recent toast)
    if (this.bannerLockTimer <= 0 && s.screen === 'playing') {
      if (s.waste >= 68) {
        this.statusBanner.textContent = '⚠ HIGH BETA-AMYLOID! Switch to Deep Sleep (2) or Purge Overload!';
        this.statusBanner.classList.add('warning');
      } else if (s.stm >= 60 && s.mode !== 'rem') {
        this.statusBanner.textContent = 'Short-Term Memory full — enter REM Sleep (3) to consolidate score!';
        this.statusBanner.classList.remove('warning');
      } else if (tod.isNight && s.mode === 'study') {
        this.statusBanner.textContent = 'Night Circadian Window: Deep Sleep & REM gain +25% bonus efficiency.';
        this.statusBanner.classList.remove('warning');
      } else {
        this.statusBanner.textContent =
          s.mode === 'study'
            ? 'Wakeful Study · Tap cortical nodes for instant +STM bursts'
            : s.mode === 'deep'
              ? 'Deep Sleep · Brain cells shrunk — CSF waves flushing metabolic waste'
              : 'REM Sleep · Converting Short-Term Memories into permanent LTM score';
        this.statusBanner.classList.remove('warning');
      }
    }

    // Manual Purge button appears when waste >= 38% so player can proactively trigger a mini-game
    this.purgeBtn.style.display =
      s.screen === 'playing' && !s.miniGameActive && s.waste >= 38 ? 'inline-flex' : 'none';

    // Mode & Speed active states
    this.modeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === s.mode);
    });
    this.pauseBtn.classList.toggle('active', s.speed === 0);
    this.pauseBtn.textContent = s.speed === 0 ? '▶' : '⏸';
    this.speedButtons.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.speed) === s.speed);
    });

    // Tools
    this.caffeineCount.textContent = String(s.caffeineCharges);
    this.caffeineBtn.classList.toggle('active', s.caffeineRemainingH > 0);
    this.caffeineBtn.disabled = s.caffeineCharges <= 0 && s.caffeineRemainingH <= 0;
    this.caffeineDesc.textContent =
      s.caffeineRemainingH > 0 ? `Active ${s.caffeineRemainingH.toFixed(1)}h` : '+Focus · Delays Sleep';

    this.anchorCount.textContent = String(s.anchorCharges);
    this.anchorBtn.classList.toggle('active', s.anchorRemainingH > 0);
    this.anchorBtn.disabled = s.anchorCharges <= 0 && s.anchorRemainingH <= 0;
    this.anchorDesc.textContent =
      s.anchorRemainingH > 0 ? `Shield ${s.anchorRemainingH.toFixed(1)}h` : 'Protects STM · +REM';
  }
}
