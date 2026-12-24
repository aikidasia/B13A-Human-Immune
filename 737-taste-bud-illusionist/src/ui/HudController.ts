import {
  AROMAS,
  AROMA_BY_ID,
  FLASKS,
  FLAVOR_ORDERS,
  GEAR_ITEMS,
  TASTES,
} from '../data/chemistry';
import {
  AromaId,
  FlaskId,
  FlavorOrder,
  GearId,
  PerceptionResult,
  SaveData,
  TasteKey,
  TasteProfile,
} from '../types';

export interface HudActions {
  onStart: () => void;
  onTasteChange: (key: TasteKey, value: number) => void;
  onToggleAroma: (id: AromaId) => void;
  onDropAromaOnCanvas: (clientX: number, clientY: number, id: AromaId) => boolean;
  onToggleStuffy: () => void;
  onClearAirway: () => void;
  onResetMix: () => void;
  onServe: () => void;
  onNextOrder: () => void;
  onToggleSandbox: () => void;
  onToggleMute: () => void;
  onBuyOrEquipFlask: (id: FlaskId) => void;
  onBuyOrEquipGear: (id: GearId) => void;
}

export interface HudRenderState {
  screen: 'title' | 'playing' | 'gameover';
  mode: 'orders' | 'sandbox';
  order: FlavorOrder | null;
  orderIndex: number;
  tastes: TasteProfile;
  aromas: AromaId[];
  stuffyNose: boolean;
  perception: PerceptionResult;
  save: SaveData;
  muted: boolean;
}

export class HudController {
  private actions: HudActions;
  private sliderInputs = new Map<TasteKey, HTMLInputElement>();
  private sliderValueEls = new Map<TasteKey, HTMLElement>();
  private targetTickEls = new Map<TasteKey, HTMLElement>();
  private aromaButtons = new Map<AromaId, HTMLButtonElement>();

  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private hudRoot = document.getElementById('hud-root')!;
  private hudOrderProgress = document.getElementById('hud-order-progress')!;
  private hudStars = document.getElementById('hud-stars')!;
  private hudRp = document.getElementById('hud-rp')!;
  private btnModeToggle = document.getElementById('btn-mode-toggle') as HTMLButtonElement;
  private btnShop = document.getElementById('btn-shop') as HTMLButtonElement;
  private shopNotifyDot = document.getElementById('shop-notify-dot')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private airwayBanner = document.getElementById('airway-banner')!;
  private airwayIcon = document.getElementById('airway-icon')!;
  private airwayText = document.getElementById('airway-text')!;
  private btnStuffy = document.getElementById('btn-stuffy') as HTMLButtonElement;
  private btnClearFlask = document.getElementById('btn-clear-flask') as HTMLButtonElement;

  private orderPanelHeading = document.getElementById('order-panel-heading')!;
  private orderTag = document.getElementById('order-tag')!;
  private orderCardBox = document.getElementById('order-card-box')!;
  private orderName = document.getElementById('order-name')!;
  private orderClue = document.getElementById('order-clue')!;
  private orderHints = document.getElementById('order-hints')!;

  private readoutTongue = document.getElementById('readout-tongue')!;
  private readoutBrain = document.getElementById('readout-brain')!;
  private matchWrap = document.getElementById('match-wrap')!;
  private matchPct = document.getElementById('match-pct')!;
  private matchBarFill = document.getElementById('match-bar-fill')!;
  private btnClearAirway = document.getElementById('btn-clear-airway') as HTMLButtonElement;
  private btnServe = document.getElementById('btn-serve') as HTMLButtonElement;

  private aromaCountLabel = document.getElementById('aroma-count-label')!;
  private completeModal = document.getElementById('complete-modal')!;
  private completeTitle = document.getElementById('complete-title')!;
  private completeStars = document.getElementById('complete-stars')!;
  private completeRewards = document.getElementById('complete-rewards')!;
  private completeFact = document.getElementById('complete-fact')!;
  private btnNextOrder = document.getElementById('btn-next-order') as HTMLButtonElement;
  private btnOpenShopFromComplete = document.getElementById('btn-open-shop-from-complete') as HTMLButtonElement;

  private shopModal = document.getElementById('shop-modal')!;
  private shopRpBadge = document.getElementById('shop-rp-badge')!;
  private btnCloseShop = document.getElementById('btn-close-shop') as HTMLButtonElement;
  private shopFlasksGrid = document.getElementById('shop-flasks-grid')!;
  private shopGearGrid = document.getElementById('shop-gear-grid')!;
  private dragGhost = document.getElementById('drag-ghost')!;

  private lastState: HudRenderState | null = null;

