import { BIOME_ORDER, UPGRADES, WEATHER_META } from './config';
import { gameEvents } from './events';
import { fortressAudio } from './audio';
import type { ActionId, BiomeId, GameSnapshot, UpgradeId } from './types';

export class HudController {
  private hudTop: HTMLElement;
  private hudBottom: HTMLElement;
  private modalTitle: HTMLElement;
  private modalUpgrade: HTMLElement;
  private modalEnd: HTMLElement;

  private elIntegrity: HTMLElement;
  private elIntegrityFill: HTMLElement;
  private elEnergy: HTMLElement;
  private elIncome: HTMLElement;
  private elScore: HTMLElement;
  private elWaveTitle: HTMLElement;
  private elWaveTime: HTMLElement;
  private elWaveFill: HTMLElement;

  private elWeatherBanner: HTMLElement;
  private elWeatherDot: HTMLElement;
  private elWeatherName: HTMLElement;
  private elWeatherHint: HTMLElement;

  private btnPause: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private btnStart: HTMLButtonElement;
  private btnRestart: HTMLButtonElement;
  private btnEndless: HTMLButtonElement;

  private upgradeKicker: HTMLElement;
  private upgradeGrid: HTMLElement;

  private endKicker: HTMLElement;
  private endHeading: HTMLElement;
  private endDesc: HTMLElement;
  private endScore: HTMLElement;
  private endRepelled: HTMLElement;
  private endRounds: HTMLElement;

  private biomeCards: Record<BiomeId, HTMLButtonElement>;
  private actionButtons: Record<ActionId, HTMLButtonElement>;
  private actionCostLabels: Record<ActionId, HTMLElement>;

  private lastUpgradeSignature = '';
  private lastScreen = '';

  constructor() {
    this.hudTop = this.must('hud-top');
    this.hudBottom = this.must('hud-bottom');
    this.modalTitle = this.must('modal-title');
    this.modalUpgrade = this.must('modal-upgrade');
    this.modalEnd = this.must('modal-end');

    this.elIntegrity = this.must('hud-integrity');
    this.elIntegrityFill = this.must('hud-integrity-fill');
    this.elEnergy = this.must('hud-energy');
    this.elIncome = this.must('hud-income');
    this.elScore = this.must('hud-score');
    this.elWaveTitle = this.must('hud-wave-title');
    this.elWaveTime = this.must('hud-wave-time');
    this.elWaveFill = this.must('hud-wave-fill');

    this.elWeatherBanner = this.must('weather-banner');
    this.elWeatherDot = this.must('weather-dot');
    this.elWeatherName = this.must('weather-name');
    this.elWeatherHint = this.must('weather-hint');

    this.btnPause = this.must('btn-pause') as HTMLButtonElement;
    this.btnMute = this.must('btn-mute') as HTMLButtonElement;
    this.btnStart = this.must('btn-start') as HTMLButtonElement;
    this.btnRestart = this.must('btn-restart') as HTMLButtonElement;
    this.btnEndless = this.must('btn-endless') as HTMLButtonElement;

    this.upgradeKicker = this.must('upgrade-kicker');
    this.upgradeGrid = this.must('upgrade-grid');

    this.endKicker = this.must('end-kicker');
    this.endHeading = this.must('end-heading');
    this.endDesc = this.must('end-desc');
    this.endScore = this.must('end-score');
    this.endRepelled = this.must('end-repelled');
    this.endRounds = this.must('end-rounds');

    this.biomeCards = {
      forearm: document.querySelector('.biome-card[data-biome="forearm"]') as HTMLButtonElement,
      palm: document.querySelector('.biome-card[data-biome="palm"]') as HTMLButtonElement,
      scalp: document.querySelector('.biome-card[data-biome="scalp"]') as HTMLButtonElement,
    };

    this.actionButtons = {
      sentinel: this.must('act-sentinel') as HTMLButtonElement,
      lipid: this.must('act-lipid') as HTMLButtonElement,
      ph: this.must('act-ph') as HTMLButtonElement,
      shield: this.must('act-shield') as HTMLButtonElement,
    };

    this.actionCostLabels = {
      sentinel: this.must('cost-sentinel'),
      lipid: this.must('cost-lipid'),
      ph: this.must('cost-ph'),
      shield: this.must('cost-shield'),
    };

    this.adaptControlHint();
    this.bindEvents();
    this.syncMuteLabel();

    gameEvents.on('snapshot', (snap) => this.render(snap));
  }

  private must(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }

