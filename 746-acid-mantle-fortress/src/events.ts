import EventEmitter from 'eventemitter3';
import type { ActionId, BiomeId, GameSnapshot, UpgradeId, WeatherType } from './types';

export interface GameEvents {
  snapshot: (snapshot: GameSnapshot) => void;
  'ui:start': () => void;
  'ui:restart': () => void;
  'ui:toggle-pause': () => void;
  'ui:select-biome': (biomeId: BiomeId) => void;
  'ui:action': (action: ActionId, biomeId?: BiomeId) => void;
  'ui:choose-upgrade': (upgradeId: UpgradeId) => void;
  'ui:continue-endless': () => void;
  'sfx:play': (
    key:
      | 'deploy'
      | 'lipid'
      | 'ph'
      | 'shield'
      | 'breach'
      | 'defeat'
      | 'weather'
      | 'round_win'
      | 'click',
  ) => void;
  'weather:changed': (weather: WeatherType) => void;
}

export const gameEvents = new EventEmitter<GameEvents>();
