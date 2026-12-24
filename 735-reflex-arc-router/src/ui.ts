import { LEVELS } from './levels';
import { ToolMode } from './types';
import { CircuitScene } from './scenes/CircuitScene';
import { gameAudio } from './audio';
import { getSave, recordLevelComplete } from './storage';

export class UIController {
  private scene: CircuitScene;

  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private hintStrip = document.getElementById('hint-strip')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private resultOverlay = document.getElementById('result-overlay')!;

  private elLevelTag = document.getElementById('hud-level-tag')!;
  private elLevelName = document.getElementById('hud-level-name')!;
  private elTissueVal = document.getElementById('hud-tissue-val')!;
  private elTissueFill = document.getElementById('hud-tissue-fill')!;
  private elLatencyVal = document.getElementById('hud-latency-val')!;
  private elLatencyTarget = document.getElementById('hud-latency-target')!;
  private elCortexVal = document.getElementById('hud-cortex-val')!;

  private countMyelin = document.getElementById('count-myelin')!;
  private countAxon = document.getElementById('count-axon')!;
  private countJunction = document.getElementById('count-junction')!;

  private btnRun = document.getElementById('btn-run') as HTMLButtonElement;
  private btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnLevels = document.getElementById('btn-levels') as HTMLButtonElement;
  private btnEditCircuit = document.getElementById('btn-edit-circuit') as HTMLButtonElement;
  private btnNextLevel = document.getElementById('btn-next-level') as HTMLButtonElement;

  private titleLevelPills = document.getElementById('title-level-pills')!;

  private resEyebrow = document.getElementById('result-eyebrow')!;
  private resTitle = document.getElementById('result-title')!;
  private resDesc = document.getElementById('result-desc')!;
  private resLatency = document.getElementById('res-latency')!;
  private resTissue = document.getElementById('res-tissue')!;
  private resBottlenecks = document.getElementById('res-bottlenecks')!;

  private toolButtons: NodeListOf<HTMLButtonElement>;

