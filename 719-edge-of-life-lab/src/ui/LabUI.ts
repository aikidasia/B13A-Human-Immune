import {
  DIAGNOSTIC_TESTS,
  PIPETTE_UPGRADES,
  SPECIMENS,
  SPECTRUM_TRAYS,
} from '../data/specimens';
import { SpecimenDef, TraitId, TrayId } from '../types';

export interface LabUICallbacks {
  onStart: () => void;
  onRunTest: (trait: TraitId) => void;
  onSortTray: (tray: TrayId) => void;
  onDecontaminate: () => void;
  onBuyPipette: (trait: TraitId) => void;
  onNextRound: () => void;
  onToggleMute: () => boolean;
}

export class LabUI {
  private cb: LabUICallbacks;

  private titleOverlay: HTMLElement;
  private topHud: HTMLElement;
  private midPanels: HTMLElement;
  private spectrumDock: HTMLElement;
  private toastBanner: HTMLElement;
  private mascotBubble: HTMLElement;
  private roundModal: HTMLElement;
  private guideModal: HTMLElement;

  private hudRound: HTMLElement;
  private hudProgress: HTMLElement;
  private hudRp: HTMLElement;
  private hudCatalog: HTMLElement;
  private btnMute: HTMLButtonElement;

  private testButtonsEl: HTMLElement;
  private readoutCodeEl: HTMLElement;
  private readoutRareEl: HTMLElement;
  private readoutRowsEl: HTMLElement;
  private sortHintEl: HTMLElement;
  private trayGridEl: HTMLElement;

  private roundModalTitle: HTMLElement;
  private modalRp: HTMLElement;
  private roundSummaryStrip: HTMLElement;
  private upgradeGrid: HTMLElement;

  private toastTimer: number | null = null;
  private mascotTimer: number | null = null;

  constructor(callbacks: LabUICallbacks) {
    this.cb = callbacks;

    this.titleOverlay = this.mustGet('title-overlay');
    this.topHud = this.mustGet('top-hud');
    this.midPanels = this.mustGet('mid-panels');
    this.spectrumDock = this.mustGet('spectrum-dock');
    this.toastBanner = this.mustGet('toast-banner');
    this.mascotBubble = this.mustGet('mascot-bubble');
    this.roundModal = this.mustGet('round-modal');
    this.guideModal = this.mustGet('guide-modal');

    this.hudRound = this.mustGet('hud-round');
    this.hudProgress = this.mustGet('hud-progress');
    this.hudRp = this.mustGet('hud-rp');
    this.hudCatalog = this.mustGet('hud-catalog');
    this.btnMute = this.mustGet('btn-mute') as HTMLButtonElement;

    this.testButtonsEl = this.mustGet('test-buttons');
    this.readoutCodeEl = this.mustGet('readout-code');
    this.readoutRareEl = this.mustGet('readout-rare');
    this.readoutRowsEl = this.mustGet('readout-rows');
    this.sortHintEl = this.mustGet('sort-hint');
    this.trayGridEl = this.mustGet('tray-grid');

    this.roundModalTitle = this.mustGet('round-modal-title');
    this.modalRp = this.mustGet('modal-rp');
    this.roundSummaryStrip = this.mustGet('round-summary-strip');
    this.upgradeGrid = this.mustGet('upgrade-grid');

    this.bindStaticControls();
    this.buildTestButtons();
    this.buildTrayButtons();
  }

  private mustGet(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required UI element #${id}`);
    return el;
  }

