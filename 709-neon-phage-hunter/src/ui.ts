import { GameScene } from './scenes/GameScene';
import { HudSnapshot, ReceptorType } from './types';
import { gameAudio } from './audio';

export function bindHudAndOverlays(scene: GameScene): void {
  const uiLayer = document.getElementById('ui-layer')!;
  const titleOverlay = document.getElementById('title-overlay')!;
  const roundOverlay = document.getElementById('round-overlay')!;
  const gameoverOverlay = document.getElementById('gameover-overlay')!;

  const btnPlay = document.getElementById('btn-play') as HTMLButtonElement;
  const btnNextRound = document.getElementById('btn-next-round') as HTMLButtonElement;
  const btnReplayRound = document.getElementById('btn-replay-round') as HTMLButtonElement;
  const btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;
  const btnTitle = document.getElementById('btn-title') as HTMLButtonElement;
  const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  const btnRestartHud = document.getElementById('btn-restart-hud') as HTMLButtonElement;
  const btnAntibiotic = document.getElementById('btn-antibiotic') as HTMLButtonElement;

  const hudRound = document.getElementById('hud-round')!;
  const hudBugs = document.getElementById('hud-bugs')!;
  const hudTimer = document.getElementById('hud-timer')!;
  const hudFloraBar = document.getElementById('hud-flora-bar')!;
  const hudScore = document.getElementById('hud-score')!;
  const titleHighscore = document.getElementById('title-highscore')!;
  const controlHint = document.getElementById('control-hint')!;
  const abBtnText = document.getElementById('ab-btn-text')!;
  const abFill = document.getElementById('ab-fill')!;

  const roundKicker = document.getElementById('round-kicker')!;
  const roundTitle = document.getElementById('round-title')!;
  const roundDesc = document.getElementById('round-desc')!;
  const roundBonus = document.getElementById('round-bonus')!;
  const roundScore = document.getElementById('round-score')!;
  const roundBest = document.getElementById('round-best')!;

  const goRound = document.getElementById('go-round')!;
  const goScore = document.getElementById('go-score')!;
  const goBest = document.getElementById('go-best')!;

  const recButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.receptor-btn'));

  // Device-aware control hint
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    controlHint.textContent = 'Drag to aim & release to launch · Tap locks & Pulse';
  }

  // Enable Play button once scene is ready
  scene.bus.on('ready', () => {
    btnPlay.disabled = false;
    btnPlay.textContent = 'Play';
  });

  // Button listeners
  btnPlay.addEventListener('click', () => scene.startNewGame());
  btnNextRound.addEventListener('click', () => scene.startNextRound());
  btnReplayRound.addEventListener('click', () => scene.restartCurrentRound());
  btnRetry.addEventListener('click', () => scene.restartCurrentRound());
  btnTitle.addEventListener('click', () => scene.returnToTitle());
  btnRestartHud.addEventListener('click', () => scene.restartCurrentRound());
  btnAntibiotic.addEventListener('click', () => scene.triggerAntibiotic());

  btnMute.addEventListener('click', () => {
    const muted = gameAudio.toggleMute();
    btnMute.textContent = muted ? 'MUTE' : 'SFX';
  });

  for (const btn of recButtons) {
    btn.addEventListener('click', () => {
      const type = btn.dataset.type as ReceptorType | undefined;
      if (type) scene.selectReceptor(type);
    });
  }

  const updateUI = (snap: HudSnapshot) => {
    // Toggle screen layers
    titleOverlay.classList.toggle('hidden', snap.screen !== 'title');
    roundOverlay.classList.toggle('hidden', snap.screen !== 'roundclear');
    gameoverOverlay.classList.toggle('hidden', snap.screen !== 'gameover');
    uiLayer.classList.toggle('hidden', snap.screen !== 'playing');

    titleHighscore.textContent = `Best Score: ${snap.highScore.toLocaleString()}`;
    btnMute.textContent = snap.muted ? 'MUTE' : 'SFX';

    // Top HUD
    hudRound.textContent = `${snap.round} / ${snap.totalRounds}`;
    hudBugs.textContent = `${snap.bugsRemaining}`;
    hudScore.textContent = snap.score.toLocaleString();

    const pct = snap.floraMaxTime > 0 ? Math.max(0, (snap.floraTime / snap.floraMaxTime) * 100) : 0;
    hudTimer.textContent = `${snap.floraTime.toFixed(1)}s`;
    hudFloraBar.style.width = `${pct.toFixed(1)}%`;
    const isWarn = snap.floraTime <= 10;
    hudFloraBar.classList.toggle('warning', isWarn);
    hudTimer.style.color = isWarn ? '#ff4769' : '#34f5b5';

    // Receptor active state
    for (const btn of recButtons) {
      btn.classList.toggle('active', btn.dataset.type === snap.selectedReceptor);
    }

    // Antibiotic Pulse button
    const abPct = Math.round(snap.antibioticCharge);
    const abReady = abPct >= 100;
    abFill.style.width = `${abPct}%`;
    btnAntibiotic.disabled = !abReady;
    btnAntibiotic.classList.toggle('ready', abReady);
    abBtnText.textContent = abReady
      ? snap.vulnerableBugs > 0
        ? `⚡ FIRE PULSE (${snap.vulnerableBugs})`
        : '⚡ PULSE READY [F]'
      : `⚡ Antibiotic ${abPct}%`;

    // Round Clear Overlay
    if (snap.screen === 'roundclear') {
      roundKicker.textContent = snap.isVictory ? 'Microbiome Restored' : 'Sector Sterilized';
      roundTitle.textContent = snap.isVictory ? 'ALL SECTORS CLEARED!' : `ROUND ${snap.round} CLEARED`;
      roundDesc.textContent = snap.isVictory
        ? 'Outstanding bioengineering! Every superbug outbreak was neutralized while healthy gut flora thrived.'
        : `${snap.roundName} sanitized ahead of the flora timer.`;
      roundBonus.textContent = `+${snap.lastSpeedBonus.toLocaleString()}`;
      roundScore.textContent = snap.score.toLocaleString();
      roundBest.textContent = snap.highScore.toLocaleString();
      btnNextRound.textContent = snap.isVictory ? 'Play Again' : 'Next Round';
    }

    // Game Over Overlay
    if (snap.screen === 'gameover') {
      goRound.textContent = `${snap.round} / ${snap.totalRounds}`;
      goScore.textContent = snap.score.toLocaleString();
      goBest.textContent = snap.highScore.toLocaleString();
    }
  };

  scene.bus.on('hud', updateUI);
}
