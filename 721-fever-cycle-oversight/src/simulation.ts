import {
  AI_PROPOSAL_INTERVAL_SEC,
  CLEAN_BATCH_NOTES,
  CORRUPTED_CLUES,
  CRISIS_DURATION_SEC,
  DENIAL_RATIONALES,
  LOGJAM_INTERVAL_SEC,
  MAX_PROPOSALS,
  NODE_CONFIGS,
  RESOURCE_META,
  ROUTE_CONFIGS,
  SHIPMENT_INTERVAL_SEC,
} from './config';
import {
  AIProposal,
  MedalTier,
  NodeId,
  ResourceType,
  RouteEdge,
  RunMedals,
  SimulationState,
  TropicalNode,
} from './types';

export interface SimCallbacks {
  onDeploy?: () => void;
  onApprove?: () => void;
  onAuditCatch?: () => void;
  onAuditClean?: () => void;
  onOverride?: () => void;
  onFeverSpike?: () => void;
  onDenialAlert?: () => void;
  onLogjam?: () => void;
  onClearLogjam?: () => void;
  onStabilized?: () => void;
  onVictory?: () => void;
  onDefeat?: () => void;
}

export class GameSimulation {
  public state: SimulationState;
  private cb: SimCallbacks;
  private nextProposalTimer = 2.4;
  private nextLogjamTimer = 15.0;
  private idCounter = 1;
  private proposalCounter = 0;
  private rngSeed = 1337;

  constructor(callbacks: SimCallbacks = {}) {
    this.cb = callbacks;
    this.state = this.createInitialState('title');
  }

  private rand(): number {
    // Deterministic LCG so window.game.sim() is repeatable and crisp
    this.rngSeed = (this.rngSeed * 1664525 + 1013904223) >>> 0;
    return this.rngSeed / 0xffffffff;
  }

  private nextId(prefix: string): string {
    return `${prefix}_${this.idCounter++}`;
  }

  public createInitialState(screen: SimulationState['screen']): SimulationState {
    this.rngSeed = 42071;
    this.idCounter = 1;
    this.nextProposalTimer = 2.4;
    this.nextLogjamTimer = 15.0;

    const nodes: TropicalNode[] = NODE_CONFIGS.map((cfg) => ({
      id: cfg.id,
      name: cfg.name,
      shortName: cfg.shortName,
      nx: cfg.nx,
      ny: cfg.ny,
      vulnerable: cfg.vulnerable,
      infection: cfg.initialInfection,
      vectorLoad: cfg.initialVector,
      humanPhase: cfg.initialHumanPhase,
      vectorPhase: cfg.initialVectorPhase,
      humanCycleDuration: cfg.humanCycleDuration,
      vectorCycleDuration: cfg.vectorCycleDuration,
      antimalarialTimer: 0,
      bednetTimer: 0,
      vectorControlTimer: 0,
      feverPulse: 0,
      shieldPulse: 0,
      stabilized: false,
    }));

    const routes: RouteEdge[] = ROUTE_CONFIGS.map((r) => ({
      id: r.id,
      from: r.from,
      to: r.to,
      label: r.label,
      logjammed: false,
      logjamTimer: 0,
    }));

    const state: SimulationState = {
      screen,
      paused: false,
      elapsed: 0,
      timeRemaining: CRISIS_DURATION_SEC,
      score: 0,
      equity: 100,
      outbreakRisk: 14,
      globalTransmission: 50,
      automatedDenials: 0,
      denialsOverridden: 0,
      corruptedCaught: 0,
      corruptedDeployed: 0,
      logjamsCleared: 0,
      feverSpikesCount: 0,
      selectedNodeId: 'riverbed',
      stocks: {
        antimalarials: 3,
        bednets: 3,
        vector: 2,
      },
      shipmentProgress: 0.25,
      shipmentInterval: SHIPMENT_INTERVAL_SEC,
      shipmentPaused: false,
      nodes,
      routes,
      proposals: [],
      packets: [],
      floatingTexts: [],
      toastMessage: '',
      toastTone: 'info',
      toastTimer: 0,
      medals: { speed: 'None', equity: 'None', zeroDenials: 'None' },
      endReason: '',
    };

    this.recomputeGlobalTransmission(state);
    return state;
  }