  constructor(actions: HudActions) {
    this.actions = actions;
    this.buildSliders();
    this.buildAromaChips();
    this.bindEvents();
  }

  markReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'START MIXING';
  }

  private buildSliders(): void {
    const container = document.getElementById('sliders-container')!;
    container.innerHTML = '';

    for (const taste of TASTES) {
      const row = document.createElement('div');
      row.className = 'taste-row';

      const head = document.createElement('div');
      head.className = 'taste-row-head';
      head.innerHTML = `<span><span class="taste-dot" style="background:${taste.color}"></span>${taste.label}</span>`;

      const valEl = document.createElement('span');
      valEl.textContent = '0%';
      head.appendChild(valEl);

      const wrap = document.createElement('div');
      wrap.className = 'slider-wrap';

      const tick = document.createElement('div');
      tick.className = 'target-tick hud-hidden';
      wrap.appendChild(tick);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = '0';
      input.max = '100';
      input.step = '1';
      input.value = '0';
      input.className = 'taste-slider';
      input.style.setProperty('--thumb-color', taste.color);
      input.setAttribute('aria-label', `${taste.label} taste level`);
      input.addEventListener('input', () => {
        this.actions.onTasteChange(taste.key, Number(input.value));
      });

      wrap.appendChild(input);
      row.appendChild(head);
      row.appendChild(wrap);
      container.appendChild(row);

      this.sliderInputs.set(taste.key, input);
      this.sliderValueEls.set(taste.key, valEl);
      this.targetTickEls.set(taste.key, tick);
    }
  }

  private buildAromaChips(): void {
    const list = document.getElementById('aroma-list')!;
    list.innerHTML = '';

    for (const aroma of AROMAS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'aroma-chip';
      btn.title = `${aroma.name}: ${aroma.note}`;

      const swatch = document.createElement('span');
      swatch.className = 'aroma-swatch';
      swatch.style.background = aroma.color;
      swatch.style.borderRadius =
        aroma.shape === 'ring' ? '50%' : aroma.shape === 'diamond' ? '2px' : '4px';
      if (aroma.shape === 'diamond') swatch.style.transform = 'rotate(45deg)';

      const label = document.createElement('span');
      label.textContent = aroma.shortName;

      btn.appendChild(swatch);
      btn.appendChild(label);

      // Support both instant click/tap AND drag-and-drop into the flask!
      let startX = 0;
      let startY = 0;
      let dragging = false;

      btn.addEventListener('pointerdown', (ev) => {
        startX = ev.clientX;
        startY = ev.clientY;
        dragging = false;
        btn.setPointerCapture(ev.pointerId);
      });

      btn.addEventListener('pointermove', (ev) => {
        if (!btn.hasPointerCapture(ev.pointerId)) return;
        const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
        if (!dragging && dist > 12) {
          dragging = true;
          this.dragGhost.textContent = `🧪 ${aroma.name}`;
          this.dragGhost.style.background = aroma.color;
          this.dragGhost.style.color = '#1a233a';
          this.dragGhost.style.display = 'block';
        }
        if (dragging) {
          this.dragGhost.style.left = `${ev.clientX}px`;
          this.dragGhost.style.top = `${ev.clientY}px`;
        }
      });

      const finishPointer = (ev: PointerEvent) => {
        if (btn.hasPointerCapture(ev.pointerId)) {
          btn.releasePointerCapture(ev.pointerId);
        }
        if (dragging) {
          this.dragGhost.style.display = 'none';
          dragging = false;
          this.actions.onDropAromaOnCanvas(ev.clientX, ev.clientY, aroma.id);
        } else {
          this.actions.onToggleAroma(aroma.id);
        }
      };

      btn.addEventListener('pointerup', finishPointer);
      btn.addEventListener('pointercancel', () => {
        this.dragGhost.style.display = 'none';
        dragging = false;
      });

      list.appendChild(btn);
      this.aromaButtons.set(aroma.id, btn);
    }
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.actions.onStart());
    this.btnStuffy.addEventListener('click', () => this.actions.onToggleStuffy());
    this.btnClearAirway.addEventListener('click', () => this.actions.onClearAirway());
    this.btnClearFlask.addEventListener('click', () => this.actions.onResetMix());
    this.btnServe.addEventListener('click', () => this.actions.onServe());
    this.btnNextOrder.addEventListener('click', () => {
      this.hideCompleteModal();
      this.actions.onNextOrder();
    });
    this.btnModeToggle.addEventListener('click', () => this.actions.onToggleSandbox());
    this.btnMute.addEventListener('click', () => this.actions.onToggleMute());

    this.btnShop.addEventListener('click', () => this.openShop());
    this.btnOpenShopFromComplete.addEventListener('click', () => {
      this.hideCompleteModal();
      this.openShop();
    });
    this.btnCloseShop.addEventListener('click', () => this.closeShop());
  }

  render(state: HudRenderState): void {
    this.lastState = state;

    const isTitle = state.screen === 'title';
    this.titleOverlay.classList.toggle('hud-hidden', !isTitle);
    this.hudRoot.classList.toggle('hud-hidden', isTitle);

    this.hudOrderProgress.textContent =
      state.mode === 'sandbox'
        ? 'Sandbox Lab'
        : `Order ${state.orderIndex + 1} / ${FLAVOR_ORDERS.length}`;
    this.hudStars.textContent = String(state.save.totalStars);
    this.hudRp.textContent = `${state.save.researchPoints} RP`;
    this.btnModeToggle.textContent = state.mode === 'sandbox' ? 'Orders' : 'Sandbox';
    this.btnMute.textContent = state.muted ? '🔇' : '🔊';

    // Check if any upgrade is affordable for notification dot
    const canBuyAny =
      FLASKS.some(
        (f) => !state.save.unlockedFlasks.includes(f.id) && state.save.researchPoints >= f.cost
      ) ||
      GEAR_ITEMS.some(
        (g) => !state.save.unlockedGear.includes(g.id) && state.save.researchPoints >= g.cost
      );
    this.shopNotifyDot.classList.toggle('hud-hidden', !canBuyAny);

    // Update sliders + optional Aroma Prism target ticks
    const showTargetTicks =
      state.mode === 'orders' &&
      state.order !== null &&
      state.save.equippedGear.includes('prism');

    for (const taste of TASTES) {
      const val = state.tastes[taste.key];
      const input = this.sliderInputs.get(taste.key);
      const valEl = this.sliderValueEls.get(taste.key);
      const tickEl = this.targetTickEls.get(taste.key);
      if (input && Number(input.value) !== val) input.value = String(val);
      if (valEl) valEl.textContent = `${val}%`;
      if (tickEl) {
        if (showTargetTicks && state.order) {
          tickEl.classList.remove('hud-hidden');
          tickEl.style.left = `${state.order.targetTastes[taste.key]}%`;
        } else {
          tickEl.classList.add('hud-hidden');
        }
      }
    }

    // Update Airway banner & Stuffy Nose button
    this.airwayBanner.classList.toggle('blocked', state.stuffyNose);
    this.airwayIcon.textContent = state.stuffyNose ? '🚫' : '🌬️';
    this.airwayText.textContent = state.stuffyNose
      ? 'Retronasal Airway: BLOCKED!'
      : 'Retronasal Airway: OPEN';

    this.btnStuffy.classList.toggle('stuffy-active', state.stuffyNose);
    this.btnStuffy.textContent = state.stuffyNose ? '🤧 Stuffy Nose: ON' : '🤧 Stuffy Nose: OFF';

    // Update Order / Sandbox panel
    if (state.mode === 'sandbox' || !state.order) {
      this.orderPanelHeading.textContent = '🔬 Freeplay Lab';
      this.orderTag.textContent = 'Experiment';
      this.orderName.textContent = 'Flavor Sandbox';
      this.orderClue.textContent =
        'Mix any 5 tastes & up to 3 aroma molecules, then toggle Stuffy Nose to watch flavor vanish!';
      this.orderHints.innerHTML = '';
      this.matchWrap.classList.add('hud-hidden');
      this.btnServe.classList.add('hud-hidden');
      this.btnClearAirway.classList.add('hud-hidden');
    } else {
      this.orderPanelHeading.textContent = '📋 Flavor Order';
      this.orderTag.textContent = state.order.stuffyChallenge ? 'Stuffy Event' : 'Illusion';
      this.orderCardBox.style.background = state.order.stuffyChallenge ? '#ffe4e6' : '#fef3c7';
      this.orderName.textContent = state.order.name;
      this.orderClue.textContent = state.order.clue;

      // Render crisp hint chips (target aroma count & dominant tastes)
      const chips: string[] = [];
      chips.push(`Aromas: ${state.order.targetAromas.length}`);
      const dominant = TASTES.filter((t) => state.order!.targetTastes[t.key] >= 35).map(
        (t) => t.label
      );
      if (dominant.length > 0) chips.push(`Key: ${dominant.join(' + ')}`);
      if (state.save.equippedGear.includes('prism')) {
        chips.push(
          `Prism: ${state.order.targetAromas.map((a) => AROMA_BY_ID[a].shortName).join(', ')}`
        );
      }
      this.orderHints.innerHTML = chips.map((c) => `<span class="hint-chip">${c}</span>`).join('');

      this.matchWrap.classList.remove('hud-hidden');
      this.matchPct.textContent = `${state.perception.matchPercent}%`;
      this.matchBarFill.style.width = `${state.perception.matchPercent}%`;

      this.btnClearAirway.classList.toggle('hud-hidden', !state.stuffyNose);
      this.btnServe.classList.remove('hud-hidden');
      const ready = state.perception.matchPercent >= 75 && !state.stuffyNose;
      this.btnServe.disabled = !ready;
      this.btnServe.classList.toggle('serve-ready', ready);
      this.btnServe.textContent = state.stuffyNose
        ? 'Clear Nose to Serve!'
        : ready
          ? 'Serve Illusion! ✨'
          : 'Serve Illusion (75%+)';
    }

    // Live Dual Perception Readout
    this.readoutTongue.textContent = state.perception.tongueText;
    this.readoutBrain.textContent = state.perception.brainText;
    this.readoutBrain.classList.toggle('collapsed', state.perception.isCollapsed);

    // Aroma Molecule Chips
    this.aromaCountLabel.textContent = `${state.aromas.length} / 3 in flask`;
    for (const aroma of AROMAS) {
      const btn = this.aromaButtons.get(aroma.id);
      if (btn) {
        btn.classList.toggle('active', state.aromas.includes(aroma.id));
      }
    }

    // Refresh shop if currently open
    if (!this.shopModal.classList.contains('hud-hidden')) {
      this.renderShopContents(state.save);
    }
  }

  showCompleteModal(order: FlavorOrder, stars: number, rpAwarded: number, isFinalOrder: boolean): void {
    this.completeTitle.textContent = `${order.name} Perfected!`;
    this.completeStars.textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    this.completeRewards.textContent = `+${rpAwarded} Research Points  •  ${stars} Star${stars > 1 ? 's' : ''}`;
    this.completeFact.innerHTML = `<strong>Sensory Science:</strong> ${order.scienceFact}`;
    this.btnNextOrder.textContent = isFinalOrder ? 'Replay Orders →' : 'Next Order →';
    this.completeModal.classList.remove('hud-hidden');
  }

  hideCompleteModal(): void {
    this.completeModal.classList.add('hud-hidden');
  }

  openShop(): void {
    if (this.lastState) {
      this.renderShopContents(this.lastState.save);
    }
    this.shopModal.classList.remove('hud-hidden');
  }

  closeShop(): void {
    this.shopModal.classList.add('hud-hidden');
  }

  private renderShopContents(save: SaveData): void {
    this.shopRpBadge.textContent = `${save.researchPoints} RP`;

    this.shopFlasksGrid.innerHTML = '';
    for (const flask of FLASKS) {
      const owned = save.unlockedFlasks.includes(flask.id);
      const equipped = save.equippedFlask === flask.id;
      const canAfford = save.researchPoints >= flask.cost;

      const card = document.createElement('div');
      card.className = `shop-item ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div>
          <div class="shop-item-name">${flask.name}</div>
          <div class="shop-item-desc">${flask.perk}</div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.className = `btn-lab ${equipped ? '' : owned ? 'primary' : 'amber'}`;
      btn.textContent = equipped ? 'Equipped ✓' : owned ? 'Equip' : `Unlock (${flask.cost} RP)`;
      btn.disabled = equipped || (!owned && !canAfford);
      btn.addEventListener('click', () => this.actions.onBuyOrEquipFlask(flask.id));

      card.appendChild(btn);
      this.shopFlasksGrid.appendChild(card);
    }

    this.shopGearGrid.innerHTML = '';
    for (const gear of GEAR_ITEMS) {
      const owned = save.unlockedGear.includes(gear.id);
      const equipped = save.equippedGear.includes(gear.id);
      const canAfford = save.researchPoints >= gear.cost;

      const card = document.createElement('div');
      card.className = `shop-item ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div>
          <div class="shop-item-name">${gear.name}</div>
          <div class="shop-item-desc">${gear.perk}</div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.className = `btn-lab ${equipped ? '' : owned ? 'primary' : 'amber'}`;
      btn.textContent = equipped ? 'Active ✓' : owned ? 'Equip' : `Unlock (${gear.cost} RP)`;
      btn.disabled = !owned && !canAfford;
      btn.addEventListener('click', () => this.actions.onBuyOrEquipGear(gear.id));

      card.appendChild(btn);
      this.shopGearGrid.appendChild(card);
    }
  }
}
