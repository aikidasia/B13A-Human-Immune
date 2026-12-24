import { GameSimulation } from './simulation';
import { AIProposal, MedalTier, ResourceType, SavedRecords, SimulationState } from './types';

export interface HudActions {
  onStart: () => void;
  onRestart: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onDeployManual: (resource: ResourceType) => void;
  onProposalAction: (id: string, action: 'approve' | 'audit' | 'override') => void;
  onClearSelectedLogjam: () => void;
}

export class HudController {
  private actions: HudActions;
  private lastQueueSignature = '';
  private lastScreen: string = '';

  // Cached DOM references
  private elTransmission = document.getElementById('hud-transmission')!;
  private elBarTransmission = document.getElementById('bar-transmission')!;
  private elEquity = document.getElementById('hud-equity')!;
  private elDenials = document.getElementById('hud-denials')!;
  private elTimer = document.getElementById('hud-timer')!;
  private elRisk = document.getElementById('hud-risk')!;
  private elScore = document.getElementById('hud-score')!;

  private elStockMeds = document.getElementById('stock-antimalarials')!;
  private elStockNets = document.getElementById('stock-bednets')!;
  private elStockVector = document.getElementById('stock-vector')!;
  private btnDeployMeds = document.getElementById('deploy-antimalarials') as HTMLButtonElement;
  private btnDeployNets = document.getElementById('deploy-bednets') as HTMLButtonElement;
  private btnDeployVector = document.getElementById('deploy-vector') as HTMLButtonElement;

  private elShipLabel = document.getElementById('shipment-label')!;
  private elShipFill = document.getElementById('shipment-fill')!;
  private elShipEta = document.getElementById('shipment-eta')!;

  private elSelectedName = document.getElementById('selected-node-name')!;
  private elSelectedMeta = document.getElementById('selected-node-meta')!;
  private btnClearJam = document.getElementById('btn-clear-jam') as HTMLButtonElement;

  private elQueueCount = document.getElementById('queue-count')!;
  private elQueueList = document.getElementById('queue-list')!;
  private elMapToast = document.getElementById('map-toast')!;

  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private elTitleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private elTitleRecords = document.getElementById('title-records')!;

  private elEndOverlay = document.getElementById('end-overlay')!;
  private elEndKicker = document.getElementById('end-kicker')!;
  private elEndTitle = document.getElementById('end-title')!;
  private elEndDesc = document.getElementById('end-desc')!;
  private elMedalGrid = document.getElementById('medal-grid')!;
  private elSummaryStats = document.getElementById('summary-stats')!;
  private btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

  constructor(actions: HudActions) {
    this.actions = actions;
    this.bindEvents();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.actions.onStart());
    this.btnPlayAgain.addEventListener('click', () => this.actions.onRestart());
    this.btnRestart.addEventListener('click', () => this.actions.onRestart());
    this.btnPause.addEventListener('click', () => this.actions.onTogglePause());
    this.btnMute.addEventListener('click', () => this.actions.onToggleMute());

    this.btnDeployMeds.addEventListener('click', () => this.actions.onDeployManual('antimalarials'));
    this.btnDeployNets.addEventListener('click', () => this.actions.onDeployManual('bednets'));
    this.btnDeployVector.addEventListener('click', () => this.actions.onDeployManual('vector'));
    this.btnClearJam.addEventListener('click', () => this.actions.onClearSelectedLogjam());