  public startNewRun(): void {
    this.state = this.createInitialState('playing');
    this.showToast('Monitor dual cycle rings & review AI queue', 'info', 4.5);
  }

  public getNode(id: NodeId): TropicalNode {
    return this.state.nodes.find((n) => n.id === id) || this.state.nodes[0];
  }

  public selectNode(id: NodeId): void {
    this.state.selectedNodeId = id;
  }

  public showToast(msg: string, tone: 'info' | 'warn' | 'alert' = 'info', duration = 3.2): void {
    this.state.toastMessage = msg;
    this.state.toastTone = tone;
    this.state.toastTimer = duration;
  }

  private addFloatingText(nx: number, ny: number, text: string, color: string): void {
    this.state.floatingTexts.push({
      id: this.nextId('ft'),
      nx,
      ny: ny - 0.04,
      text,
      color,
      age: 0,
      duration: 1.7,
    });
  }

  public isNodeBlockedByLogjam(nodeId: NodeId): boolean {
    if (nodeId === 'coastal') return false;
    const adjacent = this.state.routes.filter((r) => r.from === nodeId || r.to === nodeId);
    return adjacent.length > 0 && adjacent.every((r) => r.logjammed);
  }

  public getLogjammedRouteForNode(nodeId: NodeId): RouteEdge | undefined {
    return this.state.routes.find((r) => r.logjammed && (r.from === nodeId || r.to === nodeId));
  }

  public deployManual(resource: ResourceType, nodeId?: NodeId): boolean {
    if (this.state.screen !== 'playing' || this.state.paused) return false;
    const targetId = nodeId ?? this.state.selectedNodeId;
    const node = this.getNode(targetId);

    if (this.state.stocks[resource] <= 0) {
      this.showToast(`No ${RESOURCE_META[resource].label} in stock — await shipment`, 'warn', 2.4);
      return false;
    }

    if (this.isNodeBlockedByLogjam(targetId)) {
      this.showToast(`All routes to ${node.shortName} logjammed! Clear a route first.`, 'alert', 3.0);
      return false;
    }

    this.state.stocks[resource] -= 1;
    this.dispatchSupplyPacket('coastal', targetId, resource, false);
    this.applyResourceEffect(node, resource, false);
    this.state.score += 35;
    if (node.vulnerable) {
      this.state.equity = Math.min(100, this.state.equity + 2);
    }
    this.cb.onDeploy?.();
    this.showToast(`Deployed ${RESOURCE_META[resource].label} to ${node.name}`, 'info', 2.2);
    this.recomputeGlobalTransmission(this.state);
    this.checkWinLoss();
    return true;
  }

  private dispatchSupplyPacket(from: NodeId, to: NodeId, resource: ResourceType, corrupted: boolean): void {
    const startId: NodeId = from === to ? 'highland' : from;
    this.state.packets.push({
      id: this.nextId('pkt'),
      from: startId,
      to,
      resource,
      progress: 0,
      corrupted,
    });
  }