  constructor(scene: CircuitScene) {
    this.scene = scene;
    this.toolButtons = document.querySelectorAll<HTMLButtonElement>('.tool-btn');
    this.bindEvents();
    this.renderLevelPills();
    this.updateMuteLabel();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      gameAudio.unlockAndStartBgm();
      gameAudio.play('ui');
      this.enterGame(this.scene.currentLevelIndex);
    });

    this.btnLevels.addEventListener('click', () => {
      gameAudio.play('ui');
      this.scene.stopSimulation();
      this.showTitle();
    });

    this.btnMute.addEventListener('click', () => {
      gameAudio.unlockAndStartBgm();
      gameAudio.toggleMute();
      this.updateMuteLabel();
    });

    this.btnReset.addEventListener('click', () => {
      gameAudio.unlockAndStartBgm();
      this.scene.resetBoard();
    });

    this.btnRun.addEventListener('click', () => {
      gameAudio.unlockAndStartBgm();
      if (this.scene.sim.running) {
        gameAudio.play('ui');
        this.scene.stopSimulation();
      } else {
        this.resultOverlay.classList.add('hidden');
        this.scene.startSimulation();
      }
    });

    this.btnEditCircuit.addEventListener('click', () => {
      gameAudio.play('ui');
      this.resultOverlay.classList.add('hidden');
      this.scene.stopSimulation();
    });

    this.btnNextLevel.addEventListener('click', () => {
      gameAudio.play('ui');
      this.resultOverlay.classList.add('hidden');
      const nextIdx = (this.scene.currentLevelIndex + 1) % LEVELS.length;
      this.scene.loadLevel(nextIdx);
    });

    this.toolButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        gameAudio.unlockAndStartBgm();
        gameAudio.play('ui', { rate: 1.15 });
        const tool = btn.dataset.tool as ToolMode;
        this.scene.setTool(tool);
      });
    });

    window.addEventListener('keydown', (e) => {
      if (this.scene.isTitleMode) {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          gameAudio.unlockAndStartBgm();
          this.enterGame(this.scene.currentLevelIndex);
        }
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (!this.resultOverlay.classList.contains('hidden')) {
          this.resultOverlay.classList.add('hidden');
          this.scene.stopSimulation();
          return;
        }
        if (this.scene.sim.running) this.scene.stopSimulation();
        else this.scene.startSimulation();
      } else if (e.key === '1') {
        this.scene.setTool('myelin');
      } else if (e.key === '2') {
        this.scene.setTool('axon');
      } else if (e.key === '3') {
        this.scene.setTool('junction');
      } else if (e.key === '4' || e.key.toLowerCase() === 'q') {
        this.scene.setTool('rotate');
      } else if (e.key === '5' || e.key.toLowerCase() === 'x') {
        this.scene.setTool('erase');
      } else if (e.key.toLowerCase() === 'r') {
        this.scene.resetBoard();
      }
    });
  }

  enterGame(levelIdx: number): void {
    this.scene.isTitleMode = false;
    this.titleOverlay.classList.add('hidden');
    this.resultOverlay.classList.add('hidden');
    this.hudTop.classList.add('visible');
    this.hudBottom.classList.add('visible');
    this.hintStrip.classList.add('visible');
    this.scene.loadLevel(levelIdx);
    this.syncHud();
  }

  showTitle(): void {
    this.scene.isTitleMode = true;
    this.renderLevelPills();
    this.resultOverlay.classList.add('hidden');
    this.titleOverlay.classList.remove('hidden');
    this.hudTop.classList.remove('visible');
    this.hudBottom.classList.remove('visible');
    this.hintStrip.classList.remove('visible');
  }

  private renderLevelPills(): void {
    const save = getSave();
    this.titleLevelPills.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement('button');
      btn.className = 'lvl-pill';
      const done = save.completedLevels.includes(idx);
      if (done) btn.classList.add('completed');
      btn.textContent = `${done ? '✓ ' : ''}0${idx + 1} · ${lvl.name}`;
      btn.addEventListener('click', () => {
        gameAudio.unlockAndStartBgm();
        gameAudio.play('ui');
        this.enterGame(idx);
      });
      this.titleLevelPills.appendChild(btn);
    });
  }

  private updateMuteLabel(): void {
    const muted = gameAudio.isMuted();
    this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
  }

  syncHud(): void {
    const sim = this.scene.sim;
    if (!sim) return;
    const lvl = sim.level;

    this.elLevelTag.textContent = lvl.code;
    this.elLevelName.textContent = lvl.name;
    this.hintStrip.textContent = lvl.hint;

    this.elTissueVal.textContent = `${sim.tissueIntegrity}%`;
    this.elTissueFill.style.width = `${sim.tissueIntegrity}%`;
    this.elTissueFill.style.background =
      sim.tissueIntegrity > 50
        ? 'linear-gradient(90deg, #ff5a5f, #ff8e6e)'
        : 'linear-gradient(90deg, #ff2a2a, #ff5a5f)';

    // Latency display: live peak during sim, or static route preview while editing!
    if (sim.running || sim.finished) {
      const ms = sim.peakReflexMs;
      this.elLatencyVal.textContent = ms > 0 ? `${ms} ms` : '-- ms';
      this.elLatencyVal.className = `hud-value ${ms > lvl.maxReflexMs ? 'coral' : 'mint'}`;
    } else {
      const est = sim.estimateReflexLatencyMs();
      this.elLatencyVal.textContent = est !== null ? `~${est} ms` : '-- ms';
      this.elLatencyVal.className = `hud-value ${est !== null && est <= lvl.maxReflexMs ? 'mint' : est !== null ? 'amber' : ''}`;
    }
    this.elLatencyTarget.textContent = `Target ≤ ${lvl.maxReflexMs}ms`;

    this.elCortexVal.textContent = `${sim.cortexDelivered} / ${sim.cortexExpected}`;
    this.elCortexVal.className = `hud-value ${sim.cortexDelivered >= sim.cortexExpected && sim.cortexExpected > 0 ? 'mint' : ''}`;

    // Budget badges
    this.setBadge(this.countMyelin, sim.budgetLeft.myelin);
    this.setBadge(this.countAxon, sim.budgetLeft.axon);
    this.setBadge(this.countJunction, sim.budgetLeft.junction);

    // Active tool highlight
    this.toolButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === this.scene.activeTool);
    });

    // Run button label
    if (sim.running) {
      this.btnRun.textContent = 'Stop Pulse';
      this.btnRun.classList.add('running');
    } else {
      this.btnRun.textContent = 'Run Pulse';
      this.btnRun.classList.remove('running');
    }
  }

  private setBadge(el: HTMLElement, val: number): void {
    el.textContent = String(val);
    el.classList.toggle('empty', val <= 0);
  }

  showResult(victory: boolean, failReason: string): void {
    const sim = this.scene.sim;
    if (victory) {
      void recordLevelComplete(this.scene.currentLevelIndex, sim.score, sim.peakReflexMs);
      this.resEyebrow.textContent = 'CIRCUIT VERIFIED · FINE-MOTOR OPTIMAL';
      this.resEyebrow.style.color = '#3ef3b8';
      this.resTitle.textContent =
        this.scene.currentLevelIndex === LEVELS.length - 1 ? 'ALL CIRCUITS MASTERED' : 'REFLEX ARC OPTIMAL';
      this.resDesc.textContent = `Spinal motor reflex snapped in ${sim.peakReflexMs}ms while nuanced telemetry locked cleanly into the sensory cortex.`;
      this.btnNextLevel.style.display = 'inline-flex';
      this.btnNextLevel.textContent =
        this.scene.currentLevelIndex === LEVELS.length - 1 ? 'Replay Circuit 01' : 'Next Circuit';
    } else {
      this.resEyebrow.textContent = 'DIAGNOSTIC ALERT';
      this.resEyebrow.style.color = '#ff5a5f';
      this.resTitle.textContent = sim.tissueIntegrity <= 0 ? 'TISSUE DAMAGE' : 'SIGNAL FAULT';
      this.resDesc.textContent = failReason;
      this.btnNextLevel.style.display = 'none';
    }

    this.resLatency.textContent = sim.peakReflexMs > 0 ? `${sim.peakReflexMs} ms` : '-- ms';
    this.resTissue.textContent = `${sim.tissueIntegrity}%`;
    this.resBottlenecks.textContent = String(sim.bottleneckCount);

    this.resultOverlay.classList.remove('hidden');
  }
}
