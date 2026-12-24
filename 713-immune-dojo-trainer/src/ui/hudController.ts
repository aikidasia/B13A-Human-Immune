import {
  ANTIGEN_SHAPES,
  VACCINE_PLATFORMS,
  getPlatformById,
  renderAntigenSvg,
} from '../data/platforms';
import { labAudio } from '../audio/labAudio';
import type { AntigenShape, GameStateSnapshot, VaccinePlatformId } from '../types';

export interface HudCallbacks {
  onStart: () => void;
  onSelectPlatform: (id: VaccinePlatformId) => void;
  onLaunchPayload: () => void;
  onVaultGuess: (shape: AntigenShape) => boolean;
  onNextPlatform: () => void;
}

export class HudController {
  private callbacks: HudCallbacks;
  private isTouch = false;

  private titleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
  private mixerOverlay = document.getElementById('mixer-overlay') as HTMLDivElement;
  private vaultOverlay = document.getElementById('vault-overlay') as HTMLDivElement;
  private summaryOverlay = document.getElementById('summary-overlay') as HTMLDivElement;
  private hudTop = document.getElementById('hud-top') as HTMLDivElement;
  private objectiveBar = document.getElementById('objective-bar') as HTMLDivElement;
  private invasionBanner = document.getElementById('invasion-banner') as HTMLDivElement;
  private goldFlash = document.getElementById('gold-flash') as HTMLDivElement;

  private hudPhase = document.getElementById('hud-phase') as HTMLDivElement;
  private hudPlatform = document.getElementById('hud-platform') as HTMLDivElement;
  private hudSpeed = document.getElementById('hud-speed') as HTMLDivElement;
  private hudBadges = document.getElementById('hud-badges') as HTMLDivElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private objTag = document.getElementById('obj-tag') as HTMLElement;
  private objText = document.getElementById('obj-text') as HTMLElement;
  private invasionClock = document.getElementById('invasion-clock') as HTMLDivElement;

  private blueprintGrid = document.getElementById('blueprint-grid') as HTMLDivElement;
  private mixerControlHint = document.getElementById('mixer-control-hint') as HTMLDivElement;
  private vaultTargetSvg = document.getElementById('vault-target-svg') as HTMLDivElement;
  private vaultTargetLabel = document.getElementById('vault-target-label') as HTMLDivElement;
  private vaultChoices = document.getElementById('vault-choices') as HTMLDivElement;
  private vaultFeedback = document.getElementById('vault-feedback') as HTMLDivElement;

  private summaryHeadline = document.getElementById('summary-headline') as HTMLHeadingElement;
  private summaryTrainedTime = document.getElementById('summary-trained-time') as HTMLDivElement;
  private summaryStats = document.getElementById('summary-stats') as HTMLParagraphElement;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnLaunch = document.getElementById('btn-launch') as HTMLButtonElement;
  private btnNextPlatform = document.getElementById('btn-next-platform') as HTMLButtonElement;

  private lastPhase = '';
  private lastPlatform: VaccinePlatformId = 'mrna';
  private lastCompletedCount = -1;

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;
    this.isTouch =
      window.matchMedia?.('(pointer: coarse)').matches ||
      'ontouchstart' in window;

    this.mixerControlHint.textContent = this.isTouch
      ? 'Touch Controls: Drag anywhere in the lab to steer your payload'
      : 'Controls: WASD / Arrow Keys or Click & Drag anywhere to steer';

