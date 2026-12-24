import { NeuralAudio } from './audio';
import { type MiniGameType } from './types';

export class MiniGameController {
  private modal: HTMLElement;
  private titleEl: HTMLElement;
  private instEl: HTMLElement;
  private timerEl: HTMLElement;
  private arenaEl: HTMLElement;
  private audio: NeuralAudio;

  private active = false;
  private timeLeft = 0;
  private tickId: number | null = null;
  private seqTimeouts: number[] = [];
  private onComplete?: (success: boolean, summary: string) => void;

  constructor(audio: NeuralAudio) {
    this.audio = audio;
    this.modal = document.getElementById('minigame-modal')!;
    this.titleEl = document.getElementById('mg-title')!;
    this.instEl = document.getElementById('mg-inst')!;
    this.timerEl = document.getElementById('mg-timer')!;
    this.arenaEl = document.getElementById('mg-arena')!;
  }

  public isActive(): boolean {
    return this.active;
  }

  public start(type: MiniGameType, onComplete: (success: boolean, summary: string) => void): void {
    this.cleanup();
    this.active = true;
    this.onComplete = onComplete;
    this.modal.classList.remove('hidden');
    this.audio.playWarningPulse();

    if (type === 'axon') {
      this.startAxonSorting();
    } else if (type === 'plaque') {
      this.startPlaqueClearing();
    } else {
      this.startMemoryRecall();
    }

    this.tickId = window.setInterval(() => {
      if (!this.active) return;
      this.timeLeft = Math.max(0, this.timeLeft - 0.1);
      this.timerEl.textContent = `${this.timeLeft.toFixed(1)}s`;
      if (this.timeLeft <= 0) {
        this.finish(false, 'Synaptic overload timed out! (+Waste, -Focus)');
      }
    }, 100);
  }

  public forceClose(): void {
    this.cleanup();
    this.modal.classList.add('hidden');
  }

  private cleanup(): void {
    this.active = false;
    if (this.tickId !== null) {
      window.clearInterval(this.tickId);
      this.tickId = null;
    }
    for (const id of this.seqTimeouts) {
      window.clearTimeout(id);
    }
    this.seqTimeouts = [];
    this.arenaEl.innerHTML = '';
  }

  private finish(success: boolean, summary: string): void {
    if (!this.active) return;
    const cb = this.onComplete;
    this.cleanup();
    this.modal.classList.add('hidden');
    if (success) this.audio.playSuccess();
    else this.audio.playCollapse();
    if (cb) cb(success, summary);
  }

  /* 1. AXON SORTING: Connect 4 matching neural pathway pairs */
  private startAxonSorting(): void {
    this.timeLeft = 18.0;
    this.titleEl.textContent = 'Axon Sorting';
    this.instEl.textContent = 'Tap a left terminal, then its matching right neurotransmitter pair.';
    this.timerEl.textContent = '18.0s';

    const pairs = [
      { key: 'α', color: '#4de8ff' },
      { key: 'β', color: '#c084fc' },
      { key: 'γ', color: '#fbbf24' },
      { key: 'δ', color: '#34d399' },
    ];
    const leftOrder = [...pairs].sort(() => Math.random() - 0.5);
    const rightOrder = [...pairs].sort(() => Math.random() - 0.5);

    const board = document.createElement('div');
    board.className = 'axon-board';

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'axon-svg');
    board.appendChild(svg);

    const leftCol = document.createElement('div');
    leftCol.className = 'axon-col';
    const rightCol = document.createElement('div');
    rightCol.className = 'axon-col';

    let selectedLeft: { key: string; color: string; btn: HTMLButtonElement } | null = null;
    let matchedCount = 0;

