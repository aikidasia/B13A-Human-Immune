import type { BannerPayload, UIStatePayload, VerdictAction } from './types';

export interface UICallbacks {
  onStart: () => void;
  onRestart: () => void;
  onVerdict: (action: VerdictAction) => void;
  onToggleMute: () => boolean;
}

export class AuditUI {
  private readonly hudTop = document.getElementById('hud-top')!;
  private readonly hudBottom = document.getElementById('hud-bottom')!;
  private readonly titleOverlay = document.getElementById('title-overlay')!;
  private readonly gameoverOverlay = document.getElementById('gameover-overlay')!;

  private readonly scoreEl = document.getElementById('hud-score')!;
  private readonly streakPill = document.getElementById('hud-streak-pill')!;
  private readonly multEl = document.getElementById('hud-multiplier')!;
  private readonly streakCountEl = document.getElementById('hud-streak-count')!;
  private readonly timerEl = document.getElementById('hud-timer')!;
  private readonly integrityPips = Array.from(
    document.querySelectorAll<HTMLElement>('#integrity-pips .pip'),
  );
  private readonly muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

  private readonly statusBanner = document.getElementById('status-banner')!;
  private readonly scannerBar = document.getElementById('scanner-status-bar')!;
  private readonly scannerText = document.getElementById('scanner-status-text')!;
  private readonly lockdownWrap = document.getElementById('lockdown-progress-wrap')!;
  private readonly lockdownFill = document.getElementById('lockdown-progress-fill')!;

  private readonly btnSpare = document.getElementById('btn-spare') as HTMLButtonElement;
  private readonly btnApoptosis = document.getElementById('btn-apoptosis') as HTMLButtonElement;
  private readonly btnNk = document.getElementById('btn-nk') as HTMLButtonElement;

  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  private readonly titleHighscoreEl = document.getElementById('title-highscore')!;
  private readonly titleControlHint = document.getElementById('title-control-hint')!;

  private readonly goTitleEl = document.getElementById('go-title')!;
  private readonly goEyebrowEl = document.getElementById('go-eyebrow')!;
  private readonly goRankEl = document.getElementById('go-rank')!;
  private readonly goScoreEl = document.getElementById('go-score')!;
  private readonly goHighscoreEl = document.getElementById('go-highscore')!;
  private readonly goAuditedEl = document.getElementById('go-audited')!;
  private readonly goStreakAccEl = document.getElementById('go-streak-acc')!;

  private bannerTimer: number | null = null;
  private lastScreen: string | null = null;
  private ready = false;

  constructor(callbacks: UICallbacks) {
    this.applyPointerCopy();

    this.btnStart.addEventListener('click', () => {
      if (!this.ready) return;
      callbacks.onStart();
    });

    this.btnRestart.addEventListener('click', () => {
      callbacks.onRestart();
    });

    this.btnSpare.addEventListener('click', () => callbacks.onVerdict('spare'));
    this.btnApoptosis.addEventListener('click', () => callbacks.onVerdict('apoptosis'));
    this.btnNk.addEventListener('click', () => callbacks.onVerdict('nk'));

    this.muteBtn.addEventListener('click', () => {
      const muted = callbacks.onToggleMute();
      this.setMutedVisual(muted);
    });
  }

  private applyPointerCopy(): void {
    const isCoarse =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;

    if (isCoarse) {
      this.titleControlHint.textContent =
        'Tap cells to focus scanner • Tap or swipe waste to clear beam • Tap verdict below';
    }

    const subs = document.querySelectorAll<HTMLElement>('.verdict-sub');
    subs.forEach((el) => {
      const text = isCoarse ? el.dataset.touch : el.dataset.desktop;
      if (text) el.textContent = text;
    });
  }

  public markReady(muted: boolean): void {
    this.ready = true;
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'BEGIN SHIFT';
    this.setMutedVisual(muted);
  }

  public setMutedVisual(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'MUTED' : 'SFX ON';
    this.muteBtn.style.opacity = muted ? '0.65' : '1';
  }

  public showBanner(payload: BannerPayload): void {
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }

    this.statusBanner.textContent = payload.text;
    this.statusBanner.className = 'visible';
    if (payload.tone !== 'info') {
      this.statusBanner.classList.add(payload.tone);
    }

