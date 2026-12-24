import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { ConsoleAudio } from './audio';
import { CytokineSimulation } from './simulation';
import { FailureCause, SaveRecord, SimSnapshot } from './types';
import { WAVES } from './waves';

const DEFAULT_RECORD: SaveRecord = {
  highScore: 0,
  bestWave: 0,
  victories: 0,
};

export class ConsoleHUD {
  private readonly sim: CytokineSimulation;
  private readonly audio: ConsoleAudio;
  private record: SaveRecord = { ...DEFAULT_RECORD };

  private bannerTimer: number | null = null;
  private gamepadRaf: number | null = null;
  private prevGamepadFlush = false;
  private prevGamepadPause = false;
  private unsubAutoSave?: () => void;

  // DOM elements
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private overlayTitle = document.getElementById('overlay-title')!;
  private overlayPause = document.getElementById('overlay-pause')!;
  private overlayEnd = document.getElementById('overlay-end')!;
  private statusBanner = document.getElementById('status-banner')!;

  private waveCounter = document.getElementById('wave-counter')!;
  private waveName = document.getElementById('wave-name')!;
  private waveBarFill = document.getElementById('wave-bar-fill')!;
  private homeostasisMult = document.getElementById('homeostasis-mult')!;
  private homeostasisFill = document.getElementById('homeostasis-fill')!;
  private scoreVal = document.getElementById('score-val')!;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
  private btnPauseRestart = document.getElementById('btn-pause-restart') as HTMLButtonElement;
  private btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;

  private btnTreg = document.getElementById('btn-treg') as HTMLButtonElement;
  private btnBoost = document.getElementById('btn-boost') as HTMLButtonElement;
  private btnFlush = document.getElementById('btn-flush') as HTMLButtonElement;

  private tregPct = document.getElementById('treg-pct')!;
  private tregBar = document.getElementById('treg-bar')!;
  private boostState = document.getElementById('boost-state')!;
  private boostBar = document.getElementById('boost-bar')!;
  private flushStatus = document.getElementById('flush-status')!;
  private flushBar = document.getElementById('flush-bar')!;

  private titleRecord = document.getElementById('title-record')!;
  private endEyebrow = document.getElementById('end-eyebrow')!;
  private endTitle = document.getElementById('end-title')!;
  private endReason = document.getElementById('end-reason')!;
  private endScore = document.getElementById('end-score')!;
  private endWaves = document.getElementById('end-waves')!;
  private endBest = document.getElementById('end-best')!;

  constructor(sim: CytokineSimulation, audio: ConsoleAudio) {
    this.sim = sim;
    this.audio = audio;

    this.bindDOM();
    this.bindKeyboard();
    this.bindSimulationEvents();
    this.startGamepadPolling();
    this.hydrateSave();
    this.updateMuteLabel();
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<Partial<SaveRecord>>('cytokine_records', DEFAULT_RECORD);
      this.record = {
        highScore: Number.isFinite(loaded?.highScore) ? Number(loaded.highScore) : 0,
        bestWave: Number.isFinite(loaded?.bestWave) ? Number(loaded.bestWave) : 0,
        victories: Number.isFinite(loaded?.victories) ? Number(loaded.victories) : 0,
      };
      this.refreshTitleRecord();
    } catch {
      // ignore storage errors
    }

