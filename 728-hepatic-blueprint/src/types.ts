export type TileType =
  | 'empty'
  | 'vessel_node'
  | 'vessel'
  | 'nutrient'
  | 'hepatocyte'
  | 'scar'
  | 'necrosis';

export type ToolType = 'vessel' | 'nutrient' | 'hepatocyte';

export type GameScreen = 'title' | 'playing' | 'victory' | 'gameover';

export interface CellState {
  row: number;
  col: number;
  type: TileType;
  /** Connected to an active vascular node (or adjacent to one) */
  vascularized: boolean;
  /** True only for vessel_node / vessel that is linked to a root vessel_node */
  vesselConnected: boolean;
  /** Within 3x3 Chebyshev radius of a nutrient tile */
  nourished: boolean;
  /** 0 = safe, 1 = pressured (warned if adjacent to scar), 2+ = converts */
  scarPressure: number;
  /** True when tile is about to convert to scar/necrosis next cycle */
  warned: boolean;
  /** Proliferation progress for hepatocytes (0..2) */
  divisionCharge: number;
  /** Placed hepatocyte divider gets faster division */
  isDivider: boolean;
  /** Animation phase offset */
  phase: number;
}

export interface InitialTilePlacement {
  row: number;
  col: number;
  type: TileType;
  isDivider?: boolean;
}

export interface SectorConfig {
  id: string;
  label: string;
  name: string;
  subtitle: string;
  gridSize: number;
  targetRegenPct: number;
  maxNecrosis: number;
  cycleDurationSec: number;
  startTokens: number;
  baseIncome: number;
  initialTiles: InitialTilePlacement[];
}

export interface ScarZoneInfo {
  cells: Array<{ row: number; col: number }>;
  openNeighbors: number;
  healthyNeighbors: number;
  vascularizedNeighbors: number;
  containmentRatio: number;
}

export type SimEvent =
  | { type: 'placed'; row: number; col: number; tool: ToolType }
  | { type: 'warned'; cells: Array<{ row: number; col: number }> }
  | { type: 'scar_spread'; row: number; col: number }
  | { type: 'necrosis'; row: number; col: number; lostType: TileType }
  | { type: 'divided'; fromRow: number; fromCol: number; toRow: number; toCol: number }
  | {
      type: 'scar_cleared';
      cells: Array<{ row: number; col: number }>;
      bonusTokens: number;
      dividedCells: Array<{ row: number; col: number }>;
    }
  | { type: 'cycle_tick'; cycle: number; income: number }
  | { type: 'win'; regenPct: number; score: number }
  | { type: 'lose'; reason: string };

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  tokens: number;
  regenPct: number;
  targetRegenPct: number;
  scarPct: number;
  necrosisCount: number;
  maxNecrosis: number;
  scarsCleared: number;
  warnedCount: number;
  sectorIndex: number;
  sectorName: string;
  cycleCount: number;
  cycleProgress: number;
  selectedTool: ToolType;
  player: {
    tokens: number;
    selectedTool: ToolType;
    sectorIndex: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startSector(index?: number): void;
  selectTool(tool: ToolType): void;
  placeAt(row: number, col: number): boolean;
  stepCycle(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

export const TOOL_COSTS: Record<ToolType, number> = {
  vessel: 2,
  nutrient: 3,
  hepatocyte: 2,
};

export const TOOL_HINTS: Record<ToolType, string> = {
  vessel: 'Blood Vessel (2): Connect to existing red vessels to extend vascular supply and relieve adjacent scar pressure.',
  nutrient: 'Nutrient Tile (3): Boosts 3×3 area — doubles hepatocyte division speed and shields neighbors from fibrosis.',
  hepatocyte: 'Hepatocyte Divider (2): Proliferates into adjacent empty tiles when vascularized; surround scars to clear them!',
};
