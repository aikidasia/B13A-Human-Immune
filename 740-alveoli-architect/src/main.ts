import Phaser from 'phaser';
import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LEVELS } from './levels';
import { LungScene } from './scenes/LungScene';
import { LungSim } from './sim/LungSim';
import type { SaveProgress, ToolId, UpgradeId } from './types';
import { HudController } from './ui/HudController';

const SAVE_KEY = 'alveoli_architect_progress_v1';

const DEFAULT_SAVE: SaveProgress = {
  schemaVersion: 1,
  unlockedLevel: 0,
  bestRatioByLevel: {},
  bestSaByLevel: {},
};

async function boot(): Promise<void> {
  // Wait for bundled offline Chakra Petch fonts so canvas & DOM typography render crisply
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback safely if font API rejects
    }
  }

  const sim = new LungSim();
  const audio = createAudio({
    bgmVolume: 0.36,
    sfxVolume: 0.72,
    muteStorageKey: 'alveoli_architect_mute',
    defaultSfxMinGapMs: 45,
  });

  // Load audio assets asynchronously (playable after first user gesture)
  void audio.load({
    bgm: 'assets/audio/bgm_bio_ambient.mp3',
    place_branch: 'assets/audio/sfx_place_branch.wav',
    place_alveoli: 'assets/audio/sfx_place_alveoli.wav',
    place_strut: 'assets/audio/sfx_place_strut.wav',
    prune: 'assets/audio/sfx_prune.wav',
    pulse: 'assets/audio/sfx_pulse.wav',
    bubble_warn: 'assets/audio/sfx_bubble_warn.wav',
    bubble_pop: 'assets/audio/sfx_bubble_pop.wav',
    upgrade: 'assets/audio/sfx_upgrade.wav',
    win: 'assets/audio/sfx_win.wav',
    click: 'assets/audio/sfx_click.wav',
  });

  let bgmStarted = false;
  const ensureAudioStarted = (): void => {
    audio.unlock();
    if (!bgmStarted) {
      bgmStarted = true;
      audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  };

  let progress: SaveProgress = { ...DEFAULT_SAVE };

  const hud = new HudController(sim, {
    onStart: () => {
      ensureAudioStarted();
      sim.loadLevel(sim.levelIndex, 'playing');
      hud.hideAllModals();
      hud.sync();
      hud.showAlert(sim.level.subtitle, 'info');
    },
    onSelectLevel: (idx: number) => {
      ensureAudioStarted();
      if (idx > progress.unlockedLevel) return;
      sim.loadLevel(idx, 'playing');
      hud.hideAllModals();
      hud.sync();
      hud.showAlert(sim.level.subtitle, 'info');
    },
    onSelectTool: (tool: ToolId) => {
      ensureAudioStarted();
      sim.selectedTool = tool;
      hud.sync();
    },
    onBuyUpgrade: (id: UpgradeId) => {
      ensureAudioStarted();
      sim.buyUpgrade(id);
      hud.sync();
    },
    onToggleMute: () => {
      audio.unlock();
      return audio.toggleMute();
    },
    onReset: () => {
      ensureAudioStarted();
      sim.loadLevel(sim.levelIndex, 'playing');
      hud.hideAllModals();
      hud.sync();
      hud.showAlert('Thoracic cavity cleared. Ready to redesign.', 'info');
    },
    onClickSound: () => {
      audio.unlock();
      audio.playSfx('click', { volume: 0.55 });
    },
  });

  hud.setMutedVisual(audio.isMuted());

  // Hydrate persistent progress defensively
  const rawSaved = await loadState<Partial<SaveProgress>>(SAVE_KEY, DEFAULT_SAVE);
  if (rawSaved && typeof rawSaved === 'object') {
    progress = {
      schemaVersion: 1,
      unlockedLevel: Number.isFinite(rawSaved.unlockedLevel)
        ? Math.max(0, Math.min(LEVELS.length - 1, Number(rawSaved.unlockedLevel)))
        : 0,
      bestRatioByLevel:
        rawSaved.bestRatioByLevel && typeof rawSaved.bestRatioByLevel === 'object'
          ? { ...rawSaved.bestRatioByLevel }
          : {},
      bestSaByLevel:
        rawSaved.bestSaByLevel && typeof rawSaved.bestSaByLevel === 'object'
          ? { ...rawSaved.bestSaByLevel }
          : {},
    };
  }
  hud.hydrateProgress(progress);

  sim.on('alert', (text, tone) => {
    hud.showAlert(text, tone);
  });

  sim.on('levelWon', (lvlIdx) => {
    const nextUnlocked = Math.min(LEVELS.length - 1, Math.max(progress.unlockedLevel, lvlIdx + 1));
    progress.unlockedLevel = nextUnlocked;
    progress.bestRatioByLevel[lvlIdx] = Math.max(
      progress.bestRatioByLevel[lvlIdx] ?? 0,
      Math.round(sim.saToVRatio * 10) / 10,
    );
    progress.bestSaByLevel[lvlIdx] = Math.max(
      progress.bestSaByLevel[lvlIdx] ?? 0,
      Math.round(sim.surfaceArea),
    );
    hud.setUnlockedLevel(nextUnlocked);
    hud.sync();
    hud.showWinModal();
    void saveState(SAVE_KEY, progress);
  });

  sim.on('levelLost', () => {
    hud.sync();
    hud.showLossModal();
  });

  sim.on('stateChanged', () => {
    hud.sync();
  });

  registerAutoSave(() => ({ [SAVE_KEY]: progress }), { intervalMs: 15000 });

  // Keyboard shortcuts
  window.addEventListener('keydown', (ev) => {
    if (ev.key === '1') {
      sim.selectedTool = 'bronchiole';
      hud.sync();
    } else if (ev.key === '2') {
      sim.selectedTool = 'alveoli';
      hud.sync();
    } else if (ev.key === '3') {
      sim.selectedTool = 'strut';
      hud.sync();
    } else if (ev.key === '4' || ev.key === 'Backspace' || ev.key === 'Delete') {
      sim.selectedTool = 'prune';
      hud.sync();
    } else if (ev.key === 'm' || ev.key === 'M') {
      audio.unlock();
      hud.setMutedVisual(audio.toggleMute());
    } else if (ev.key === 'h' || ev.key === 'H') {
      if (sim.screen === 'playing') hud.toggleHelp();
    } else if (ev.key === 'Enter' && sim.screen === 'title') {
      ensureAudioStarted();
      sim.loadLevel(sim.levelIndex, 'playing');
      hud.hideAllModals();
      hud.sync();
    }
  });

  // Mount Phaser 4 scene
  const lungScene = new LungScene();
  lungScene.bindRuntime(sim, audio, () => hud.sync());

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0e0819',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [lungScene],
  });

  // WebGL context loss resilience
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return sim.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      lungScene.rebuildSpritesFromGrid();
      hud.sync();
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    startGame() {
      ensureAudioStarted();
      sim.loadLevel(sim.levelIndex, 'playing');
      hud.hideAllModals();
      hud.sync();
    },
    selectLevel(idx: number) {
      progress.unlockedLevel = Math.max(progress.unlockedLevel, idx);
      hud.setUnlockedLevel(progress.unlockedLevel);
      sim.loadLevel(idx, 'playing');
      hud.hideAllModals();
      hud.sync();
    },
    selectTool(tool: ToolId) {
      sim.selectedTool = tool;
      hud.sync();
    },
    placeAt(gx: number, gy: number) {
      const ok = sim.applyToolAt(gx, gy, sim.selectedTool);
      hud.sync();
      return ok;
    },
    buyUpgrade(id: UpgradeId) {
      const ok = sim.buyUpgrade(id);
      hud.sync();
      return ok;
    },
  };
}

void boot();
