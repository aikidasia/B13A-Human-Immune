import { createAudio } from '@pillowfort/web-kit/audio';

export const audio = createAudio({
  bgmVolume: 0.38,
  sfxVolume: 0.65,
  muteStorageKey: 'neutrophil_net_mute',
  defaultSfxMinGapMs: 45,
});

let loaded = false;

export async function preloadAudioAssets(): Promise<void> {
  if (loaded) return;
  loaded = true;
  await audio.load({
    bgm: 'assets/audio/bgm_microbio.mp3',
    acid: 'assets/audio/sfx_acid.wav',
    net: 'assets/audio/sfx_net_detonate.wav',
    pop: 'assets/audio/sfx_bacteria_pop.wav',
    spore: 'assets/audio/sfx_spore_burst.wav',
    warn: 'assets/audio/sfx_inflammation_warn.wav',
    event: 'assets/audio/sfx_event_cue.wav',
    deploy: 'assets/audio/sfx_deploy.wav',
    overclock: 'assets/audio/sfx_overclock.wav',
    victory: 'assets/audio/sfx_victory.wav',
    gameover: 'assets/audio/sfx_gameover.wav',
  });
}

export function unlockAndStartBgm(): void {
  audio.unlock();
  void preloadAudioAssets().then(() => {
    audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
  });
}

export function playSfx(
  key: 'acid' | 'net' | 'pop' | 'spore' | 'warn' | 'event' | 'deploy' | 'overclock' | 'victory' | 'gameover',
  opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }
): void {
  if (!loaded) return;
  audio.playSfx(key, opts);
}
