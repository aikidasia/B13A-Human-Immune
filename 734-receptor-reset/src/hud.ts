import { NODE_DEFS, SIM_CONFIG, TOOL_ORDER } from './config';
import { ReceptorSimulation } from './simulation';
import { AudioController } from './audio';
import { NodeKind } from './types';

export class HudController {
  private sim: ReceptorSimulation;
  private audio: AudioController;

  private gameContainer: HTMLElement;
  private hudLayer: HTMLElement;
  private titleOverlay: HTMLElement;
  private pauseOverlay: HTMLElement;
  private endOverlay: HTMLElement;

  private elCycle: HTMLElement;
  private elEnergy: HTMLElement;
  private elScore: HTMLElement;
  private elBaseline: HTMLElement;
  private elDopamine: HTMLElement;
  private elStabilityFill: HTMLElement;
  private elStabilityPct: HTMLElement;
  private elBanner: HTMLElement;

  private btnStart: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private btnPause: HTMLButtonElement;
  private btnResume: HTMLButtonElement;
  private btnPauseRestart: HTMLButtonElement;
  private btnRestart: HTMLButtonElement;

  private endEyebrow: HTMLElement;
  private endTitle: HTMLElement;
  private endMessage: HTMLElement;
  private endBaseline: HTMLElement;
  private endScore: HTMLElement;
  private endResisted: HTMLElement;
  private endSpikes: HTMLElement;

  private waveCanvas: HTMLCanvasElement;
  private waveCtx: CanvasRenderingContext2D | null;
  private paletteBar: HTMLElement;
  private toolButtons = new Map<NodeKind, HTMLButtonElement>();

  private bannerTimeout: number | null = null;
  private lastScreen = '';

  constructor(sim: ReceptorSimulation, audio: AudioController) {
    this.sim = sim;
    this.audio = audio;

    this.gameContainer = document.getElementById('game-container')!;
    this.hudLayer = document.getElementById('hud-layer')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.pauseOverlay = document.getElementById('pause-overlay')!;
    this.endOverlay = document.getElementById('end-overlay')!;

    this.elCycle = document.getElementById('hud-cycle')!;
    this.elEnergy = document.getElementById('hud-energy')!;
    this.elScore = document.getElementById('hud-score')!;
    this.elBaseline = document.getElementById('hud-baseline')!;
    this.elDopamine = document.getElementById('hud-dopamine')!;
    this.elStabilityFill = document.getElementById('hud-stability-fill')!;
    this.elStabilityPct = document.getElementById('hud-stability-pct')!;
    this.elBanner = document.getElementById('status-banner')!;

    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
    this.btnResume = document.getElementById('btn-resume') as HTMLButtonElement;
    this.btnPauseRestart = document.getElementById('btn-pause-restart') as HTMLButtonElement;
    this.btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

    this.endEyebrow = document.getElementById('end-eyebrow')!;
    this.endTitle = document.getElementById('end-title')!;
    this.endMessage = document.getElementById('end-message')!;
    this.endBaseline = document.getElementById('end-baseline')!;
    this.endScore = document.getElementById('end-score')!;
    this.endResisted = document.getElementById('end-resisted')!;
    this.endSpikes = document.getElementById('end-spikes')!;

    this.waveCanvas = document.getElementById('waveform-canvas') as HTMLCanvasElement;
    this.waveCtx = this.waveCanvas.getContext('2d');
    this.paletteBar = document.getElementById('palette-bar')!;

    this.buildPalette();
    this.bindControls();
    this.bindSimEvents();
    this.updateMuteIcon();
  }

