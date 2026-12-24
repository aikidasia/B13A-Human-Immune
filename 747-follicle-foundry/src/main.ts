import { FollicleFoundryGame } from './game';
import type { BondTier, GeometryType } from './types';

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue even if font readiness rejects
    }
  }

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #game-canvas element');
  }

  const game = new FollicleFoundryGame(canvas);

  window.game = {
    get state() {
      return game.getExposedState();
    },
    sim(seconds: number) {
      game.sim(seconds);
    },
    pause() {
      game.pause();
    },
    resume() {
      game.resume();
    },
    startGame() {
      game.startGame();
    },
    toggleGate(lane: 0 | 1 | 2) {
      game.toggleGate(lane);
    },
    setGeometry(geo: GeometryType) {
      game.setGeometry(geo);
    },
    setBondTier(tier: BondTier) {
      game.setBondTier(tier);
    },
    toggleRest() {
      game.toggleRest();
    },
    flushPressure() {
      game.flushPressure();
    },
  };

  game.start();
}

void bootstrap();