    this.unsubAutoSave = registerAutoSave(
      () => ({
        cytokine_records: {
          highScore: Math.max(this.record.highScore, Math.round(this.sim.score)),
          bestWave: Math.max(this.record.bestWave, this.sim.waveIndex + 1),
          victories: this.record.victories,
        },
      }),
      { intervalMs: 12000 },
    );
  }

  private refreshTitleRecord(): void {
    const best = this.record.highScore;
    this.titleRecord.textContent =
      best > 0
        ? `BEST SCORE: ${best}  |  BEST WAVE: ${this.record.bestWave}/${WAVES.length}`
        : 'HOMEOSTASIS ZONE BUILDS BONUS T-REG RESERVE';
  }

  private persistRunRecord(victory: boolean): void {
    const score = Math.round(this.sim.score);
    const waveReached = victory ? WAVES.length : this.sim.waveIndex + 1;
    let changed = false;
    if (score > this.record.highScore) {
      this.record.highScore = score;
      changed = true;
    }
    if (waveReached > this.record.bestWave) {
      this.record.bestWave = waveReached;
      changed = true;
    }
    if (victory) {
      this.record.victories += 1;
      changed = true;
    }
    if (changed) {
      void saveState('cytokine_records', this.record);
      this.refreshTitleRecord();
    }
  }

  private bindDOM(): void {
    const startRun = () => {
      this.audio.unlockAndStartBgm();
      this.sim.startNewRun();
      const firstWave = WAVES[0];
      this.showBanner(`WAVE 1: ${firstWave.name}`, 'cyan', 2600);
    };

    this.btnStart.addEventListener('click', startRun);
    this.btnRetry.addEventListener('click', startRun);
    this.btnPauseRestart.addEventListener('click', startRun);

    this.btnResume.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.resume();
    });

    this.btnPause.addEventListener('click', () => {
      if (this.sim.screen === 'playing') this.sim.pause();
      else if (this.sim.screen === 'paused') this.sim.resume();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    // Holdable T-Reg Brake button (mouse + touch)
    const setTreg = (active: boolean) => {
      if (active) this.audio.unlockAndStartBgm();
      this.sim.setControls({ tregHold: active });
      this.btnTreg.classList.toggle('active', active);
    };
    this.btnTreg.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      setTreg(true);
    });
    this.btnTreg.addEventListener('pointerup', () => setTreg(false));
    this.btnTreg.addEventListener('pointerleave', () => setTreg(false));
    this.btnTreg.addEventListener('pointercancel', () => setTreg(false));

    // Holdable Boost Attack button (mouse + touch)
    const setBoost = (active: boolean) => {
      if (active) this.audio.unlockAndStartBgm();
      this.sim.setControls({ boostHold: active });
      this.btnBoost.classList.toggle('active', active);
    };
    this.btnBoost.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      setBoost(true);
    });
    this.btnBoost.addEventListener('pointerup', () => setBoost(false));
    this.btnBoost.addEventListener('pointerleave', () => setBoost(false));
    this.btnBoost.addEventListener('pointercancel', () => setBoost(false));

    // Tap Emergency Flush button
    this.btnFlush.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.audio.unlockAndStartBgm();
      if (this.sim.triggerFlush()) {
        navigator.vibrate?.(25);
      }
    });
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const code = e.code;

      if (this.sim.screen === 'title' && (code === 'Enter' || code === 'Space')) {
        e.preventDefault();
        this.btnStart.click();
        return;
      }

      if (code === 'KeyP' || code === 'Escape') {
        if (this.sim.screen === 'playing') this.sim.pause();
        else if (this.sim.screen === 'paused') this.sim.resume();
        return;
      }

      if (code === 'KeyM') {
        this.audio.toggleMute();
        this.updateMuteLabel();
        return;
      }

      if (this.sim.screen !== 'playing') return;

      if (code === 'KeyA' || code === 'ArrowLeft' || code === 'Space') {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.sim.setControls({ tregHold: true });
        this.btnTreg.classList.add('active');
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.sim.setControls({ boostHold: true });
        this.btnBoost.classList.add('active');
      } else if (code === 'KeyE' || code === 'KeyF') {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.sim.triggerFlush();
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'KeyA' || code === 'ArrowLeft' || code === 'Space') {
        this.sim.setControls({ tregHold: false });
        this.btnTreg.classList.remove('active');
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        this.sim.setControls({ boostHold: false });
        this.btnBoost.classList.remove('active');
      }
    });
  }

  private startGamepadPolling(): void {
    const poll = () => {
      if (this.sim.screen === 'playing' && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const pad = pads?.[0];
        if (pad) {
          const axisX = pad.axes[0] ?? 0;
          const tregDown = Boolean(pad.buttons[0]?.pressed || pad.buttons[4]?.pressed || axisX < -0.4);
          const boostDown = Boolean(pad.buttons[1]?.pressed || pad.buttons[5]?.pressed || axisX > 0.4);
          const flushDown = Boolean(pad.buttons[2]?.pressed || pad.buttons[3]?.pressed);
          const pauseDown = Boolean(pad.buttons[9]?.pressed);

          if (tregDown || boostDown) {
            this.sim.setControls({ tregHold: tregDown, boostHold: boostDown });
          }
          if (flushDown && !this.prevGamepadFlush) {
            this.sim.triggerFlush();
          }
          if (pauseDown && !this.prevGamepadPause) {
            this.sim.pause();
          }
          this.prevGamepadFlush = flushDown;
          this.prevGamepadPause = pauseDown;
        }
      }
      this.gamepadRaf = requestAnimationFrame(poll);
    };
    this.gamepadRaf = requestAnimationFrame(poll);
  }

  private bindSimulationEvents(): void {
    this.sim.on('stateChange', (snap) => this.render(snap));
    this.sim.on('tregDeploy', () => this.audio.playTreg());
    this.sim.on('boostPulse', () => this.audio.playBoost());
    this.sim.on('flush', (cleared) => {
      this.audio.playFlush();
      this.showBanner(`EMERGENCY FLUSH: -${Math.round(cleared)}% FLUID`, 'cyan', 1800);
    });
    this.sim.on('surgePulse', () => {
      this.showBanner('VIRAL SURGE PULSE DETECTED', 'danger', 1700);
    });
    this.sim.on('waveClear', (nextIdx, bonusReserve) => {
      this.audio.playWaveClear();
      const nextWave = WAVES[nextIdx];
      this.showBanner(`WAVE ${nextIdx + 1}: ${nextWave.name} (+${bonusReserve} T-REG BONUS)`, 'emerald', 3000);
    });
    this.sim.on('homeostasisTier', (mult) => {
      this.audio.playHomeostasisChime();
      this.showBanner(`HOMEOSTASIS BONUS ${mult.toFixed(1)}x`, 'emerald', 1600);
    });
    this.sim.on('o2Alert', (level) => {
      this.audio.playO2Alert(level === 2);
    });
    this.sim.on('gameOver', (cause) => {
      this.audio.playGameOver();
      this.persistRunRecord(false);
      this.showEndScreen(false, cause);
    });
    this.sim.on('victory', () => {
      this.audio.playWaveClear();
      this.persistRunRecord(true);
      this.showEndScreen(true, 'none');
    });
  }

  private render(snap: SimSnapshot): void {
    const isPlaying = snap.screen === 'playing';
    const isPaused = snap.screen === 'paused';

    this.overlayTitle.classList.toggle('hidden', snap.screen !== 'title');
    this.overlayPause.classList.toggle('hidden', !isPaused);
    this.overlayEnd.classList.toggle('hidden', snap.screen !== 'victory' && snap.screen !== 'gameover');

    const showHud = isPlaying || isPaused;
    this.hudTop.classList.toggle('hidden', !showHud);
    this.hudBottom.classList.toggle('hidden', !showHud);

    if (!showHud) return;

    this.waveCounter.textContent = `WAVE ${snap.waveIndex} / ${snap.totalWaves}`;
    this.waveName.textContent = snap.waveName;
    this.waveBarFill.style.width = `${Math.round(snap.waveProgress * 100)}%`;

    this.homeostasisMult.textContent = `${snap.homeostasisMultiplier.toFixed(1)}x`;
    this.homeostasisFill.style.width = `${Math.round(snap.homeostasisMeter)}%`;
    this.scoreVal.textContent = String(snap.score);

    // T-Reg Reserve bar
    const tregRatio = Math.min(100, Math.round((snap.tregReserve / snap.tregMaxReserve) * 100));
    this.tregPct.textContent = `${Math.round(snap.tregReserve)}/${snap.tregMaxReserve}`;
    this.tregBar.style.width = `${tregRatio}%`;
    this.btnTreg.disabled = snap.tregReserve < 2;

    // Boost indicator
    this.boostState.textContent = snap.player.boostActive ? 'ACTIVE' : 'READY';
    this.boostBar.style.width = `${Math.round(snap.inflammation)}%`;

    // Emergency Flush status
    const flushReady = snap.flushCooldown <= 0 && snap.alveolarFluid >= 6;
    this.btnFlush.disabled = !flushReady;
    if (snap.flushCooldown > 0) {
      this.flushStatus.textContent = `${snap.flushCooldown.toFixed(1)}s`;
      const pct = Math.round(((snap.flushMaxCooldown - snap.flushCooldown) / snap.flushMaxCooldown) * 100);
      this.flushBar.style.width = `${pct}%`;
    } else if (snap.alveolarFluid < 6) {
      this.flushStatus.textContent = 'CLEAR';
      this.flushBar.style.width = '100%';
    } else {
      this.flushStatus.textContent = 'READY';
      this.flushBar.style.width = '100%';
    }
  }

  private showEndScreen(victory: boolean, cause: FailureCause): void {
    const snap = this.sim.getSnapshot();
    this.endEyebrow.textContent = victory ? 'PULMONARY EQUILIBRIUM ACHIEVED' : 'SpO₂ CRITICAL // RESPIRATORY FAILURE';
    this.endTitle.textContent = victory ? 'Homeostasis Restored' : 'Respiratory Failure';
    this.endTitle.classList.toggle('victory', victory);
    this.endTitle.classList.toggle('failure', !victory);

    if (victory) {
      this.endReason.textContent = `You stabilized all ${WAVES.length} viral surge waves while keeping alveolar oxygen saturation intact.`;
    } else if (cause === 'cytokine_storm') {
      this.endReason.textContent = 'Runaway cytokine signals flooded the lung alveoli with fluid. Deploy T-Reg Brakes earlier or trigger Emergency Flush.';
    } else if (cause === 'viral_rebound') {
      this.endReason.textContent = 'Over-suppressing inflammation let the viral surge rebound and destroy alveolar gas exchange. Boost attack signals during surges.';
    } else {
      this.endReason.textContent = 'Combined viral damage and alveolar edema collapsed oxygen saturation to 0%. Walk the balance fulcrum!';
    }

    this.endScore.textContent = String(snap.score);
    this.endWaves.textContent = `${victory ? WAVES.length : snap.waveIndex} / ${WAVES.length}`;
    this.endBest.textContent = String(Math.max(this.record.highScore, snap.score));
  }

  private showBanner(message: string, tone: 'cyan' | 'danger' | 'emerald', durationMs: number): void {
    this.statusBanner.textContent = message;
    this.statusBanner.classList.remove('danger', 'emerald');
    if (tone !== 'cyan') this.statusBanner.classList.add(tone);
    this.statusBanner.classList.add('visible');

    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
    }
    this.bannerTimer = window.setTimeout(() => {
      this.statusBanner.classList.remove('visible');
      this.bannerTimer = null;
    }, durationMs);
  }

  private updateMuteLabel(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'MUTE' : 'SFX';
  }

  public dispose(): void {
    if (this.gamepadRaf !== null) cancelAnimationFrame(this.gamepadRaf);
    if (this.bannerTimer !== null) clearTimeout(this.bannerTimer);
    this.unsubAutoSave?.();
  }
}
