import { createAudio } from '@pillowfort/web-kit/audio';

export const soundBank = createAudio({
  bgmVolume: 0.36,
  sfxVolume: 0.72,
  defaultSfxMinGapMs: 35,
});

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_plasma.mp3',
  place: 'assets/audio/sfx_place.wav',
  wire: 'assets/audio/sfx_wire.wav',
  c3b: 'assets/audio/sfx_c3b_tag.wav',
  mac_snap: 'assets/audio/sfx_mac_snap.wav',
  pop: 'assets/audio/sfx_pop.wav',
  snare: 'assets/audio/sfx_snare.wav',
  overload: 'assets/audio/sfx_overload.wav',
  flip: 'assets/audio/sfx_flip.wav',
  siphon: 'assets/audio/sfx_siphon.wav',
  breach: 'assets/audio/sfx_breach.wav',
  victory: 'assets/audio/sfx_victory.wav',
};

let loadPromise: Promise<void> | null = null;
let bgmStarted = false;

export function preloadAudio(): Promise<void> {
  if (!loadPromise) {
    loadPromise = soundBank.load(TRACKS).then(() => undefined);
  }
  return loadPromise;
}

export function unlockAndStartBgm(): void {
  soundBank.unlock();
  preloadAudio().then(() => {
    if (!bgmStarted) {
      bgmStarted = true;
      soundBank.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  });
}

export function playSfx(
  key: keyof typeof TRACKS,
  opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }
): void {
  soundBank.playSfx(key, opts);
}

export function toggleMute(): boolean {
  return soundBank.toggleMute();
}

export function isMuted(): boolean {
  return soundBank.isMuted();
}
