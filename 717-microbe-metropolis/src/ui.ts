import { FIBER_CONFIG, HUB_CONFIG, MUCUS_SURGE_COST } from './config';
import { gameBus } from './events';
import type { FiberKind, HubState, HudSnapshot, MicrobeKind } from './types';

export function initUI(): void {
  const hudTop = document.getElementById('hud-top')!;
  const hudBottom = document.getElementById('hud-bottom')!;
  const titleOverlay = document.getElementById('title-overlay')!;
  const summaryOverlay = document.getElementById('summary-overlay')!;
  const padModal = document.getElementById('pad-modal')!;
  const padModalTitle = document.getElementById('pad-modal-title')!;
  const padOptions = document.getElementById('pad-options')!;

  const elDay = document.getElementById('hud-day')!;
  const barDay = document.getElementById('bar-day')!;
  const elScfa = document.getElementById('hud-scfa')!;
  const elMucus = document.getElementById('hud-mucus')!;
  const barMucus = document.getElementById('bar-mucus')!;
  const elFiber = document.getElementById('hud-fiber')!;
  const barFiber = document.getElementById('bar-fiber')!;
  const elSugar = document.getElementById('hud-sugar')!;
  const barSugar = document.getElementById('bar-sugar')!;
  const elPop = document.getElementById('hud-pop')!;
  const dotBifido = document.getElementById('dot-bifido')!;
  const dotLacto = document.getElementById('dot-lacto')!;
  const dotAkker = document.getElementById('dot-akker')!;
  const elEnergy = document.getElementById('hud-energy')!;
  const barEnergy = document.getElementById('energy-fill')!;
  const elActionHint = document.getElementById('action-hint')!;

  const elEventBanner = document.getElementById('event-banner')!;
  const elEventTitle = document.getElementById('event-title')!;
  const elEventSub = document.getElementById('event-sub')!;

  const btnStart = document.getElementById('btn-start')!;
  const btnRestart = document.getElementById('btn-restart')!;
  const btnPause = document.getElementById('btn-pause')!;
  const btnSpeed = document.getElementById('btn-speed')!;
  const btnMute = document.getElementById('btn-mute')!;
  const btnClosePad = document.getElementById('btn-close-pad')!;
  const btnSurge = document.getElementById('btn-surge')!;

  const fiberButtons: Record<FiberKind, HTMLElement> = {
    greens: document.getElementById('btn-greens')!,
    roots: document.getElementById('btn-roots')!,
    berries: document.getElementById('btn-berries')!,
  };

  const elTitleBest = document.getElementById('title-best')!;
  const elSumBadge = document.getElementById('summary-badge')!;
  const elSumTitle = document.getElementById('summary-title')!;
  const elSumDesc = document.getElementById('summary-desc')!;
  const elSumDays = document.getElementById('sum-days')!;
  const elSumScfa = document.getElementById('sum-scfa')!;
  const elSumDiv = document.getElementById('sum-div')!;
  const elSumCleared = document.getElementById('sum-cleared')!;

  // Device-aware control hint
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
  elActionHint.textContent = isTouch
    ? 'Tap lagoon to drop fiber · Tap pads to build · Tap sugar to clear'
    : 'Click lagoon to drop fiber · Click pads to build · Click sugar to clear';

  let lastSelectedFiber: FiberKind = 'greens';

  // Wire buttons
  btnStart.addEventListener('click', () => gameBus.emit('requestStart'));
  btnRestart.addEventListener('click', () => gameBus.emit('requestRestart'));
  btnPause.addEventListener('click', () => gameBus.emit('requestTogglePause'));
  btnSpeed.addEventListener('click', () => gameBus.emit('requestToggleSpeed'));
  btnMute.addEventListener('click', () => gameBus.emit('requestToggleMute'));
  btnSurge.addEventListener('click', () => gameBus.emit('requestMucusSurge'));
  btnClosePad.addEventListener('click', () => padModal.classList.add('hidden'));

  padModal.addEventListener('click', (e) => {
    if (e.target === padModal) padModal.classList.add('hidden');
  });

  (['greens', 'roots', 'berries'] as FiberKind[]).forEach((kind) => {
    fiberButtons[kind].addEventListener('click', () => {
      if (lastSelectedFiber === kind) {
        // Second tap/click on already-selected fiber immediately drops a cluster!
        gameBus.emit('requestQuickDrop', kind);
      } else {
        gameBus.emit('requestSelectFiber', kind);
      }
    });
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === '1') gameBus.emit('requestSelectFiber', 'greens');
    else if (e.key === '2') gameBus.emit('requestSelectFiber', 'roots');
    else if (e.key === '3') gameBus.emit('requestSelectFiber', 'berries');
    else if (e.key === '4') gameBus.emit('requestMucusSurge');
    else if (e.key === ' ') {
      if (!titleOverlay.classList.contains('hidden')) {
        e.preventDefault();
        gameBus.emit('requestStart');
      }
    } else if (e.key === 'p' || e.key === 'P') {
      if (titleOverlay.classList.contains('hidden') && summaryOverlay.classList.contains('hidden')) {
        e.preventDefault();
        gameBus.emit('requestTogglePause');
      }
    } else if (e.key === 'm' || e.key === 'M') {
      gameBus.emit('requestToggleMute');
    } else if (e.key === 'Escape') {
      padModal.classList.add('hidden');
    }
  });

  // Build / Upgrade modal renderer
  gameBus.on('padSelected', (pad: HubState, scfa: number) => {
    padOptions.innerHTML = '';
    if (!pad.kind) {
      padModalTitle.textContent = `Build Colony Hub (SCFA: ${scfa})`;
      (['bifido', 'lacto', 'akker'] as MicrobeKind[]).forEach((kind) => {
        const cfg = HUB_CONFIG[kind];
        const canAfford = scfa >= cfg.buildCost;
        const btn = document.createElement('button');
        btn.className = `hub-choice${canAfford ? '' : ' disabled'}`;
        btn.innerHTML = `
          <img src="assets/sprites/${cfg.spriteKey}.png" alt="${cfg.name}" />
          <span class="hub-choice-name">${cfg.name}</span>
          <span class="hub-choice-desc">${cfg.shortDesc}</span>
          <span class="hub-choice-cost">${cfg.buildCost} SCFA</span>
        `;
        btn.addEventListener('click', () => {
          if (canAfford) gameBus.emit('requestBuildHub', pad.padIndex, kind);
        });
        padOptions.appendChild(btn);
      });
    } else {
      const cfg = HUB_CONFIG[pad.kind];
      padModalTitle.textContent = `${cfg.name} · Lv.${pad.level}`;
      const isMax = pad.level >= 3;
      const upCost = isMax ? 0 : cfg.upgradeCosts[pad.level - 1];
      const canAfford = !isMax && scfa >= upCost;
      const btn = document.createElement('button');
      btn.className = `hub-choice${canAfford ? '' : ' disabled'}`;
      btn.style.gridColumn = '1 / -1';
      btn.innerHTML = `
        <img src="assets/sprites/${cfg.spriteKey}.png" alt="${cfg.name}" />
        <span class="hub-choice-name">${isMax ? 'Max Level Reached!' : `Upgrade to Level ${pad.level + 1}`}</span>
        <span class="hub-choice-desc">${isMax ? 'This coral colony is at peak microbiome harmony.' : 'Adds +2 friendly microbes and boosts SCFA & barrier output by 55%.'}</span>
        <span class="hub-choice-cost">${isMax ? 'MAX' : `${upCost} SCFA`}</span>
      `;
      if (canAfford) {
        btn.addEventListener('click', () => gameBus.emit('requestUpgradeHub', pad.padIndex));
      }
      padOptions.appendChild(btn);
    }
    padModal.classList.remove('hidden');
  });

  gameBus.on('closePadModal', () => {
    padModal.classList.add('hidden');
  });

  // Main HUD update listener
  gameBus.on('hudUpdate', (s: HudSnapshot) => {
    lastSelectedFiber = s.selectedFiber;

    // Screen visibility
    const isTitle = s.screen === 'title';
    const isPlaying = s.screen === 'playing';
    const isEnd = s.screen === 'gameover' || s.screen === 'victory';

    titleOverlay.classList.toggle('hidden', !isTitle);
    hudTop.classList.toggle('hidden', !isPlaying);
    hudBottom.classList.toggle('hidden', !isPlaying);
    summaryOverlay.classList.toggle('hidden', !isEnd);

    elTitleBest.textContent = `Best Record: Day ${s.bestDay} · ${s.bestScfa} SCFA`;

    if (isEnd) {
      const won = s.screen === 'victory';
      elSumBadge.textContent = won ? '7-Day Harmony Achieved' : 'Colony Disrupted';
      elSumTitle.textContent = won ? 'METROPOLIS HARMONY!' : 'MICROBIOME COLLAPSE';
      elSumDesc.textContent = s.outcomeReason;
      elSumDays.textContent = `${s.day} / ${s.maxDays}`;
      elSumScfa.textContent = `${s.totalScfa}`;
      elSumDiv.textContent = `${s.diversityCount} / 3`;
      elSumCleared.textContent = `${s.pathogensCleared}`;
      elEventBanner.classList.add('hidden');
      return;
    }

    if (!isPlaying) return;

    // Top stats
    elDay.textContent = `Day ${s.day} / ${s.maxDays}`;
    barDay.style.width = `${Math.round(s.dayProgress * 100)}%`;
    elScfa.textContent = `${s.scfa}`;
    elMucus.textContent = `${s.mucusIntegrity}%`;
    barMucus.style.width = `${s.mucusIntegrity}%`;
    barMucus.className = `mini-bar-fill ${s.mucusIntegrity > 60 ? 'fill-aqua' : s.mucusIntegrity > 30 ? 'fill-gold' : 'fill-rose'}`;

    elFiber.textContent = `${s.fiberSupply}%`;
    barFiber.style.width = `${s.fiberSupply}%`;
    barFiber.className = `mini-bar-fill ${s.fiberSupply >= 25 ? 'fill-green' : 'fill-rose'}`;

    elSugar.textContent = `${s.sugarLoad}%`;
    barSugar.style.width = `${s.sugarLoad}%`;

    dotBifido.className = `div-dot${s.speciesPresent.bifido ? ' active-bifido' : ''}`;
    dotLacto.className = `div-dot${s.speciesPresent.lacto ? ' active-lacto' : ''}`;
    dotAkker.className = `div-dot${s.speciesPresent.akker ? ' active-akker' : ''}`;
    elPop.textContent = `${s.microbeCount}`;

    // Controls
    btnPause.textContent = s.paused ? 'PLAY' : 'II';
    btnPause.classList.toggle('active', s.paused);
    btnSpeed.textContent = `${s.speedMultiplier}x`;
    btnSpeed.classList.toggle('active', s.speedMultiplier > 1);
    btnMute.textContent = s.muted ? 'MUTE' : 'SFX';
    btnMute.classList.toggle('active', s.muted);

    // Energy & dock buttons
    elEnergy.textContent = `${s.energy}`;
    barEnergy.style.width = `${Math.round((s.energy / s.maxEnergy) * 100)}%`;

    (['greens', 'roots', 'berries'] as FiberKind[]).forEach((kind) => {
      const btn = fiberButtons[kind];
      btn.classList.toggle('selected', s.selectedFiber === kind);
      btn.classList.toggle('disabled', s.energy < FIBER_CONFIG[kind].cost);
    });

    const canSurge = s.scfa >= MUCUS_SURGE_COST;
    btnSurge.classList.toggle('surge-ready', canSurge);
    btnSurge.classList.toggle('disabled', !canSurge);

    // Event banner
    if (s.alert === 'none') {
      elEventBanner.classList.add('hidden');
    } else {
      elEventBanner.classList.remove('hidden');
      if (s.alert === 'mucus_surge') {
        elEventBanner.className = 'banner-surge';
        elEventTitle.textContent = 'MUCUS SURGE ACTIVE!';
        elEventSub.textContent = 'Protective coating agents are fortifying the outer trench!';
      } else if (s.alert === 'sugar_crash') {
        elEventBanner.className = 'banner-sugar';
        elEventTitle.textContent = 'SUGAR CRASH!';
        elEventSub.textContent = 'Colony growth stalled & pathogens multiplying — drop Root Prebiotics!';
      } else if (s.alert === 'famine') {
        elEventBanner.className = 'banner-famine';
        elEventTitle.textContent = 'FAMINE ALERT!';
        elEventSub.textContent = 'Plant fibers running dry — feed colonies before populations plummet!';
      } else if (s.alert === 'junk_shift') {
        elEventBanner.className = 'banner-junk';
        elEventTitle.textContent = 'JUNK FOOD SHIFT!';
        elEventSub.textContent = 'Tap sugar cubes to clear & fortify the mucus trench!';
      }
    }
  });
}