  private adaptControlHint(): void {
    const hint = document.getElementById('title-control-hint');
    if (!hint) return;
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    hint.textContent = isCoarse
      ? 'Tap a biome to select, then tap actions below to defend'
      : 'Click a biome (or Q / W / E) & deploy treatments (1–4, Space for Shield)';
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      fortressAudio.unlockAndStartBgm();
      gameEvents.emit('sfx:play', 'click');
      gameEvents.emit('ui:start');
    });

    this.btnRestart.addEventListener('click', () => {
      fortressAudio.unlockAndStartBgm();
      gameEvents.emit('sfx:play', 'click');
      gameEvents.emit('ui:restart');
    });

    this.btnEndless.addEventListener('click', () => {
      fortressAudio.unlockAndStartBgm();
      gameEvents.emit('sfx:play', 'click');
      gameEvents.emit('ui:continue-endless');
    });

    this.btnPause.addEventListener('click', () => {
      fortressAudio.unlockAndStartBgm();
      gameEvents.emit('sfx:play', 'click');
      gameEvents.emit('ui:toggle-pause');
    });

    this.btnMute.addEventListener('click', () => {
      fortressAudio.toggleMute();
      this.syncMuteLabel();
    });

    for (const biomeId of BIOME_ORDER) {
      this.biomeCards[biomeId].addEventListener('click', () => {
        fortressAudio.unlockAndStartBgm();
        gameEvents.emit('sfx:play', 'click');
        gameEvents.emit('ui:select-biome', biomeId);
      });
    }

    (Object.keys(this.actionButtons) as ActionId[]).forEach((action) => {
      this.actionButtons[action].addEventListener('click', () => {
        fortressAudio.unlockAndStartBgm();
        gameEvents.emit('ui:action', action);
      });
    });
  }

  private syncMuteLabel(): void {
    this.btnMute.textContent = fortressAudio.isMuted() ? 'Muted' : 'SFX On';
  }

  private render(snap: GameSnapshot): void {
    const inPlay = snap.screen === 'playing' || snap.screen === 'upgrade';
    this.hudTop.classList.toggle('hidden', !inPlay);
    this.hudBottom.classList.toggle('hidden', !inPlay);

    this.modalTitle.classList.toggle('hidden', snap.screen !== 'title');
    this.modalUpgrade.classList.toggle('hidden', snap.screen !== 'upgrade');
    this.modalEnd.classList.toggle(
      'hidden',
      snap.screen !== 'gameover' && snap.screen !== 'victory',
    );

    // Top stats
    const integrityPct = Math.max(0, Math.min(100, Math.round(snap.integrity)));
    this.elIntegrity.textContent = `${integrityPct}%`;
    this.elIntegrity.className =
      'hud-val ' + (integrityPct >= 60 ? 'good' : integrityPct >= 30 ? 'warn' : 'bad');
    this.elIntegrityFill.style.width = `${integrityPct}%`;

    this.elEnergy.textContent = `${Math.floor(snap.bioEnergy)}`;
    this.elIncome.textContent = `+${snap.bioIncomePerSec.toFixed(1)}/s`;
    this.elScore.textContent = `${Math.floor(snap.score)}`;

    const remaining = Math.max(0, Math.ceil(snap.roundDuration - snap.roundElapsed));
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    this.elWaveTitle.textContent = snap.endless
      ? `Endless R${snap.round}`
      : `Round ${snap.round} / ${snap.maxRounds}`;
    this.elWaveTime.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
    const pct = Math.max(0, Math.min(100, (snap.roundElapsed / Math.max(1, snap.roundDuration)) * 100));
    this.elWaveFill.style.width = `${pct}%`;

    this.btnPause.textContent = snap.paused ? 'Resume' : 'Pause';

    // Weather banner
    const showWeather = snap.screen === 'playing' && snap.weather.type !== 'clear';
    this.elWeatherBanner.classList.toggle('active', showWeather);
    if (showWeather) {
      const meta = WEATHER_META[snap.weather.type];
      this.elWeatherBanner.style.borderColor = meta.color;
      this.elWeatherDot.style.backgroundColor = meta.color;
      this.elWeatherDot.style.color = meta.color;
      this.elWeatherName.textContent = `${meta.label} (${Math.ceil(snap.weather.remaining)}s)`;
      this.elWeatherName.style.color = meta.color;
      this.elWeatherHint.textContent = meta.hint;
    }

    // Biome cards
    for (const biomeId of BIOME_ORDER) {
      const b = snap.biomes[biomeId];
      const card = this.biomeCards[biomeId];
      card.classList.toggle('selected', snap.selectedBiome === biomeId);
      card.classList.toggle('danger', b.acidMantle < 35 || b.breachFlash > 0.15);

      const sentEl = card.querySelector('[data-field="sentinels"]');
      if (sentEl) {
        sentEl.textContent =
          b.enzymeShieldTimer > 0
            ? `Shield ${Math.ceil(b.enzymeShieldTimer)}s`
            : `${b.sentinelCount}/${b.maxSentinels} Flora`;
      }

      const phEl = card.querySelector('[data-field="ph"]') as HTMLElement | null;
      if (phEl) {
        phEl.textContent = b.ph.toFixed(1);
        const phGood = b.ph >= 4.5 && b.ph <= 5.5;
        const phWarn = b.ph >= 4.1 && b.ph <= 6.1;
        phEl.style.color = phGood ? '#7bd67c' : phWarn ? '#f5b841' : '#f05a65';
      }

      const sebumVal = Math.round(b.sebum);
      const floraVal = Math.round(b.flora);
      const mantleVal = Math.round(b.acidMantle);

      const setMetric = (key: string, val: number) => {
        const vEl = card.querySelector(`[data-field="${key}"]`) as HTMLElement | null;
        if (vEl) vEl.textContent = `${val}%`;
        const barEl = card.querySelector(`[data-bar="${key}"]`) as HTMLElement | null;
        if (barEl) barEl.style.width = `${Math.max(0, Math.min(100, val))}%`;
      };
      setMetric('sebum', sebumVal);
      setMetric('flora', floraVal);
      setMetric('mantle', mantleVal);
    }

    // Action bar
    const selBiome = snap.biomes[snap.selectedBiome];
    const sentinelFull = selBiome.sentinelCount >= selBiome.maxSentinels;

    (Object.keys(this.actionButtons) as ActionId[]).forEach((act) => {
      const btn = this.actionButtons[act];
      const cost = snap.actionCosts[act];
      const costEl = this.actionCostLabels[act];

      if (act === 'shield' && snap.shieldCooldown > 0.1) {
        costEl.textContent = `${Math.ceil(snap.shieldCooldown)}s`;
        btn.disabled = true;
      } else if (act === 'sentinel' && sentinelFull) {
        costEl.textContent = 'Full';
        btn.disabled = true;
      } else {
        costEl.textContent = `${cost} Bio`;
        btn.disabled = snap.screen !== 'playing' || snap.paused || snap.bioEnergy < cost;
      }
    });

    // Between-round upgrades modal
    if (snap.screen === 'upgrade') {
      const sig = `${snap.round}:${snap.upgradeChoices.join(',')}`;
      if (sig !== this.lastUpgradeSignature) {
        this.lastUpgradeSignature = sig;
        this.upgradeKicker.textContent = `Round ${snap.round} Survived!`;
        this.renderUpgradeCards(snap);
      }
    }

    // End modal
    if ((snap.screen === 'gameover' || snap.screen === 'victory') && snap.screen !== this.lastScreen) {
      const won = snap.screen === 'victory';
      this.endKicker.textContent = won ? 'Living Armor Secured' : 'Acid Mantle Collapsed';
      this.endHeading.innerHTML = won
        ? 'Fortress <span>Thriving!</span>'
        : 'Barrier <span>Breached</span>';
      this.endDesc.textContent = won
        ? 'Your Staphylococcus epidermidis sentinels, golden lipid barrier, and balanced pH repelled every storm across Forearm, Palm, and Scalp!'
        : 'Harsh weather shifts and invading pathogens stripped the acid mantle. Keep pH near 5.0 and shield against Chemical Wash Tides!';
      this.endScore.textContent = `${Math.floor(snap.score)}`;
      this.endRepelled.textContent = `${snap.invadersRepelled}`;
      this.endRounds.textContent = `${won ? snap.round : Math.max(0, snap.round - 1)}`;
      this.btnEndless.style.display = won ? 'inline-block' : 'none';
    }

    this.lastScreen = snap.screen;
  }

  private renderUpgradeCards(snap: GameSnapshot): void {
    this.upgradeGrid.innerHTML = '';
    snap.upgradeChoices.forEach((uid: UpgradeId) => {
      const def = UPGRADES[uid];
      const curLv = snap.upgrades[uid];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div>
          <span class="upgrade-badge" style="color:${def.accentColor};">${def.badge} &middot; LV ${curLv + 1}/${def.maxLevel}</span>
          <div class="upgrade-name" style="margin-top:6px;">${def.name}</div>
          <div class="upgrade-desc" style="margin-top:4px;">${def.description}</div>
        </div>
        <div class="upgrade-cta">Select Adaptation &rarr;</div>
      `;
      card.addEventListener('click', () => {
        fortressAudio.unlockAndStartBgm();
        gameEvents.emit('sfx:play', 'click');
        gameEvents.emit('ui:choose-upgrade', uid);
      });
      this.upgradeGrid.appendChild(card);
    });
  }
}
