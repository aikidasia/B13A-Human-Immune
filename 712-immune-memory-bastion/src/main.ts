import Phaser from 'phaser';
import { BastionAudio } from './audio';
import { BastionScene } from './scenes/BastionScene';
import { BastionSimulation } from './simulation';
import { ToolId } from './types';
import { BastionUI } from './ui';

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors and continue boot
    }
  }

  const audio = new BastionAudio();
  void audio.init();

  const scene = new BastionScene();
  let ui: BastionUI | null = null;

  const handleState = {
    screen: 'title' as 'title' | 'playing' | 'gameover',
    score: 0,
    lives: 12,
    month: 1,
    rp: 85,
    avgCoverage: 70,
    avgIntegrity: 100,
    avgSecondaryRisk: 8,
    bastionCount: 0,
    activeOutbreaks: 0,
    paused: false,
    speed: 1 as 1 | 2,
    player: {
      selectedTool: 'vaccinate' as ToolId,
      selectedSectorId: 5,
      researchLevel: 0,
    },
  };

  function syncWindowHandle(snap: ReturnType<BastionSimulation['getSnapshot']>): void {
    handleState.screen = snap.screen;
    handleState.score = Math.round(
      snap.avgIntegrity * 10 + snap.bastionCount * 40 + snap.stats.outbreaksContained * 50
    );
    handleState.lives = snap.sectors.filter((s) => s.integrity > 0).length;
    handleState.month = snap.monthDisplay;
    handleState.rp = snap.rp;
    handleState.avgCoverage = snap.avgCoverage;
    handleState.avgIntegrity = snap.avgIntegrity;
    handleState.avgSecondaryRisk = snap.avgSecondaryRisk;
    handleState.bastionCount = snap.bastionCount;
    handleState.activeOutbreaks = snap.activeOutbreaks;
    handleState.paused = snap.paused;
    handleState.speed = snap.speed;
    handleState.player.selectedTool = snap.selectedTool;
    handleState.player.selectedSectorId = snap.selectedSectorId;
    handleState.player.researchLevel = snap.research.totalLevel;
  }

  const sim = new BastionSimulation({
    onSfx: (key, vol) => audio.play(key, vol),
    onFloatText: (sectorId, text, color) => scene.spawnFloatingText(sectorId, text, color),
    onJumpArc: (fromId, toId, blocked) => scene.spawnJumpArc(fromId, toId, blocked),
    onStateChange: (snap) => {
      ui?.render(snap);
      syncWindowHandle(snap);
    },
  });

  scene.setSimulation(sim);
  ui = new BastionUI(sim, audio);

  const host = document.getElementById('phaser-host')!;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: host,
    backgroundColor: '#070d19',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  window.game = {
    state: handleState,
    sim(seconds: number): void {
      if (sim.screen === 'title') {
        sim.start();
      }
      const stepSize = 1 / 30;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(stepSize, remaining);
        sim.step(dt, true);
        remaining -= dt;
      }
      const snap = sim.getSnapshot();
      syncWindowHandle(snap);
      ui?.render(snap);
    },
    pause(): void {
      sim.setPaused(true);
    },
    resume(): void {
      sim.setPaused(false);
    },
    restart(): void {
      sim.reset('playing');
    },
    applyTool(tool: ToolId, sectorId?: number): boolean {
      if (tool === 'research') return sim.investResearch();
      return sim.applyToolToSector(sectorId ?? sim.selectedSectorId, tool);
    },
  };

  // Initial UI render
  const initialSnap = sim.getSnapshot();
  ui.render(initialSnap);
  syncWindowHandle(initialSnap);
}

void bootstrap();