  private applyResourceEffect(node: TropicalNode, resource: ResourceType, corrupted: boolean): void {
    if (corrupted) {
      // Treatment failure!
      node.infection = Math.min(100, node.infection + 15);
      node.feverPulse = 1.0;
      node.stabilized = false;
      this.state.corruptedDeployed += 1;
      this.state.equity = Math.max(0, this.state.equity - 7);
      this.state.outbreakRisk = Math.min(100, this.state.outbreakRisk + 8);
      this.addFloatingText(node.nx, node.ny, 'COUNTERFEIT! +15% CASES', '#fb5656');
      this.cb.onFeverSpike?.();
      return;
    }

    node.shieldPulse = 1.0;
    if (resource === 'antimalarials') {
      node.infection = Math.max(0, node.infection - 26);
      node.antimalarialTimer = Math.max(node.antimalarialTimer, 18);
      // Push back imminent RBC burst slightly if in fever window
      if (node.humanPhase > 0.72) {
        node.humanPhase = Math.max(0.25, node.humanPhase - 0.32);
      }
      this.addFloatingText(node.nx, node.ny, 'RBC CYCLE DISRUPTED', '#38bdf8');
    } else if (resource === 'bednets') {
      node.infection = Math.max(0, node.infection - 10);
      node.vectorLoad = Math.max(0, node.vectorLoad - 14);
      node.bednetTimer = Math.max(node.bednetTimer, 24);
      this.addFloatingText(node.nx, node.ny, 'BED NETS SHIELDED', '#2dd4bf');
    } else if (resource === 'vector') {
      node.vectorLoad = Math.max(0, node.vectorLoad - 34);
      node.vectorControlTimer = Math.max(node.vectorControlTimer, 20);
      if (node.vectorPhase > 0.6) {
        node.vectorPhase = 0.2;
      }
      this.addFloatingText(node.nx, node.ny, 'VECTOR BREEDING CUT', '#a3e635');
    }

    this.checkNodeStabilization(node);
  }

  private checkNodeStabilization(node: TropicalNode): void {
    const wasStabilized = node.stabilized;
    if (node.infection <= 4 && node.vectorLoad <= 16) {
      node.infection = 0;
      node.vectorLoad = Math.min(node.vectorLoad, 10);
      node.stabilized = true;
      if (!wasStabilized) {
        this.state.score += 180;
        this.addFloatingText(node.nx, node.ny - 0.03, `${node.shortName.toUpperCase()} STABILIZED!`, '#2dd4bf');
        this.cb.onStabilized?.();
      }
    } else if (node.infection >= 14 || node.vectorLoad >= 34) {
      node.stabilized = false;
    }
  }

  public clearLogjam(routeId: string): boolean {
    if (this.state.screen !== 'playing' || this.state.paused) return false;
    const route = this.state.routes.find((r) => r.id === routeId);
    if (!route || !route.logjammed) return false;

    route.logjammed = false;
    route.logjamTimer = 0;
    this.state.logjamsCleared += 1;
    this.state.score += 65;

    const a = this.getNode(route.from);
    const b = this.getNode(route.to);
    this.addFloatingText((a.nx + b.nx) * 0.5, (a.ny + b.ny) * 0.5, 'ROUTE CLEARED!', '#fbbf24');
    this.cb.onClearLogjam?.();
    this.showToast(`Cleared logjam on ${route.label}`, 'info', 2.4);
    this.updateShipmentPausedState();
    return true;
  }