    // Delegated click handler for AI Oversight Queue buttons
    this.elQueueList.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest('button[data-action]') as HTMLButtonElement | null;
      if (!target) return;
      const propId = target.dataset.propId;
      const action = target.dataset.action as 'approve' | 'audit' | 'override' | undefined;
      if (propId && action) {
        this.actions.onProposalAction(propId, action);
      }
    });
  }

  public setMutedState(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    this.btnMute.classList.toggle('active', muted);
  }

  public updateRecords(records: SavedRecords): void {
    if (records.victories > 0) {
      const bestTimeStr =
        records.bestTimeSec !== null ? `${Math.round(records.bestTimeSec)}s` : '--';
      this.elTitleRecords.textContent = `Best Score: ${records.bestScore}  •  Fastest Clear: ${bestTimeStr}  •  Gold Medals: ${records.goldMedalsTotal}`;
    } else {
      this.elTitleRecords.textContent = 'Tip: Audit suspect lots and override AI care denials for Gold medals.';
    }
  }

  public update(sim: GameSimulation): void {
    const st = sim.state;

    // Top HUD metrics
    this.elTransmission.textContent = `${st.globalTransmission}%`;
    this.elTransmission.className = `metric-val ${
      st.globalTransmission === 0 ? 'good' : st.globalTransmission >= 45 ? 'danger' : 'warn'
    }`;
    this.elBarTransmission.style.width = `${st.globalTransmission}%`;

    this.elEquity.textContent = `${Math.round(st.equity)}%`;
    this.elEquity.className = `metric-val ${
      st.equity >= 85 ? 'good' : st.equity >= 65 ? 'warn' : 'danger'
    }`;

    this.elDenials.textContent = `${st.automatedDenials}`;
    this.elDenials.className = `metric-val ${st.automatedDenials === 0 ? 'good' : 'danger'}`;

    const mins = Math.floor(st.timeRemaining / 60);
    const secs = Math.floor(st.timeRemaining % 60);
    this.elTimer.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
    this.elTimer.className = `metric-val ${st.timeRemaining <= 35 ? 'danger' : ''}`;

    const riskInt = Math.round(st.outbreakRisk);
    this.elRisk.textContent = `${riskInt}%`;
    this.elRisk.className = `metric-val ${riskInt >= 65 ? 'danger' : riskInt >= 40 ? 'warn' : ''}`;

    this.elScore.textContent = `SCORE ${st.score}`;
    this.btnPause.textContent = st.paused ? 'RESUME' : 'PAUSE';
    this.btnPause.classList.toggle('active', st.paused);

    // Supplies
    this.elStockMeds.textContent = `${st.stocks.antimalarials}`;
    this.elStockNets.textContent = `${st.stocks.bednets}`;
    this.elStockVector.textContent = `${st.stocks.vector}`;
    const canInteract = st.screen === 'playing' && !st.paused;
    this.btnDeployMeds.disabled = !canInteract || st.stocks.antimalarials <= 0;
    this.btnDeployNets.disabled = !canInteract || st.stocks.bednets <= 0;
    this.btnDeployVector.disabled = !canInteract || st.stocks.vector <= 0;

    // Shipment bar
    this.elShipFill.style.width = `${Math.round(st.shipmentProgress * 100)}%`;
    this.elShipFill.classList.toggle('paused', st.shipmentPaused);
    if (st.shipmentPaused) {
      this.elShipLabel.textContent = 'Shipments Paused (Logjam)';
      this.elShipEta.textContent = 'BLOCKED';
    } else {
      const eta = Math.max(1, Math.ceil((1 - st.shipmentProgress) * st.shipmentInterval));
      this.elShipLabel.textContent = 'Next Shipment';
      this.elShipEta.textContent = `${eta}s`;
    }

    // Selected node info
    const sel = sim.getNode(st.selectedNodeId);
    this.elSelectedName.textContent = `${sel.name}${sel.vulnerable ? ' (Vulnerable Clinic)' : ''}`;
    this.elSelectedMeta.textContent = sel.stabilized
      ? 'Stabilized • Transmission broken'
      : `Cases ${Math.round(sel.infection)}% • Vector ${Math.round(sel.vectorLoad)}% — Tap stock above to deploy`;

    const jammedRoute = sim.getLogjammedRouteForNode(sel.id);
    this.btnClearJam.classList.toggle('visible', Boolean(jammedRoute));

    // Map Toast
    if (st.toastTimer > 0 && st.toastMessage) {
      this.elMapToast.textContent = st.toastMessage;
      this.elMapToast.className = `visible ${st.toastTone === 'alert' ? 'alert' : st.toastTone === 'warn' ? 'warn' : ''}`;
    } else {
      this.elMapToast.className = '';
    }

    // AI Oversight Queue (only rebuild HTML when proposal IDs change; update timers smoothly in place!)
    this.elQueueCount.textContent = `${st.proposals.length} PENDING`;
    const sig = st.proposals.map((p) => p.id).join('|');
    if (sig !== this.lastQueueSignature) {
      this.lastQueueSignature = sig;
      this.renderQueueCards(st.proposals);
    } else {
      this.updateQueueTimers(st.proposals);
    }

    // Overlays
    if (st.screen !== this.lastScreen) {
      this.lastScreen = st.screen;
      document.body.classList.toggle('screen-title', st.screen === 'title');
      window.dispatchEvent(new Event('resize'));
      this.elTitleOverlay.classList.toggle('hidden', st.screen !== 'title');
      const isEnd = st.screen === 'victory' || st.screen === 'gameover';
      this.elEndOverlay.classList.toggle('hidden', !isEnd);
      if (isEnd) {
        this.renderEndModal(st);
      }
    }
  }

  private renderQueueCards(proposals: AIProposal[]): void {
    if (proposals.length === 0) {
      this.elQueueList.innerHTML =
        '<div class="queue-empty">AI Allocation System scanning nodes...<br>Next proposal incoming shortly. Deploy stock manually on any map node anytime.</div>';
      return;
    }

    this.elQueueList.innerHTML = proposals
      .map((p) => {
        const cardClass =
          p.kind === 'denial'
            ? 'proposal-card denial'
            : p.corrupted
              ? 'proposal-card suspect'
              : 'proposal-card';
        const badgeText =
          p.kind === 'denial'
            ? 'AI CARE DENIAL'
            : p.corrupted
              ? 'SUSPECT BATCH'
              : 'AI DISPATCH';
        const pct = Math.max(0, Math.min(100, (p.timeLeft / p.maxTime) * 100));
        const approveLabel = p.kind === 'denial' ? 'Allow' : 'Approve';
        const overrideLabel = 'Override';

        return `
          <div class="${cardClass}" data-card-id="${p.id}">
            <div class="prop-head">
              <span class="prop-badge">${badgeText}</span>
              <span class="prop-timer" data-timer-id="${p.id}">${Math.ceil(p.timeLeft)}s</span>
            </div>
            <div class="prop-text">${p.headline}</div>
            <div class="prop-meta">${p.rationale}<br><strong>${p.batchCode}:</strong> ${p.flagText}</div>
            <div class="prop-timer-bar">
              <div class="prop-timer-fill" data-bar-id="${p.id}" style="width:${pct}%"></div>
            </div>
            <div class="prop-actions">
              <button class="prop-btn btn-approve" type="button" data-prop-id="${p.id}" data-action="approve">${approveLabel}</button>
              <button class="prop-btn btn-audit" type="button" data-prop-id="${p.id}" data-action="audit">Audit</button>
              <button class="prop-btn btn-override" type="button" data-prop-id="${p.id}" data-action="override">${overrideLabel}</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  private updateQueueTimers(proposals: AIProposal[]): void {
    for (const p of proposals) {
      const tEl = this.elQueueList.querySelector(`[data-timer-id="${p.id}"]`);
      if (tEl) tEl.textContent = `${Math.ceil(p.timeLeft)}s`;
      const bEl = this.elQueueList.querySelector(`[data-bar-id="${p.id}"]`) as HTMLElement | null;
      if (bEl) {
        const pct = Math.max(0, Math.min(100, (p.timeLeft / p.maxTime) * 100));
        bEl.style.width = `${pct}%`;
      }
    }
  }

  private tierClass(tier: MedalTier): string {
    return `tier-${tier.toLowerCase()}`;
  }

  private renderEndModal(st: SimulationState): void {
    const won = st.screen === 'victory';
    this.elEndKicker.textContent = won ? 'Operation Complete • Cycle Broken' : 'Crisis Threshold Exceeded';
    this.elEndTitle.textContent = won ? 'Transmission Eliminated' : 'Outbreak Uncontained';
    this.elEndDesc.textContent = st.endReason;

    this.elMedalGrid.innerHTML = `
      <div class="medal-card">
        <div class="medal-tier ${this.tierClass(st.medals.speed)}">${st.medals.speed}</div>
        <div class="medal-label">Speed</div>
        <div class="medal-detail">${Math.round(st.elapsed)}s elapsed</div>
      </div>
      <div class="medal-card">
        <div class="medal-tier ${this.tierClass(st.medals.equity)}">${st.medals.equity}</div>
        <div class="medal-label">Equity</div>
        <div class="medal-detail">${Math.round(st.equity)}% score</div>
      </div>
      <div class="medal-card">
        <div class="medal-tier ${this.tierClass(st.medals.zeroDenials)}">${st.medals.zeroDenials}</div>
        <div class="medal-label">0 Auto-Denials</div>
        <div class="medal-detail">${st.automatedDenials} allowed</div>
      </div>
    `;

    this.elSummaryStats.innerHTML = `
      <span>Final Score: <strong>${st.score}</strong></span>
      <span>Bad Batches Caught: <strong>${st.corruptedCaught}</strong></span>
      <span>Denials Overridden: <strong>${st.denialsOverridden}</strong></span>
      <span>Logjams Cleared: <strong>${st.logjamsCleared}</strong></span>
    `;
  }
}