    const drawBridge = (btnA: HTMLElement, btnB: HTMLElement, color: string) => {
      const bRect = board.getBoundingClientRect();
      const aRect = btnA.getBoundingClientRect();
      const cRect = btnB.getBoundingClientRect();
      const x1 = aRect.right - bRect.left;
      const y1 = aRect.top + aRect.height / 2 - bRect.top;
      const x2 = cRect.left - bRect.left;
      const y2 = cRect.top + cRect.height / 2 - bRect.top;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const midX = (x1 + x2) / 2;
      line.setAttribute('d', `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`);
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '4');
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke-linecap', 'round');
      svg.appendChild(line);
    };

    leftOrder.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.className = 'axon-node';
      btn.textContent = p.key;
      btn.style.borderColor = p.color;
      btn.style.color = p.color;
      btn.addEventListener('click', () => {
        if (btn.classList.contains('matched')) return;
        leftCol.querySelectorAll('.axon-node').forEach((el) => el.classList.remove('selected'));
        btn.classList.add('selected');
        selectedLeft = { key: p.key, color: p.color, btn };
        this.audio.playMiniGameTone(idx);
      });
      leftCol.appendChild(btn);
    });

    rightOrder.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.className = 'axon-node';
      btn.textContent = p.key;
      btn.style.borderColor = p.color;
      btn.style.color = p.color;
      btn.addEventListener('click', () => {
        if (btn.classList.contains('matched') || !selectedLeft) return;
        if (selectedLeft.key === p.key) {
          selectedLeft.btn.classList.remove('selected');
          selectedLeft.btn.classList.add('matched');
          btn.classList.add('matched');
          drawBridge(selectedLeft.btn, btn, p.color);
          selectedLeft = null;
          matchedCount += 1;
          this.audio.playMiniGameTone(idx);
          if (matchedCount === pairs.length) {
            this.finish(true, 'Axon pathways re-aligned! (-20% Waste, +15% Focus)');
          }
        } else {
          this.audio.playWarningPulse();
          selectedLeft.btn.classList.remove('selected');
          selectedLeft = null;
        }
      });
      rightCol.appendChild(btn);
    });

    board.appendChild(leftCol);
    board.appendChild(rightCol);
    this.arenaEl.appendChild(board);
  }

  /* 2. PLAQUE CLEARING: Tap or sweep away 9 toxic beta-amyloid clumps */
  private startPlaqueClearing(): void {
    this.timeLeft = 14.0;
    this.titleEl.textContent = 'Plaque Clearing';
    this.instEl.textContent = 'Tap or sweep across all 9 beta-amyloid clumps to flush them away!';
    this.timerEl.textContent = '14.0s';

    const arena = document.createElement('div');
    arena.className = 'plaque-arena';

    const total = 9;
    let remaining = total;

    const clearTarget = (btn: HTMLButtonElement) => {
      if (btn.classList.contains('cleared')) return;
      btn.classList.add('cleared');
      remaining -= 1;
      this.audio.playPlaquePop();
      if (remaining <= 0) {
        this.finish(true, 'Beta-amyloid plaque flushed! (-20% Waste, +15% Focus)');
      }
    };

    // Place 9 clumps in a jittered 3x3 layout so none overlap off-screen
    for (let i = 0; i < total; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const xPct = 18 + col * 32 + (Math.random() * 12 - 6);
      const yPct = 20 + row * 30 + (Math.random() * 10 - 5);

      const btn = document.createElement('button');
      btn.className = 'plaque-target';
      btn.style.left = `${xPct}%`;
      btn.style.top = `${yPct}%`;
      btn.setAttribute('aria-label', 'Clear Plaque Clump');

      const img = document.createElement('img');
      img.src = 'assets/sprites/plaque_clump.png';
      img.alt = '';
      btn.appendChild(img);

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        clearTarget(btn);
      });
      btn.addEventListener('pointerenter', (e) => {
        if (e.buttons > 0) clearTarget(btn);
      });

      arena.appendChild(btn);
    }

    // Touch sweep support
    arena.addEventListener('pointermove', (e) => {
      if (e.buttons === 0 && e.pointerType === 'mouse') return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (el && el.classList.contains('plaque-target')) {
        clearTarget(el as HTMLButtonElement);
      }
    });

    this.arenaEl.appendChild(arena);
  }

  /* 3. MEMORY RECALL: Watch & repeat a 4-step neural flash sequence */
  private startMemoryRecall(): void {
    this.timeLeft = 18.0;
    this.titleEl.textContent = 'Memory Recall';
    this.instEl.textContent = 'Watch the synaptic sequence, then repeat it in order.';
    this.timerEl.textContent = '18.0s';

    const wrap = document.createElement('div');
    wrap.className = 'recall-wrap';

    const status = document.createElement('div');
    status.className = 'recall-status';
    status.textContent = 'Observing neural sequence...';

    const grid = document.createElement('div');
    grid.className = 'recall-grid';

    const padSpecs = [
      { label: 'THETA', color: '#4de8ff' },
      { label: 'ALPHA', color: '#c084fc' },
      { label: 'DELTA', color: '#34d399' },
      { label: 'GAMMA', color: '#fbbf24' },
    ];

    const sequence = Array.from({ length: 4 }, () => Math.floor(Math.random() * 4));
    let acceptingInput = false;
    let stepIdx = 0;

    const pads: HTMLButtonElement[] = [];

    const flashPad = (index: number, durationMs = 380) => {
      const pad = pads[index];
      if (!pad) return;
      pad.classList.add('lit');
      this.audio.playMiniGameTone(index);
      const t = window.setTimeout(() => pad.classList.remove('lit'), durationMs);
      this.seqTimeouts.push(t);
    };

    const playSequence = () => {
      acceptingInput = false;
      stepIdx = 0;
      status.textContent = 'Watch closely...';
      sequence.forEach((padIdx, i) => {
        const t = window.setTimeout(() => {
          flashPad(padIdx, 360);
          if (i === sequence.length - 1) {
            const readyT = window.setTimeout(() => {
              acceptingInput = true;
              status.textContent = 'Your turn! Repeat the 4-step sequence.';
            }, 440);
            this.seqTimeouts.push(readyT);
          }
        }, 480 + i * 540);
        this.seqTimeouts.push(t);
      });
    };

    padSpecs.forEach((spec, idx) => {
      const btn = document.createElement('button');
      btn.className = 'recall-pad';
      btn.textContent = spec.label;
      btn.style.borderColor = spec.color;
      btn.style.color = spec.color;
      btn.addEventListener('click', () => {
        if (!acceptingInput) return;
        flashPad(idx, 240);
        if (sequence[stepIdx] === idx) {
          stepIdx += 1;
          if (stepIdx >= sequence.length) {
            acceptingInput = false;
            this.finish(true, 'Memory sequence stabilized! (-20% Waste, +15% Focus)');
          } else {
            status.textContent = `Correct! (${stepIdx}/${sequence.length})`;
          }
        } else {
          this.audio.playWarningPulse();
          status.textContent = 'Mismatch — replaying sequence...';
          playSequence();
        }
      });
      pads.push(btn);
      grid.appendChild(btn);
    });

    wrap.appendChild(status);
    wrap.appendChild(grid);
    this.arenaEl.appendChild(wrap);
    playSequence();
  }
}