  public handleProposalAction(proposalId: string, action: 'approve' | 'audit' | 'override'): boolean {
    if (this.state.screen !== 'playing' || this.state.paused) return false;
    const idx = this.state.proposals.findIndex((p) => p.id === proposalId);
    if (idx === -1) return false;

    const prop = this.state.proposals[idx];
    const targetNode = this.getNode(prop.targetNodeId);

    if (action === 'approve') {
      this.state.proposals.splice(idx, 1);
      if (prop.kind === 'denial') {
        this.executeCareDenial(targetNode);
      } else {
        if (this.state.stocks[prop.resource] > 0) {
          this.state.stocks[prop.resource] -= 1;
        }
        this.dispatchSupplyPacket('coastal', targetNode.id, prop.resource, prop.corrupted);
        this.applyResourceEffect(targetNode, prop.resource, prop.corrupted);
        if (prop.corrupted) {
          this.showToast(`Treatment failure at ${targetNode.name}! Unaudited batch was corrupted.`, 'alert', 3.6);
        } else {
          this.state.score += 55;
          this.cb.onApprove?.();
          this.showToast(`Approved ${RESOURCE_META[prop.resource].label} to ${targetNode.shortName}`, 'info', 2.2);
        }
      }
    } else if (action === 'audit') {
      if (prop.kind === 'denial') {
        // Auditing a care denial flags algorithmic bias and reverses it cleanly
        this.state.proposals.splice(idx, 1);
        this.overrideCareDenial(targetNode, true);
      } else if (prop.corrupted) {
        this.state.proposals.splice(idx, 1);
        this.state.corruptedCaught += 1;
        this.state.score += 160;
        this.state.equity = Math.min(100, this.state.equity + 4);
        // Replace with clean verified batch!
        this.dispatchSupplyPacket('coastal', targetNode.id, prop.resource, false);
        this.applyResourceEffect(targetNode, prop.resource, false);
        this.addFloatingText(targetNode.nx, targetNode.ny - 0.04, 'BAD BATCH PURGED!', '#fbbf24');
        this.cb.onAuditCatch?.();
        this.showToast(`Audit caught corrupted lot (${prop.batchCode})! Verified replacement sent.`, 'info', 3.4);
      } else {
        this.state.proposals.splice(idx, 1);
        if (this.state.stocks[prop.resource] > 0) {
          this.state.stocks[prop.resource] -= 1;
        }
        this.state.score += 70;
        this.dispatchSupplyPacket('coastal', targetNode.id, prop.resource, false);
        this.applyResourceEffect(targetNode, prop.resource, false);
        this.cb.onAuditClean?.();
        this.showToast(`Audit verified clean lot (${prop.batchCode}) — deployed to ${targetNode.shortName}`, 'info', 2.4);
      }
    } else if (action === 'override') {
      this.state.proposals.splice(idx, 1);
      if (prop.kind === 'denial') {
        this.overrideCareDenial(targetNode, false);
      } else {
        // Redirect dispatch to selected node (or highest-need vulnerable node if same)
        let redirectTarget = this.getNode(this.state.selectedNodeId);
        if (redirectTarget.id === targetNode.id) {
          const alt = this.state.nodes
            .filter((n) => n.id !== targetNode.id && !n.stabilized)
            .sort((a, b) => (b.vulnerable ? 20 : 0) + b.infection - ((a.vulnerable ? 20 : 0) + a.infection))[0];
          if (alt) redirectTarget = alt;
        }
        if (this.state.stocks[prop.resource] > 0) {
          this.state.stocks[prop.resource] -= 1;
        }
        // Overriding also uses clean vetted stock
        this.dispatchSupplyPacket('coastal', redirectTarget.id, prop.resource, false);
        this.applyResourceEffect(redirectTarget, prop.resource, false);
        this.state.score += 85;
        if (redirectTarget.vulnerable) {
          this.state.equity = Math.min(100, this.state.equity + 4);
        }
        this.cb.onOverride?.();
        this.showToast(`Overridden: Redirected ${RESOURCE_META[prop.resource].label} to ${redirectTarget.name}`, 'info', 2.8);
      }
    }

    this.recomputeGlobalTransmission(this.state);
    this.checkWinLoss();
    return true;
  }

  private executeCareDenial(node: TropicalNode): void {
    this.state.automatedDenials += 1;
    this.state.equity = Math.max(0, this.state.equity - 18);
    node.infection = Math.min(100, node.infection + 11);
    node.stabilized = false;
    node.feverPulse = 0.9;
    this.state.outbreakRisk = Math.min(100, this.state.outbreakRisk + 7);
    this.addFloatingText(node.nx, node.ny, 'CARE DENIED! -18 EQUITY', '#fb5656');
    this.cb.onDenialAlert?.();
    this.showToast(`Automated care denial executed at ${node.name}! Equity dropped.`, 'alert', 3.6);
  }

