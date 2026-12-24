import type { AudioSystem } from './audio';
import type { TissueSimulation } from './simulation';
import type { HudSnapshot, ToolId, UpgradeOption } from './types';

export class HudController {
  private sim: TissueSimulation;
  private audio: AudioSystem;

  private topHud = document.getElementById('top-hud')!;
  private bottomHud = document.getElementById('bottom-hud')!;
  private alertBanner = document.getElementById('alert-banner')!;

  private decadeLabel = document.getElementById('hud-decade-label')!;
  private ageVal = document.getElementById('hud-age-val')!;
  private decadeBar = document.getElementById('hud-decade-bar')!;

  private atpVal = document.getElementById('hud-atp-val')!;
  private atpBar = document.getElementById('hud-atp-bar')!;
  private stabVal = document.getElementById('hud-stab-val')!;
  private stabBar = document.getElementById('hud-stab-bar')!;

  private cntHealthy = document.getElementById('cnt-healthy')!;
  private cntSenescent = document.getElementById('cnt-senescent')!;
  private cntRogue = document.getElementById('cnt-rogue')!;
  private cntProbes = document.getElementById('cnt-probes')!;

  private btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private costRepair = document.getElementById('cost-repair')!;
  private costAutophagy = document.getElementById('cost-autophagy')!;
  private costSenolytic = document.getElementById('cost-senolytic')!;
  private costBurst = document.getElementById('cost-burst')!;
  private cdBurst = document.getElementById('cd-burst')!;

  private toolButtons: HTMLButtonElement[] = [];

  private titleModal = document.getElementById('title-modal')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private controlsHint = document.getElementById('controls-hint')!;

  private upgradeModal = document.getElementById('upgrade-modal')!;
  private upgradeEyebrow = document.getElementById('upgrade-eyebrow')!;
  private upgradeGrid = document.getElementById('upgrade-grid')!;

  private gameoverModal = document.getElementById('gameover-modal')!;
  private gameoverReason = document.getElementById('gameover-reason')!;
  private sumAge = document.getElementById('sum-age')!;
  private sumDecades = document.getElementById('sum-decades')!;
  private sumPurged = document.getElementById('sum-purged')!;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  constructor(sim: TissueSimulation, audio: AudioSystem) {
    this.sim = sim;
    this.audio = audio;

    // Device-aware control prompt
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    if (isTouch) {
      this.controlsHint.textContent =
        'Tap a tool below, then tap or drag across cells to repair, recycle, and purge.';
    }

    this.toolButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tool-btn'));
    for (const btn of this.toolButtons) {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool as ToolId;
        if (tool) this.sim.selectTool(tool);
      });
    }

    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('click');
      this.sim.startNewRun();
    });

    this.btnRestart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.play('click');
      this.sim.startNewRun();
    });

    this.btnSpeed.addEventListener('click', () => this.sim.toggleSpeed());
    this.btnPause.addEventListener('click', () => this.sim.togglePause());
    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.updateMuteButton(muted);
    });

    this.sim.on('hud', (snap) => this.render(snap));
    this.sim.on('decadeComplete', (decade, options) => this.showUpgradeModal(decade, options));
    this.sim.on('gameOver', (summary) => this.showGameOverModal(summary));

    this.updateMuteButton(this.audio.isMuted());
  }

  public markSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Start Simulation';
  }

  private updateMuteButton(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTE' : 'SFX';
    this.btnMute.classList.toggle('active', muted);
  }

  private render(snap: HudSnapshot): void {
    const showGameplayHud = snap.screen === 'playing' || snap.screen === 'upgrade';
    this.topHud.classList.toggle('hidden', !showGameplayHud);
    this.bottomHud.classList.toggle('hidden', !showGameplayHud);

    this.titleModal.classList.toggle('hidden', snap.screen !== 'title');
    this.upgradeModal.classList.toggle('hidden', snap.screen !== 'upgrade');
    this.gameoverModal.classList.toggle('hidden', snap.screen !== 'gameover');

    this.decadeLabel.textContent = `DECADE ${snap.decade}`;
    this.ageVal.textContent = `AGE ${snap.age}y`;
    this.decadeBar.style.width = `${Math.round(snap.decadeProgress * 100)}%`;

    this.atpVal.textContent = `${snap.energy} / ${snap.maxEnergy}`;
    this.atpBar.style.width = `${Math.min(100, Math.round((snap.energy / snap.maxEnergy) * 100))}%`;

    this.stabVal.textContent = `${snap.stability}%`;
    this.stabBar.style.width = `${Math.min(100, snap.stability)}%`;
    this.stabBar.classList.toggle('danger', snap.stability < 35);

    this.cntHealthy.textContent = String(snap.healthyCount);
    this.cntSenescent.textContent = String(snap.senescentCount);
    this.cntRogue.textContent = String(snap.rogueCount);
    this.cntProbes.textContent = String(snap.probeCount);

    this.btnSpeed.textContent = `${snap.speed}x`;
    this.btnSpeed.classList.toggle('active', snap.speed === 2);
    this.btnPause.textContent = snap.paused ? '▶' : 'II';
    this.btnPause.classList.toggle('active', snap.paused);

    // Alert banner
    if (snap.alertMessage && snap.screen === 'playing') {
      this.alertBanner.textContent = snap.alertMessage;
      this.alertBanner.classList.remove('hidden');
    } else {
      this.alertBanner.classList.add('hidden');
    }

    // Tool costs & states
    this.costRepair.textContent = `${snap.repairCost} ATP`;
    this.costAutophagy.textContent = `+${snap.autophagyGain} ATP`;
    this.costSenolytic.textContent = `${snap.senolyticCost} ATP`;

    if (snap.burstCooldown > 0) {
      this.costBurst.textContent = `${Math.ceil(snap.burstCooldown)}s`;
      const pct = Math.min(100, (snap.burstCooldown / snap.burstMaxCooldown) * 100);
      this.cdBurst.style.width = `${pct}%`;
    } else {
      this.costBurst.textContent = 'READY';
      this.cdBurst.style.width = '0%';
    }

    for (const btn of this.toolButtons) {
      const t = btn.dataset.tool as ToolId;
      btn.classList.toggle('selected', t === snap.selectedTool);
      const unavailable =
        (t === 'repair' && snap.energy < snap.repairCost) ||
        (t === 'senolytic' && snap.energy < snap.senolyticCost) ||
        (t === 'burst' && snap.burstCooldown > 0);
      btn.classList.toggle('unavailable', unavailable);
    }
  }

  private showUpgradeModal(decade: number, options: UpgradeOption[]): void {
    this.upgradeEyebrow.textContent = `Decade ${decade} Complete · Age ${20 + decade * 10}y Reached`;
    this.upgradeGrid.innerHTML = '';

    for (const opt of options) {
      const card = document.createElement('button');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div>
          <div class="upgrade-tag">${opt.tag}</div>
          <h3 class="upgrade-title">${opt.title}</h3>
          <p class="upgrade-desc">${opt.description}</p>
        </div>
        <div class="upgrade-cta">${opt.cta} →</div>
      `;
      card.addEventListener('click', () => {
        this.sim.chooseUpgrade(opt);
      });
      this.upgradeGrid.appendChild(card);
    }
  }

  private showGameOverModal(summary: {
    age: number;
    decades: number;
    purged: number;
    reason: string;
  }): void {
    this.gameoverReason.textContent = summary.reason;
    this.sumAge.textContent = `${summary.age}y`;
    this.sumDecades.textContent = String(summary.decades);
    this.sumPurged.textContent = String(summary.purged);
  }
}