  private bindStaticControls(): void {
    const btnStart = this.mustGet('btn-start');
    btnStart.addEventListener('click', () => this.cb.onStart());

    const btnGuide = this.mustGet('btn-guide');
    const closeGuide = () => this.guideModal.classList.add('hidden');
    btnGuide.addEventListener('click', () => this.guideModal.classList.remove('hidden'));
    this.mustGet('btn-close-guide').addEventListener('click', closeGuide);
    this.mustGet('btn-close-guide-2').addEventListener('click', closeGuide);

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.setMuteLabel(muted);
    });

    this.mustGet('btn-next-round').addEventListener('click', () => {
      this.roundModal.classList.add('hidden');
      this.cb.onNextRound();
    });
  }

  setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
  }

  private buildTestButtons(): void {
    this.testButtonsEl.innerHTML = '';
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    for (const t of DIAGNOSTIC_TESTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'test-btn';
      btn.dataset.trait = t.id;
      btn.innerHTML = `
        <span class="test-dot" style="background:${t.colorHex}">${t.symbol}</span>
        <span class="test-info">
          <div class="test-name">${t.name}</div>
          <div class="test-sub">${t.subtitle}</div>
        </span>
        <span class="test-status">${isCoarse ? 'TEST' : `[${t.keyHint}]`}</span>
      `;
      btn.addEventListener('click', () => this.cb.onRunTest(t.id));
      this.testButtonsEl.appendChild(btn);
    }
  }

  private buildTrayButtons(): void {
    this.trayGridEl.innerHTML = '';
    for (const tray of SPECTRUM_TRAYS) {
      const card = document.createElement('div');
      card.className = 'sort-tray';
      card.dataset.tray = tray.id;
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <div class="tray-bar" style="background:${tray.colorHex}"></div>
        <div class="tray-title">${tray.title}</div>
        <div class="tray-desc">${tray.shortDesc}</div>
        <div class="decon-overlay hidden">
          <div class="decon-label">BIO-MUTATION GLITCH</div>
          <button type="button" class="decon-btn">DECONTAMINATE</button>
        </div>
      `;
      card.addEventListener('click', (ev) => {
        const target = ev.target as HTMLElement;
        if (target.closest('.decon-btn')) {
          ev.stopPropagation();
          this.cb.onDecontaminate();
          return;
        }
        if (card.classList.contains('disrupted')) {
          this.cb.onDecontaminate();
          return;
        }
        this.cb.onSortTray(tray.id);
      });
      this.trayGridEl.appendChild(card);
    }
  }

  showPlayingUI(): void {
    this.titleOverlay.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.midPanels.classList.remove('hidden');
    this.spectrumDock.classList.remove('hidden');
  }

  updateHud(round: number, index: number, total: number, rp: number, discoveredCount: number): void {
    this.hudRound.textContent = String(round);
    this.hudProgress.textContent = `${Math.min(index + 1, total)}/${total}`;
    this.hudRp.textContent = `${rp} RP`;
    this.hudCatalog.textContent = `${discoveredCount}/${SPECIMENS.length}`;
  }

  updateSpecimenPanel(
    specimen: SpecimenDef | null,
    sampleNumber: number,
    revealed: Set<TraitId>,
    ownedPipettes: Set<TraitId>,
  ): void {
    if (!specimen) return;

    const allRevealed = revealed.size >= 4;
    this.readoutCodeEl.textContent = allRevealed
      ? specimen.name
      : `Mystery #${String(sampleNumber).padStart(2, '0')}`;
    this.readoutRareEl.classList.toggle('hidden', !specimen.rare);

    // Update left test buttons
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const buttons = this.testButtonsEl.querySelectorAll<HTMLButtonElement>('.test-btn');
    buttons.forEach((btn) => {
      const trait = btn.dataset.trait as TraitId;
      const done = revealed.has(trait);
      const auto = ownedPipettes.has(trait);
      btn.classList.toggle('tested', done);
      btn.classList.toggle('auto-owned', auto);
      const statusEl = btn.querySelector('.test-status');
      if (statusEl) {
        if (done) statusEl.textContent = auto ? 'AUTO ✓' : 'DONE ✓';
        else {
          const def = DIAGNOSTIC_TESTS.find((d) => d.id === trait);
          statusEl.textContent = isCoarse ? 'TEST' : `[${def?.keyHint ?? ''}]`;
        }
      }
    });

    // Update right readout rows
    this.readoutRowsEl.innerHTML = '';
    for (const t of DIAGNOSTIC_TESTS) {
      const isRev = revealed.has(t.id);
      const res = specimen.traits[t.id];
      const row = document.createElement('div');
      row.className = `readout-row${isRev ? ' revealed' : ''}`;
      row.innerHTML = `
        <div class="readout-top">
          <span class="readout-label">${t.shortName}</span>
          <span class="readout-val ${isRev ? res.tone : ''}">${isRev ? res.badge : 'UNTESTED'}</span>
        </div>
        ${isRev ? `<div class="readout-note">${res.note}</div>` : ''}
      `;
      this.readoutRowsEl.appendChild(row);
    }

    if (revealed.size === 0) {
      this.sortHintEl.textContent = 'Run lab tests on the left, then sort into a tray below.';
    } else if (revealed.size < 4) {
      this.sortHintEl.textContent = 'Ready to sort? Tap a tray below or drag the specimen!';
    } else {
      this.sortHintEl.textContent = 'Full profile ready! Place in the matching spectrum tray.';
    }
  }

  updateDisruptedTray(disruptedTray: TrayId | null): void {
    const cards = this.trayGridEl.querySelectorAll<HTMLElement>('.sort-tray');
    cards.forEach((card) => {
      const id = card.dataset.tray as TrayId;
      const isDisrupted = disruptedTray === id;
      card.classList.toggle('disrupted', isDisrupted);
      const overlay = card.querySelector('.decon-overlay');
      if (overlay) {
        overlay.classList.toggle('hidden', !isDisrupted);
      }
    });
  }

  /** Returns which tray sits under viewport coordinates (clientX, clientY), if any */
  hitTestTray(clientX: number, clientY: number): TrayId | null {
    const cards = this.trayGridEl.querySelectorAll<HTMLElement>('.sort-tray');
    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        return card.dataset.tray as TrayId;
      }
    }
    return null;
  }

  highlightDragTray(hoveredTray: TrayId | null): void {
    const cards = this.trayGridEl.querySelectorAll<HTMLElement>('.sort-tray');
    cards.forEach((card) => {
      card.classList.toggle('drag-over', card.dataset.tray === hoveredTray);
    });
  }

  getTrayCenter(tray: TrayId): { x: number; y: number } | null {
    const card = this.trayGridEl.querySelector<HTMLElement>(`.sort-tray[data-tray="${tray}"]`);
    if (!card) return null;
    const rect = card.getBoundingClientRect();
    return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
  }

  showToast(message: string, kind: 'good' | 'mutate' | 'rare' | 'info' = 'info', durationMs = 3400): void {
    this.toastBanner.textContent = message;
    this.toastBanner.className = 'visible';
    if (kind === 'good') this.toastBanner.classList.add('toast-good');
    if (kind === 'mutate') this.toastBanner.classList.add('toast-mutate');
    if (kind === 'rare') this.toastBanner.classList.add('toast-rare');

    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.remove('visible');
      this.toastTimer = null;
    }, durationMs);
  }

  showMascotBubble(title: string, quote: string, durationMs = 3600): void {
    this.mascotBubble.innerHTML = `<strong>${title}</strong>${quote}`;
    this.mascotBubble.classList.remove('hidden');
    if (this.mascotTimer !== null) {
      window.clearTimeout(this.mascotTimer);
    }
    this.mascotTimer = window.setTimeout(() => {
      this.mascotBubble.classList.add('hidden');
      this.mascotTimer = null;
    }, durationMs);
  }

  showRoundSummary(
    round: number,
    sortedInRound: number,
    raresInRound: number,
    roundBonusRp: number,
    currentRp: number,
    ownedPipettes: Set<TraitId>,
  ): void {
    this.roundModalTitle.textContent = `Round ${round} Complete!`;
    this.modalRp.textContent = `${currentRp} RP`;
    this.roundSummaryStrip.innerHTML = `
      <span>Specimens Sorted: <strong>${sortedInRound}</strong></span>
      <span>Rare Discoveries: <strong>${raresInRound}</strong></span>
      <span>Round Bonus: <strong>+${roundBonusRp} RP</strong></span>
    `;
    this.renderUpgrades(currentRp, ownedPipettes);
    this.roundModal.classList.remove('hidden');
  }

  renderUpgrades(currentRp: number, ownedPipettes: Set<TraitId>): void {
    this.modalRp.textContent = `${currentRp} RP`;
    this.upgradeGrid.innerHTML = '';

    for (const up of PIPETTE_UPGRADES) {
      const owned = ownedPipettes.has(up.id);
      const canAfford = currentRp >= up.cost;
      const card = document.createElement('div');
      card.className = `upgrade-card${owned ? ' owned' : ''}`;
      card.innerHTML = `
        <div>
          <div class="upgrade-name" style="color:${up.colorHex}">${up.name}</div>
          <div class="upgrade-desc">${up.description}</div>
        </div>
        <button type="button" class="upgrade-buy-btn${owned ? ' installed' : ''}" ${
          owned || !canAfford ? 'disabled' : ''
        }>
          ${owned ? 'INSTALLED ✓' : `HIRE · ${up.cost} RP`}
        </button>
      `;
      const btn = card.querySelector('button');
      if (btn && !owned) {
        btn.addEventListener('click', () => this.cb.onBuyPipette(up.id));
      }
      this.upgradeGrid.appendChild(card);
    }
  }
}