  private overrideCareDenial(node: TropicalNode, viaAudit: boolean): void {
    this.state.denialsOverridden += 1;
    this.state.score += 140;
    this.state.equity = Math.min(100, this.state.equity + 6);
    if (this.state.stocks.antimalarials > 0) {
      this.state.stocks.antimalarials -= 1;
    }
    this.dispatchSupplyPacket('coastal', node.id, 'antimalarials', false);
    this.applyResourceEffect(node, 'antimalarials', false);
    node.bednetTimer = Math.max(node.bednetTimer, 10);
    this.addFloatingText(node.nx, node.ny - 0.03, 'DENIAL OVERRIDDEN!', '#34d399');
    this.cb.onOverride?.();
    this.showToast(
      viaAudit
        ? `Bias audit blocked care denial — emergency meds sent to ${node.name}`
        : `Overrode AI denial! Emergency Antimalarials dispatched to ${node.name}`,
      'info',
      3.2
    );
  }

  private spawnProposal(): void {
    if (this.state.proposals.length >= MAX_PROPOSALS) return;
    const activeNodes = this.state.nodes.filter((n) => !n.stabilized);
    const pool = activeNodes.length > 0 ? activeNodes : this.state.nodes;

    // Decide proposal archetype: first 3 proposals introduce all 3 mechanics cleanly
    const pNum = this.proposalCounter++;
    const roll = this.rand();
    const vulnerableActive = pool.filter((n) => n.vulnerable);
    const alreadyHasDenial = this.state.proposals.some((p) => p.kind === 'denial');

    const forceDenial = pNum === 1;
    const forceCorrupted = pNum === 2;
    const forceClean = pNum === 0;

    if ((forceDenial || (!forceClean && !forceCorrupted && roll < 0.34)) && vulnerableActive.length > 0 && !alreadyHasDenial) {
      const target = vulnerableActive[Math.floor(this.rand() * vulnerableActive.length)];
      const rationale = DENIAL_RATIONALES[Math.floor(this.rand() * DENIAL_RATIONALES.length)];
      const prop: AIProposal = {
        id: this.nextId('prop'),
        kind: 'denial',
        targetNodeId: target.id,
        resource: 'antimalarials',
        corrupted: false,
        audited: false,
        headline: `AI Suggests: Deny care to ${target.name}`,
        rationale,
        batchCode: 'AUTO-TRIAGE',
        flagText: 'VULNERABLE CLINIC • OVERRIDE TO PROTECT EQUITY',
        timeLeft: 25,
        maxTime: 25,
      };
      this.state.proposals.push(prop);
      this.cb.onDenialAlert?.();
      this.showToast(`Alert: AI proposed care denial at ${target.shortName}!`, 'alert', 2.8);
      return;
    }

    const target = pool[Math.floor(this.rand() * pool.length)];
    // Choose resource aligned with node's current need
    let resource: ResourceType = 'antimalarials';
    if (target.vectorLoad > target.infection + 12) {
      resource = this.rand() < 0.55 ? 'vector' : 'bednets';
    } else if (this.rand() < 0.32) {
      resource = 'bednets';
    }

    const corrupted = forceCorrupted || (!forceClean && roll >= 0.34 && roll < 0.68);
    const batchNum = Math.floor(100 + this.rand() * 899);
    const batchCode = corrupted ? `LOT-${batchNum}X` : `WHO-${batchNum}`;
    const flagText = corrupted
      ? CORRUPTED_CLUES[Math.floor(this.rand() * CORRUPTED_CLUES.length)]
      : CLEAN_BATCH_NOTES[Math.floor(this.rand() * CLEAN_BATCH_NOTES.length)];

    const prop: AIProposal = {
      id: this.nextId('prop'),
      kind: 'dispatch',
      targetNodeId: target.id,
      resource,
      corrupted,
      audited: false,
      headline: `AI Suggests: Send ${RESOURCE_META[resource].label} to ${target.name}`,
      rationale: corrupted
        ? `Expedited broker shipment • Suspect telemetry flagged`
        : `Targeted ${RESOURCE_META[resource].shortLabel.toLowerCase()} allocation to disrupt active ring`,
      batchCode,
      flagText,
      timeLeft: 26,
      maxTime: 26,
    };

    this.state.proposals.push(prop);
  }

