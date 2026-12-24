export type BiomeId = 'forearm' | 'palm' | 'scalp';

export type WeatherType = 'clear' | 'uv_heat' | 'humidity_downpour' | 'wash_tide';

export type InvaderKind = 'fungus' | 'bacteria';

export type ActionId = 'sentinel' | 'lipid' | 'ph' | 'shield';

export type UpgradeId =
  | 'lipid_formulas'
  | 'sentinel_flagella'
  | 'enzyme_shields'
  | 'peptide_surge'
  | 'follicle_nursery';

export type GameScreen = 'title' | 'playing' | 'upgrade' | 'gameover' | 'victory';

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  subtitle: string;
  idealPhMin: number;
  idealPhMax: number;
  basePhDrift: number;
  sebumDecayRate: number;
  uvMultiplier: number;
  humidityMultiplier: number;
  washMultiplier: number;
  maxSentinels: number;
  energyMultiplier: number;
  armorFactor: number;
  palette: {
    farHill: number;
    midHill: number;
    frontHill: number;
    crestStroke: number;
    accent: number;
    hexAccent: string;
  };
}

export interface BiomeState {
  id: BiomeId;
  name: string;
  subtitle: string;
  ph: number; // 3.5 to 8.0, optimal 4.5 - 5.5
  sebum: number; // 0 to 100
  flora: number; // 0 to 100
  lipidBarrier: number; // 0 to 100
  acidMantle: number; // 0 to 100 (computed defense strength)
  enzymeShieldTimer: number; // seconds remaining
  sentinelCount: number;
  maxSentinels: number;
  invaderCount: number;
  breachFlash: number; // 0 to 1
  underAttack: boolean;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  badge: string;
  description: string;
  maxLevel: number;
  accentColor: string;
}

export interface WeatherState {
  type: WeatherType;
  label: string;
  hint: string;
  remaining: number;
  duration: number;
}

export interface UpgradeLevels {
  lipid_formulas: number;
  sentinel_flagella: number;
  enzyme_shields: number;
  peptide_surge: number;
  follicle_nursery: number;
}

export interface GameSnapshot {
  screen: GameScreen;
  paused: boolean;
  round: number;
  maxRounds: number;
  endless: boolean;
  roundElapsed: number;
  roundDuration: number;
  score: number;
  lives: number; // 0..100 Fortress Integrity (mirrors integrity for contract)
  integrity: number; // 0..100 overall Acid-Mantle Fortress Integrity
  bioEnergy: number;
  bioIncomePerSec: number;
  selectedBiome: BiomeId;
  avgPh: number;
  avgSebum: number;
  avgFlora: number;
  avgAcidMantle: number;
  breachesSuffered: number;
  invadersRepelled: number;
  weather: WeatherState;
  biomes: Record<BiomeId, BiomeState>;
  upgrades: UpgradeLevels;
  upgradeChoices: UpgradeId[];
  shieldCooldown: number;
  actionCosts: Record<ActionId, number>;
  player: {
    selectedBiome: BiomeId;
    bioEnergy: number;
    sentinelsTotal: number;
  };
}

export interface GameHandle {
  state: GameSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  restartGame(): void;
  selectBiome(id: BiomeId): void;
  performAction(action: ActionId, biomeId?: BiomeId): boolean;
  chooseUpgrade(id: UpgradeId): void;
  continueEndless(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