    const duration = payload.durationMs ?? 1500;
    this.bannerTimer = window.setTimeout(() => {
      this.statusBanner.classList.remove('visible');
      this.bannerTimer = null;
    }, duration);
  }

  public syncState(s: UIStatePayload): void {
    if (s.screen !== this.lastScreen) {
      this.lastScreen = s.screen;
      this.titleOverlay.classList.toggle('hidden', s.screen !== 'title');
      this.gameoverOverlay.classList.toggle('hidden', s.screen !== 'gameover');
      this.hudTop.classList.toggle('hidden', s.screen !== 'playing');
      this.hudBottom.classList.toggle('hidden', s.screen !== 'playing');

      if (s.screen === 'gameover') {
        this.populateGameOver(s);
      }
    }

    if (s.screen === 'title') {
      this.titleHighscoreEl.textContent = `BEST SHIFT: ${s.highScore}`;
      return;
    }

    if (s.screen !== 'playing') {
      return;
    }

    // Score & Streak
    this.scoreEl.textContent = String(s.score);
    this.multEl.textContent = `${s.multiplier}x`;
    this.streakCountEl.textContent = s.streak > 0 ? `${s.streak} CHAIN` : 'READY';
    this.streakPill.classList.toggle('boosted', s.multiplier >= 2);

    // Integrity pips
    for (let i = 0; i < this.integrityPips.length; i++) {
      this.integrityPips[i].classList.toggle('lost', i >= s.lives);
    }

    // Timer MM:SS
    const secs = Math.max(0, Math.ceil(s.timeLeft));
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    this.timerEl.textContent = `${mm}:${ss}`;
    this.timerEl.classList.toggle('urgent', secs <= 15);

    // Scanner status bar & button disable state
    const locked = s.lockdownLeft > 0;
    this.scannerBar.classList.toggle('lockdown', locked);
    this.scannerBar.classList.toggle('blocked', !locked && s.beamBlocked);
    this.lockdownWrap.classList.toggle('hidden', !locked);

    if (locked) {
      this.scannerText.textContent = `SCANNER LOCKDOWN ${s.lockdownLeft.toFixed(1)}s`;
      const pct = Math.min(100, Math.max(0, (s.lockdownLeft / Math.max(0.1, s.lockdownDuration)) * 100));
      this.lockdownFill.style.width = `${pct}%`;
    } else if (s.beamBlocked) {
      this.scannerText.textContent = 'BEAM BLOCKED — CLICK WASTE TO CLEAR';
    } else if (!s.hasFocusedCell) {
      this.scannerText.textContent = 'AWAITING NEXT CELL ON DESK...';
    } else if (s.focusedScanProgress < 0.99) {
      const pct = Math.round(s.focusedScanProgress * 100);
      this.scannerText.textContent = `SCANNING MHC-I WINDOW... ${pct}%`;
    } else {
      this.scannerText.textContent = 'MHC-I LOCKED — ISSUE VERDICT';
    }

    const canAct = !locked && s.hasFocusedCell;
    this.btnSpare.disabled = !canAct;
    this.btnApoptosis.disabled = !canAct;
    this.btnNk.disabled = !canAct;
  }

  private populateGameOver(s: UIStatePayload): void {
    const totalAttempts = s.cellsAudited + s.mistakes;
    const accuracy = totalAttempts > 0 ? Math.round((s.cellsAudited / totalAttempts) * 100) : 100;

    this.goEyebrowEl.textContent = s.victory ? 'IMMUNE SHIFT COMPLETED' : 'CELLULAR BREACH DETECTED';
    this.goTitleEl.textContent = s.victory ? 'SHIFT COMPLETE' : 'AUDIT TERMINATED';
    this.goTitleEl.style.color = s.victory ? '#6ee7b7' : '#ff85ae';

    let rank = 'C';
    if (s.victory && accuracy >= 92 && s.score >= 1800) rank = 'S';
    else if (s.victory && accuracy >= 80 && s.score >= 1100) rank = 'A';
    else if (s.victory || s.score >= 700) rank = 'B';
    this.goRankEl.textContent = `RANK ${rank}`;

    this.goScoreEl.textContent = String(s.score);
    this.goHighscoreEl.textContent = String(s.highScore);
    this.goAuditedEl.textContent = String(s.cellsAudited);
    this.goStreakAccEl.textContent = `${s.bestStreak} / ${accuracy}%`;
  }
}