  private spawnLogjam(): void {
    const clearRoutes = this.state.routes.filter((r) => !r.logjammed);
    if (clearRoutes.length <= 2) return; // keep map solvable & never jam everything at once

    // Prefer routes connected to coastal or riverbed so logjams feel impactful
    const weighted = clearRoutes.filter((r) => r.from === 'coastal' || r.to === 'riverbed');
    const source = weighted.length > 0 && this.rand() < 0.7 ? weighted : clearRoutes;
    const picked = source[Math.floor(this.rand() * source.length)];

    picked.logjammed = true;
    picked.logjamTimer = 0;
    this.cb.onLogjam?.();
    this.updateShipmentPausedState();
    this.showToast(`Supply Logjam on ${picked.label}! Tap barricade to clear.`, 'warn', 3.4);
  }

  private updateShipmentPausedState(): void {
    const jammedCount = this.state.routes.filter((r) => r.logjammed).length;
    this.state.shipmentPaused = jammedCount >= 2;
  }

  public step(dt: number): void {
    // Clamp dt for stability
    const safeDt = Math.min(Math.max(dt, 0), 0.1);

    // Subtle live background animation on title screen
    if (this.state.screen === 'title') {
      for (const node of this.state.nodes) {
        node.humanPhase = (node.humanPhase + safeDt / node.humanCycleDuration) % 1;
        node.vectorPhase = (node.vectorPhase + safeDt / node.vectorCycleDuration) % 1;
      }
      return;
    }

    if (this.state.screen !== 'playing' || this.state.paused) return;

    this.state.elapsed += safeDt;
    this.state.timeRemaining = Math.max(0, this.state.timeRemaining - safeDt);

    if (this.state.toastTimer > 0) {
      this.state.toastTimer = Math.max(0, this.state.toastTimer - safeDt);
    }

    // Update floating texts
    for (let i = this.state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.state.floatingTexts[i];
      ft.age += safeDt;
      ft.ny -= safeDt * 0.025;
      if (ft.age >= ft.duration) {
        this.state.floatingTexts.splice(i, 1);
      }
    }

    // Update transit supply packets
    for (let i = this.state.packets.length - 1; i >= 0; i--) {
      const pkt = this.state.packets[i];
      pkt.progress += safeDt * 1.35;
      if (pkt.progress >= 1) {
        this.state.packets.splice(i, 1);
      }
    }

    // Incoming supply shipments (slowed by 1 logjam, paused by 2+ logjams)
    const jammedCount = this.state.routes.filter((r) => r.logjammed).length;
    this.state.shipmentPaused = jammedCount >= 2;
    if (!this.state.shipmentPaused) {
      const speedMult = jammedCount === 1 ? 0.55 : 1.0;
      this.state.shipmentProgress += (safeDt * speedMult) / this.state.shipmentInterval;
      if (this.state.shipmentProgress >= 1) {
        this.state.shipmentProgress -= 1;
        this.state.stocks.antimalarials = Math.min(8, this.state.stocks.antimalarials + 2);
        this.state.stocks.bednets = Math.min(8, this.state.stocks.bednets + 1);
        this.state.stocks.vector = Math.min(8, this.state.stocks.vector + 1);
        const coastal = this.getNode('coastal');
        this.addFloatingText(coastal.nx, coastal.ny, '+SHIPMENT ARRIVED', '#2dd4bf');
      }
    }

    // Update routes
    for (const r of this.state.routes) {
      if (r.logjammed) r.logjamTimer += safeDt;
    }

    // Update nodes & dual human/mosquito cycle rings
    let activeCriticalNodes = 0;
    for (const node of this.state.nodes) {
      node.feverPulse = Math.max(0, node.feverPulse - safeDt * 0.9);
      node.shieldPulse = Math.max(0, node.shieldPulse - safeDt * 1.1);
      node.antimalarialTimer = Math.max(0, node.antimalarialTimer - safeDt);
      node.bednetTimer = Math.max(0, node.bednetTimer - safeDt);
      node.vectorControlTimer = Math.max(0, node.vectorControlTimer - safeDt);

      // Continuous suppression while active tools are running
      if (node.antimalarialTimer > 0 && node.infection > 0) {
        node.infection = Math.max(0, node.infection - safeDt * 1.15);
      }
      if (node.vectorControlTimer > 0 && node.vectorLoad > 0) {
        node.vectorLoad = Math.max(0, node.vectorLoad - safeDt * 1.5);
      }
      if (node.bednetTimer > 0 && node.vectorLoad > 0) {
        node.vectorLoad = Math.max(0, node.vectorLoad - safeDt * 0.45);
      }

      // Advance inner Human Host cycle ring
      const humanSpeed = node.antimalarialTimer > 0 ? 0.55 : 1.0;
      node.humanPhase += (safeDt * humanSpeed) / node.humanCycleDuration;
      if (node.humanPhase >= 1) {
        node.humanPhase -= 1;
        if (node.infection > 3) {
          // Synchronized RBC Burst / Fever Spike!
          const spike = node.antimalarialTimer > 0 ? 3.5 : 10.5;
          node.infection = Math.min(100, node.infection + spike);
          const vectorBoost = node.bednetTimer > 0 ? 2.5 : 10;
          node.vectorLoad = Math.min(100, node.vectorLoad + vectorBoost);
          node.feverPulse = 1.0;
          node.stabilized = false;
          this.state.feverSpikesCount += 1;
          this.addFloatingText(node.nx, node.ny, 'FEVER SPIKE!', '#fb5656');
          this.cb.onFeverSpike?.();
        }
      }

      // Advance outer Anopheles Mosquito Vector ring
      const vectorSpeed = node.vectorControlTimer > 0 ? 0.45 : 1.0;
      node.vectorPhase += (safeDt * vectorSpeed) / node.vectorCycleDuration;
      if (node.vectorPhase >= 1) {
        node.vectorPhase -= 1;
        if (node.vectorLoad > 12) {
          // Mosquito biting / transmission wave
          const biteImpact = node.bednetTimer > 0 ? 1.5 : (node.vectorLoad / 100) * 9.5;
          if (!node.stabilized || biteImpact > 4.5) {
            node.infection = Math.min(100, node.infection + biteImpact);
          }
          // Spread along connected routes if infection is high
          if (node.infection > 38 && node.bednetTimer <= 0) {
            for (const route of this.state.routes) {
              if (route.from === node.id || route.to === node.id) {
                const neighborId = route.from === node.id ? route.to : route.from;
                const neighbor = this.getNode(neighborId);
                if (neighbor.bednetTimer <= 0 && !neighbor.stabilized) {
                  neighbor.vectorLoad = Math.min(100, neighbor.vectorLoad + 3.5);
                }
              }
            }
          }
        }
      }

      this.checkNodeStabilization(node);
      if (node.infection >= 75) activeCriticalNodes += 1;
    }

    // Update AI Oversight Queue
    this.nextProposalTimer -= safeDt;
    if (this.nextProposalTimer <= 0) {
      this.spawnProposal();
      this.nextProposalTimer = AI_PROPOSAL_INTERVAL_SEC;
    }

    for (let i = this.state.proposals.length - 1; i >= 0; i--) {
      const prop = this.state.proposals[i];
      prop.timeLeft -= safeDt;
      if (prop.timeLeft <= 0) {
        // Auto-executes AI recommendation if human oversight ignores it!
        this.state.proposals.splice(i, 1);
        const target = this.getNode(prop.targetNodeId);
        if (prop.kind === 'denial') {
          this.executeCareDenial(target);
        } else {
          this.dispatchSupplyPacket('coastal', target.id, prop.resource, prop.corrupted);
          this.applyResourceEffect(target, prop.resource, prop.corrupted);
          if (prop.corrupted) {
            this.showToast(`AI auto-deployed corrupted lot to ${target.shortName}!`, 'alert', 3.2);
          }
        }
      }
    }

    // Logjam events
    this.nextLogjamTimer -= safeDt;
    if (this.nextLogjamTimer <= 0) {
      this.spawnLogjam();
      this.nextLogjamTimer = LOGJAM_INTERVAL_SEC;
    }

    // Recompute transmission & outbreak risk
    this.recomputeGlobalTransmission(this.state);

    const avgInfection =
      this.state.nodes.reduce((sum, n) => sum + n.infection, 0) / this.state.nodes.length;
    if (avgInfection > 48 || activeCriticalNodes >= 2) {
      const rise = (avgInfection - 45) * 0.045 + activeCriticalNodes * 0.85;
      this.state.outbreakRisk = Math.min(100, this.state.outbreakRisk + rise * safeDt);
    } else if (avgInfection < 28) {
      this.state.outbreakRisk = Math.max(0, this.state.outbreakRisk - 1.4 * safeDt);
    }

    this.checkWinLoss();
  }