  public setSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Begin Reset';
  }

  private buildPalette(): void {
    this.paletteBar.innerHTML = '';
    TOOL_ORDER.forEach((kind, idx) => {
      const def = NODE_DEFS[kind];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tool-btn${kind === 'spike' ? ' spike-btn' : ''}`;
      btn.style.setProperty('--tool-color', def.color);
      btn.dataset.tool = kind;
      btn.innerHTML = `
        <img class="tool-icon" src="${def.spriteUrl}" alt="${def.name}" />
        <div class="tool-meta">
          <span class="tool-name">${def.name}</span>
          <span class="tool-sub">${def.shortDesc}</span>
        </div>
        <span class="tool-cost">${kind === 'spike' ? '+4⚡' : `${def.cost}⚡`}</span>
      `;
      btn.title = `${def.name} (${idx + 1}): ${def.shortDesc}`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.unlockAndStartBgm();
        if (kind === 'spike') {
          this.sim.triggerQuickSpike();
        } else {
          this.sim.selectTool(kind);
        }
      });
      this.paletteBar.appendChild(btn);
      this.toolButtons.set(kind, btn);
    });
  }

  private bindControls(): void {
    const startAction = () => {
      if (this.btnStart.disabled) return;
      this.audio.unlockAndStartBgm();
      this.audio.play('ripple', { volume: 0.55 });
      this.sim.start();
    };

    this.btnStart.addEventListener('click', startAction);

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteIcon();
    });

    this.btnPause.addEventListener('click', () => {
      if (this.sim.screen === 'playing') this.sim.pause();
      else if (this.sim.screen === 'paused') this.sim.resume();
    });

    this.btnResume.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.sim.resume();
    });

    const restartAction = () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('ripple', { volume: 0.55 });
      this.sim.reset(false);
    };
    this.btnPauseRestart.addEventListener('click', restartAction);
    this.btnRestart.addEventListener('click', restartAction);
  }

  private bindSimEvents(): void {
    this.sim.events.on('stormWarning', () => {
      this.showBanner('DOPAMINE STORM APPROACHING — Prepare to resist magenta lures!', 'warning', 4200);
    });
    this.sim.events.on('stormStart', () => {
      this.showBanner('DOPAMINE STORM ACTIVE — Tap magenta crystals to Resist!', 'storm', 6500);
    });
    this.sim.events.on('stormEnd', () => {
      this.showBanner('Storm Passed — Baseline receptors stabilizing.', 'positive', 3000);
    });
    this.sim.events.on('milestone', (p) => {
      if (p?.text) this.showBanner(p.text, 'positive', 4200);
    });
    this.sim.events.on('spikeTriggered', () => {
      this.showBanner('ARTIFICIAL SPIKE — Instant energy, but receptor tolerance drops baseline!', 'storm', 3600);
    });
    this.sim.events.on('stateChange', () => {
      this.sync();
    });
  }

  public showBanner(
    text: string,
    tone: 'neutral' | 'warning' | 'storm' | 'positive' = 'neutral',
    durationMs = 3000,
  ): void {
    this.elBanner.textContent = text;
    this.elBanner.className = tone === 'neutral' ? 'visible' : `visible ${tone}`;
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
    }
    this.bannerTimeout = window.setTimeout(() => {
      this.elBanner.classList.remove('visible');
      this.bannerTimeout = null;
    }, durationMs);
  }

  private updateMuteIcon(): void {
    if (this.audio.isMuted()) {
      this.btnMute.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;
    } else {
      this.btnMute.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
    }
  }

  public sync(): void {
    const st = this.sim.getPublicState();

    // Toggle screens
    if (st.screen !== this.lastScreen) {
      this.lastScreen = st.screen;
      this.titleOverlay.classList.toggle('hidden', st.screen !== 'title');
      this.pauseOverlay.classList.toggle('hidden', st.screen !== 'paused');
      this.hudLayer.classList.toggle('hidden', st.screen === 'title');

      const isEnd = st.screen === 'victory' || st.screen === 'gameover';
      this.endOverlay.classList.toggle('hidden', !isEnd);

      if (isEnd) {
        if (st.screen === 'victory') {
          this.endEyebrow.textContent = 'Receptor Sensitivity Restored';
          this.endTitle.textContent = 'Receptor Reset!';
          this.endMessage.textContent =
            'Your balanced Rat Park environment and healthy routines rebuilt sustainable baseline joy—making everyday life vivid again.';
        } else {
          this.endEyebrow.textContent = 'Tolerance Overload';
          this.endTitle.textContent = 'Baseline Gray-Out';
          this.endMessage.textContent =
            'Repeated artificial spikes numbed receptor sensitivity. Build Rat Park sanctuaries and Routines early to resist storms without crashing.';
        }
        this.endBaseline.textContent = `${st.baseline}%`;
        this.endScore.textContent = `${st.score}`;
        this.endResisted.textContent = `${st.stormsResisted}`;
        this.endSpikes.textContent = `${st.spikesTaken}`;
      }
    }

    // Update numeric telemetry
    this.elCycle.textContent = `${st.cycle}`;
    this.elEnergy.textContent = `${st.energy}/${SIM_CONFIG.MAX_ENERGY}`;
    this.elScore.textContent = `${st.score}`;
    this.elBaseline.textContent = `${st.baseline}%`;
    this.elDopamine.textContent = `${st.dopamine}%`;
    this.elStabilityFill.style.width = `${st.stabilityPct}%`;
    this.elStabilityPct.textContent = `${st.stabilityPct}%`;

    // Progressive gray-out / desaturation when baseline drops low
    if (st.screen === 'title') {
      this.gameContainer.style.filter = 'saturate(1)';
    } else {
      // Below 55% baseline -> progressively desaturate down to 0.16; above 75% -> bloom warmly up to 1.15
      let sat = 1.0;
      if (this.sim.baseline < 55) {
        sat = 0.16 + (this.sim.baseline / 55) * 0.84;
      } else {
        sat = 1.0 + ((this.sim.baseline - 55) / 45) * 0.16;
      }
      this.gameContainer.style.filter = `saturate(${sat.toFixed(2)})`;
    }

    // Update palette buttons
    for (const [kind, btn] of this.toolButtons.entries()) {
      const def = NODE_DEFS[kind];
      btn.classList.toggle('selected', st.selectedTool === kind);
      const affordable = kind === 'spike' || this.sim.energy >= def.cost;
      btn.classList.toggle('unaffordable', !affordable);
    }

    // Draw live dual-waveform oscilloscope
    this.drawWaveform();
  }

  private drawWaveform(): void {
    const ctx = this.waveCtx;
    if (!ctx) return;

    const rect = this.waveCanvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (this.waveCanvas.width !== w || this.waveCanvas.height !== h) {
      this.waveCanvas.width = w;
      this.waveCanvas.height = h;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    const cw = rect.width;
    const ch = rect.height;

    ctx.clearRect(0, 0, cw, ch);

    // Subtle horizontal grid lines (25%, 50%, 80% goal)
    ctx.strokeStyle = 'rgba(38, 48, 61, 0.08)';
    ctx.lineWidth = 1;
    for (const pct of [25, 50]) {
      const y = ch - (pct / 100) * (ch - 8) - 4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cw, y);
      ctx.stroke();
    }

    // 80% Target Stability Dashed Line
    const goalY = ch - (SIM_CONFIG.TARGET_BASELINE / 100) * (ch - 8) - 4;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(59, 155, 142, 0.55)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, goalY);
    ctx.lineTo(cw, goalY);
    ctx.stroke();
    ctx.restore();

    const samples = this.sim.waveHistory;
    if (samples.length < 2) {
      ctx.restore();
      return;
    }

    const stepX = cw / (SIM_CONFIG.WAVE_HISTORY_MAX - 1);
    const startX = cw - (samples.length - 1) * stepX;
    const mapY = (val: number) => ch - (val / 100) * (ch - 10) - 5;

    // Soft area fill under Baseline Sensitivity curve
    ctx.beginPath();
    ctx.moveTo(startX, ch);
    for (let i = 0; i < samples.length; i++) {
      ctx.lineTo(startX + i * stepX, mapY(samples[i].baseline));
    }
    ctx.lineTo(startX + (samples.length - 1) * stepX, ch);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, 'rgba(59, 155, 142, 0.28)');
    grad.addColorStop(1, 'rgba(59, 155, 142, 0.02)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Curve 1: Short-term Dopamine (vivid magenta-coral trace)
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const x = startX + i * stepX;
      const y = mapY(samples[i].dopamine);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#D93E87';
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Curve 2: Long-term Baseline Sensitivity (smooth thick teal curve)
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const x = startX + i * stepX;
      const y = mapY(samples[i].baseline);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#2F8F83';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Live head dots on rightmost edge
    const last = samples[samples.length - 1];
    const headX = startX + (samples.length - 1) * stepX;

    ctx.fillStyle = '#D93E87';
    ctx.beginPath();
    ctx.arc(headX, mapY(last.dopamine), 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2F8F83';
    ctx.beginPath();
    ctx.arc(headX, mapY(last.baseline), 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