    this.bindEvents();
    this.updateMuteButton();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      labAudio.unlockAndStartBgm();
      labAudio.playSfx('click');
      this.callbacks.onStart();
    });

    this.btnLaunch.addEventListener('click', () => {
      labAudio.unlockAndStartBgm();
      labAudio.playSfx('click');
      this.callbacks.onLaunchPayload();
    });

    this.btnNextPlatform.addEventListener('click', () => {
      labAudio.playSfx('click');
      this.callbacks.onNextPlatform();
    });

    this.btnMute.addEventListener('click', () => {
      labAudio.toggleMute();
      this.updateMuteButton();
    });

    // Keyboard shortcuts for vault (1, 2, 3) and confirm (Enter/Space on title/mixer)
    window.addEventListener('keydown', (ev) => {
      if (this.lastPhase === 'title' && (ev.code === 'Enter' || ev.code === 'Space')) {
        ev.preventDefault();
        labAudio.unlockAndStartBgm();
        labAudio.playSfx('click');
        this.callbacks.onStart();
      } else if (this.lastPhase === 'prep' && (ev.code === 'Enter' || ev.code === 'Space')) {
        ev.preventDefault();
        labAudio.unlockAndStartBgm();
        labAudio.playSfx('click');
        this.callbacks.onLaunchPayload();
      } else if (this.lastPhase === 'vault') {
        const idx = ev.key === '1' ? 0 : ev.key === '2' ? 1 : ev.key === '3' ? 2 : -1;
        if (idx >= 0 && ANTIGEN_SHAPES[idx]) {
          this.handleVaultChoice(ANTIGEN_SHAPES[idx].shape);
        }
      }
    });
  }

  private updateMuteButton(): void {
    const muted = labAudio.isMuted();
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    this.btnMute.style.opacity = muted ? '0.72' : '1';
  }

  triggerGoldPulse(): void {
    this.goldFlash.classList.remove('active');
    // Force reflow so rapid replays re-trigger cleanly
    void this.goldFlash.offsetWidth;
    this.goldFlash.classList.add('active');
    window.setTimeout(() => {
      this.goldFlash.classList.remove('active');
    }, 360);
  }

  private renderBlueprintCards(selectedId: VaccinePlatformId, completed: VaccinePlatformId[]): void {
    this.blueprintGrid.innerHTML = '';
    for (const p of VACCINE_PLATFORMS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'blueprint-card';
      if (p.id === selectedId) card.classList.add('selected');
      if (completed.includes(p.id)) card.classList.add('completed');
      card.dataset.platform = p.id;

      card.innerHTML = `
        <div class="card-top">
          <img class="card-icon" src="${p.spritePath}" alt="${p.name}" />
          <div>
            <div class="card-name">${p.name}</div>
            <div class="card-route">${p.routeLabel}</div>
          </div>
        </div>
        <div class="card-desc">${p.description}</div>
        <div class="stat-rows">
          <div class="stat-row">
            <span>Speed</span>
            <div class="stat-bar"><div class="stat-fill" style="width:${p.speedRating}%"></div></div>
          </div>
          <div class="stat-row">
            <span>Stability</span>
            <div class="stat-bar"><div class="stat-fill" style="width:${p.stabilityRating}%"></div></div>
          </div>
          <div class="stat-row">
            <span>Badges</span>
            <div class="stat-bar"><div class="stat-fill gold" style="width:${Math.round((p.badgeYield / 3) * 100)}%"></div></div>
          </div>
        </div>
      `;

      card.addEventListener('click', () => {
        labAudio.unlockAndStartBgm();
        labAudio.playSfx('click');
        this.callbacks.onSelectPlatform(p.id);
      });

      this.blueprintGrid.appendChild(card);
    }
  }

  private renderVault(platformId: VaccinePlatformId): void {
    const plat = getPlatformById(platformId);
    this.vaultTargetSvg.innerHTML = renderAntigenSvg(plat.antigenShape, 52);
    this.vaultTargetLabel.textContent = plat.antigenLabel;
    this.vaultFeedback.textContent = 'Select the matching antigen shape key (or press 1, 2, 3)';

    this.vaultChoices.innerHTML = '';
    ANTIGEN_SHAPES.forEach((item, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vault-btn';
      btn.dataset.shape = item.shape;
      btn.innerHTML = `
        ${renderAntigenSvg(item.shape, 40)}
        <span>${index + 1}. ${item.label}</span>
      `;
      btn.addEventListener('click', () => {
        this.handleVaultChoice(item.shape, btn);
      });
      this.vaultChoices.appendChild(btn);
    });
  }

  private handleVaultChoice(shape: AntigenShape, btn?: HTMLButtonElement): void {
    const matched = this.callbacks.onVaultGuess(shape);
    if (!matched) {
      this.vaultFeedback.textContent = 'Shape mismatch — check the printed poster and try again!';
      if (btn) {
        btn.classList.add('wrong');
        window.setTimeout(() => btn.classList.remove('wrong'), 350);
      }
    }
  }

  sync(state: GameStateSnapshot): void {
    const plat = getPlatformById(state.platform);
    const phaseChanged = state.phase !== this.lastPhase;
    const platformChanged = state.platform !== this.lastPlatform;
    const completedChanged = state.completedPlatforms.length !== this.lastCompletedCount;

    // Visibility of overlays
    this.titleOverlay.classList.toggle('hidden', state.phase !== 'title');
    this.hudTop.classList.toggle('visible', state.phase !== 'title');
    this.mixerOverlay.classList.toggle('visible', state.phase === 'prep');
    this.vaultOverlay.classList.toggle('visible', state.phase === 'vault');
    this.summaryOverlay.classList.toggle('visible', state.phase === 'summary');
    this.invasionBanner.classList.toggle('visible', state.phase === 'invasion');

    const showObj =
      state.phase === 'delivery' || state.phase === 'sparring';
    this.objectiveBar.classList.toggle('visible', showObj);

    // Top HUD values
    const phaseNames: Record<string, string> = {
      title: 'DOJO READY',
      prep: 'BLUEPRINT MIXER',
      delivery: 'CELLULAR DELIVERY',
      sparring: 'DUMMY SPARRING',
      vault: 'MEMORY VAULT',
      invasion: 'VIRUS INVASION!',
      summary: 'DRILL COMPLETE',
    };
    this.hudPhase.textContent = phaseNames[state.phase] ?? 'DOJO';
    this.hudPlatform.textContent = plat.shortName;
    this.hudSpeed.textContent = `${state.activationSpeed.toFixed(2)}x`;
    this.hudBadges.textContent = `${state.memoryBadges}`;

    // Re-render mixer cards only when needed
    if (state.phase === 'prep' && (phaseChanged || platformChanged || completedChanged)) {
      this.renderBlueprintCards(state.platform, state.completedPlatforms);
    }

    // Re-render vault when entering vault phase
    if (state.phase === 'vault' && (phaseChanged || platformChanged)) {
      this.renderVault(state.platform);
    }

    // Objective text
    if (state.phase === 'delivery') {
      if (plat.requiresRibosome && !state.ribosomeDelivered) {
        this.objTag.textContent = 'STEP 1:';
        this.objText.textContent =
          'Guide the Lipid Nanoparticle through shifting gates to the RIBOSOME! Bump Scouts for speed.';
      } else {
        this.objTag.textContent = plat.requiresRibosome ? 'STEP 2:' : 'DELIVER:';
        this.objText.textContent =
          'Deliver the harmless target poster to the DENDRITIC CELL on the right!';
      }
    } else if (state.phase === 'sparring') {
      this.objTag.textContent = 'SPARRING DRILL:';
      this.objText.textContent = `Intercept harmless Dummy Germs (${state.dummiesCleared}/${state.dummiesTotal}) — zero pathogen damage!`;
    }

    // Invasion clock
    if (state.phase === 'invasion') {
      this.invasionClock.textContent = `${state.invasionHours.toFixed(1)} HRS`;
    }

    // Summary card content
    if (state.phase === 'summary' && phaseChanged) {
      const hrs = Math.max(1, Math.round(state.invasionHours));
      this.summaryHeadline.textContent = `NEUTRALIZED IN ${hrs} HOURS!`;
      this.summaryTrainedTime.textContent = `${hrs} Hours`;
      this.summaryStats.innerHTML = `
        <strong>${plat.name}</strong> trained radiant Memory Cells with <strong>0% real-pathogen damage</strong>!<br />
        Activation Speed: <strong>${state.activationSpeed.toFixed(2)}x</strong> &bull;
        Total Memory Badges: <strong>${state.memoryBadges}</strong> (${state.completedPlatforms.length}/4 platforms mastered)
      `;
    }

    this.lastPhase = state.phase;
    this.lastPlatform = state.platform;
    this.lastCompletedCount = state.completedPlatforms.length;
  }
}