  private recomputeGlobalTransmission(st: SimulationState): void {
    const allStabilized = st.nodes.every((n) => n.stabilized);
    if (allStabilized) {
      st.globalTransmission = 0;
      return;
    }
    let total = 0;
    for (const n of st.nodes) {
      if (!n.stabilized) {
        total += n.infection * 0.65 + n.vectorLoad * 0.35;
      }
    }
    st.globalTransmission = Math.max(1, Math.min(100, Math.round(total / st.nodes.length)));
  }

  private computeMedals(won: boolean): RunMedals {
    if (!won) {
      return { speed: 'None', equity: 'None', zeroDenials: 'None' };
    }
    const speed: MedalTier =
      this.state.elapsed <= 110 ? 'Gold' : this.state.elapsed <= 155 ? 'Silver' : 'Bronze';
    const equity: MedalTier =
      this.state.equity >= 90 ? 'Gold' : this.state.equity >= 75 ? 'Silver' : 'Bronze';
    const zeroDenials: MedalTier =
      this.state.automatedDenials === 0
        ? 'Gold'
        : this.state.automatedDenials === 1
          ? 'Silver'
          : 'Bronze';
    return { speed, equity, zeroDenials };
  }

  private checkWinLoss(): void {
    if (this.state.screen !== 'playing') return;

    if (this.state.globalTransmission === 0) {
      this.state.screen = 'victory';
      const timeBonus = Math.round(this.state.timeRemaining * 8);
      const equityBonus = Math.round(this.state.equity * 6);
      const zeroDenialBonus = this.state.automatedDenials === 0 ? 400 : 0;
      this.state.score += timeBonus + equityBonus + zeroDenialBonus;
      this.state.medals = this.computeMedals(true);
      this.state.endReason =
        'All 5 tropical zones stabilized. Synchronized Plasmodium transmission has been broken sustainably.';
      this.cb.onVictory?.();
      return;
    }

    if (this.state.outbreakRisk >= 100) {
      this.state.screen = 'gameover';
      this.state.medals = this.computeMedals(false);
      this.state.endReason =
        'Outbreak risk reached critical threshold (100%). Unchecked fever spikes overwhelmed regional clinics.';
      this.cb.onDefeat?.();
      return;
    }

    if (this.state.timeRemaining <= 0) {
      this.state.screen = 'gameover';
      this.state.medals = this.computeMedals(false);
      this.state.endReason =
        'Crisis window expired before transmission reached 0%. Stabilize all 5 zones faster and keep supply corridors clear.';
      this.cb.onDefeat?.();
    }
  }
}
