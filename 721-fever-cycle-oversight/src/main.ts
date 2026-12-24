import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SoundController } from './audio';
import { HudController } from './hud';
import { MapRenderer } from './mapRenderer';
import { GameSimulation } from './simulation';
import { NodeId, SavedRecords } from './types';

const DEFAULT_RECORDS: SavedRecords = {
  bestScore: 0,
  bestTimeSec: null,
  victories: 0,
  goldMedalsTotal: 0,
};

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback safely if font API rejects
    }
  }

  const canvas = document.getElementById('map-canvas') as HTMLCanvasElement;
  const renderer = new MapRenderer(canvas);
  const sound = new SoundController();
  void sound.init();

  let records: SavedRecords = { ...DEFAULT_RECORDS };
  try {
    const loaded = await loadState<SavedRecords>('fever_cycle_records_v1', DEFAULT_RECORDS);
    records = {
      bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
      bestTimeSec:
        typeof loaded.bestTimeSec === 'number' && Number.isFinite(loaded.bestTimeSec)
          ? loaded.bestTimeSec
          : null,
      victories: Number.isFinite(loaded.victories) ? loaded.victories : 0,
      goldMedalsTotal: Number.isFinite(loaded.goldMedalsTotal) ? loaded.goldMedalsTotal : 0,
    };
  } catch {
    records = { ...DEFAULT_RECORDS };
  }

  // Load generated tropical basin map image
  const bgImg = new Image();
  bgImg.src = 'assets/backgrounds/tropical_basin.png';
  bgImg.onload = () => renderer.setBackgroundImage(bgImg);

  let hud: HudController;

  const persistEndRun = (): void => {
    const st = sim.state;
    const won = st.screen === 'victory';
    const golds =
      (st.medals.speed === 'Gold' ? 1 : 0) +
      (st.medals.equity === 'Gold' ? 1 : 0) +
      (st.medals.zeroDenials === 'Gold' ? 1 : 0);

    records.bestScore = Math.max(records.bestScore, st.score);
    if (won) {
      records.victories += 1;
      records.goldMedalsTotal += golds;
      if (records.bestTimeSec === null || st.elapsed < records.bestTimeSec) {
        records.bestTimeSec = Math.round(st.elapsed);
      }
    }
    hud.updateRecords(records);
    void saveState('fever_cycle_records_v1', records);
  };

  const sim = new GameSimulation({
    onDeploy: () => sound.playDeploy(),
    onApprove: () => sound.playApprove(),
    onAuditCatch: () => sound.playAuditCatch(),
    onAuditClean: () => sound.playAuditClean(),
    onOverride: () => sound.playOverride(),
    onFeverSpike: () => sound.playFeverSpike(),
    onDenialAlert: () => sound.playDenialAlert(),
    onLogjam: () => sound.playLogjam(),
    onClearLogjam: () => sound.playClearLogjam(),
    onStabilized: () => sound.playStabilized(),
    onVictory: () => {
      sound.playVictory();
      persistEndRun();
    },
    onDefeat: () => {
      sound.playDefeat();
      persistEndRun();
    },
  });

  const startGame = (): void => {
    sound.unlockAndStartBgm();
    sound.playClick();
    sim.startNewRun();
    hud.update(sim);
  };

  hud = new HudController({
    onStart: startGame,
    onRestart: startGame,
    onTogglePause: () => {
      sound.unlockAndStartBgm();
      sound.playClick();
      if (sim.state.screen === 'playing') {
        sim.state.paused = !sim.state.paused;
        hud.update(sim);
      }
    },
    onToggleMute: () => {
      const muted = sound.toggleMute();
      hud.setMutedState(muted);
    },
    onDeployManual: (resource) => {
      sound.unlockAndStartBgm();
      sim.deployManual(resource);
      hud.update(sim);
    },
    onProposalAction: (id, action) => {
      sound.unlockAndStartBgm();
      sim.handleProposalAction(id, action);
      hud.update(sim);
    },
    onClearSelectedLogjam: () => {
      sound.unlockAndStartBgm();
      const jammed = sim.getLogjammedRouteForNode(sim.state.selectedNodeId);
      if (jammed) {
        sim.clearLogjam(jammed.id);
        hud.update(sim);
      }
    },
  });

  hud.setMutedState(sound.isMuted());
  hud.updateRecords(records);

  // Canvas pointer/touch interaction
  canvas.addEventListener('pointerdown', (e) => {
    sound.unlockAndStartBgm();
    if (sim.state.screen !== 'playing' || sim.state.paused) return;
    const hit = renderer.hitTest(e.clientX, e.clientY, sim.state);
    if (hit.type === 'logjam' && hit.id) {
      sim.clearLogjam(hit.id);
      navigator.vibrate?.(15);
      hud.update(sim);
    } else if (hit.type === 'node' && hit.id) {
      sim.selectNode(hit.id as NodeId);
      sound.playClick();
      hud.update(sim);
    }
  });

  // Keyboard shortcuts for desktop players
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();

    if (sim.state.screen === 'title' && (key === 'enter' || key === ' ')) {
      e.preventDefault();
      startGame();
      return;
    }

    if (key === 'm') {
      hud.setMutedState(sound.toggleMute());
      return;
    }

    if (sim.state.screen !== 'playing') return;

    if (key === ' ' || key === 'p') {
      e.preventDefault();
      sim.state.paused = !sim.state.paused;
      sound.playClick();
      hud.update(sim);
      return;
    }

    if (sim.state.paused) return;

    const nodeOrder: NodeId[] = ['highland', 'riverbed', 'marshland', 'mangrove', 'coastal'];
    const num = Number(key);
    if (num >= 1 && num <= 5) {
      sim.selectNode(nodeOrder[num - 1]);
      sound.playClick();
      hud.update(sim);
      return;
    }

    if (key === 'q') sim.deployManual('antimalarials');
    else if (key === 'w') sim.deployManual('bednets');
    else if (key === 'e') sim.deployManual('vector');
    else if (sim.state.proposals.length > 0) {
      const topId = sim.state.proposals[0].id;
      if (key === 'a') sim.handleProposalAction(topId, 'approve');
      else if (key === 's') sim.handleProposalAction(topId, 'audit');
      else if (key === 'd') sim.handleProposalAction(topId, 'override');
    }
    hud.update(sim);
  });

  // Responsive resize
  const onResize = (): void => {
    renderer.resize();
  };
  window.addEventListener('resize', onResize);
  renderer.resize();

  // Expose deterministic window.game handle for playtesting
  const syncWindowGame = (): void => {
    const st = sim.state;
    const sel = sim.getNode(st.selectedNodeId);
    const mappedScreen = st.screen === 'victory' ? 'gameover' : st.screen;
    if (window.game) {
      window.game.state = {
        screen: mappedScreen,
        score: st.score,
        lives: Math.max(0, 3 - st.automatedDenials),
        player: { x: sel.nx, y: sel.ny, selectedNode: sel.id },
        transmission: st.globalTransmission,
        equity: Math.round(st.equity),
        denials: st.automatedDenials,
        outbreakRisk: Math.round(st.outbreakRisk),
        timeRemaining: Math.round(st.timeRemaining),
        proposalsCount: st.proposals.length,
      };
    }
  };

  window.game = {
    state: {
      screen: 'title',
      score: 0,
      lives: 3,
      player: { x: 0.45, y: 0.48, selectedNode: 'riverbed' },
      transmission: sim.state.globalTransmission,
      equity: 100,
      denials: 0,
      outbreakRisk: 14,
      timeRemaining: 210,
      proposalsCount: 0,
    },
    sim(seconds: number) {
      const stepSize = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / stepSize));
      for (let i = 0; i < steps; i++) {
        sim.step(stepSize);
      }
      renderer.render(sim.state, 0);
      hud.update(sim);
      syncWindowGame();
    },
    pause() {
      sim.state.paused = true;
      hud.update(sim);
    },
    resume() {
      sim.state.paused = false;
      hud.update(sim);
    },
    start() {
      sim.startNewRun();
      hud.update(sim);
      syncWindowGame();
    },
    restart() {
      sim.startNewRun();
      hud.update(sim);
      syncWindowGame();
    },
  };

  hud.update(sim);
  syncWindowGame();

  // Main 60fps loop
  let lastTs = performance.now();
  const loop = (now: number): void => {
    const dt = Math.min((now - lastTs) / 1000, 0.1);
    lastTs = now;
    sim.step(dt);
    renderer.render(sim.state, dt);
    hud.update(sim);
    syncWindowGame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void bootstrap();
