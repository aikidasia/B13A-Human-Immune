import EventEmitter from 'eventemitter3';
import type { FiberKind, HubState, HudSnapshot, MicrobeKind } from './types';

export interface GameEvents {
  hudUpdate: (snapshot: HudSnapshot) => void;
  padSelected: (pad: HubState, scfa: number) => void;
  closePadModal: () => void;
  requestStart: () => void;
  requestRestart: () => void;
  requestSelectFiber: (kind: FiberKind) => void;
  requestQuickDrop: (kind: FiberKind) => void;
  requestMucusSurge: () => void;
  requestBuildHub: (padIndex: number, kind: MicrobeKind) => void;
  requestUpgradeHub: (padIndex: number) => void;
  requestTogglePause: () => void;
  requestToggleSpeed: () => void;
  requestToggleMute: () => void;
}

export const gameBus = new EventEmitter<GameEvents>();
