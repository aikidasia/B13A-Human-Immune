import { ACTION_COOLDOWNS, BREATH_COOLDOWN, type NeuralSimulation } from './simulation';
import type { RecoveryActionId } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onTriggerAction: (action: RecoveryActionId) => void;
  onBreathDown: () => void;
  onBreathUp: () => void;
  onDismissNotif: (id: number) => void;
  onToggleMute: () => boolean;
}

const PHASE_NAMES = [
  'PHASE 1 · ACUTE ALARM',
  'PHASE 2 · CHRONIC LOOP',
  'PHASE 3 · DIGITAL OVERLOAD',
];

export class HudController {
  private hudTop: HTMLElement;
  private hudBottom: HTMLElement;
  private statusStrip: HTMLElement;
  private notifLayer: HTMLElement;

  private titleOverlay: HTMLElement;
  private endOverlay: HTMLElement;
  private endPanel: HTMLElement;
  private btnStart: HTMLButtonElement;
  private btnRestart: HTMLButtonElement;
  private btnMute: HTMLButtonElement;

  private stressVal: HTMLElement;
  private stressBar: HTMLElement;
  private chronicVal: HTMLElement;
  private loopVal: HTMLElement;
  private loopBar: HTMLElement;
  private phasePill: HTMLElement;
  private scoreVal: HTMLElement;
  private calmVal: HTMLElement;
  private calmBar: HTMLElement;
  private resPips: HTMLElement[];

  private actionBtns: Record<RecoveryActionId, { btn: HTMLButtonElement; cd: HTMLElement }>;
  private breathBtn: HTMLButtonElement;
  private breathCd: HTMLElement;
  private breathProg: HTMLElement;
  private breathTitle: HTMLElement;
  private breathSub: HTMLElement;

  private endEyebrow: HTMLElement;
  private endTitle: HTMLElement;
  private endDesc: HTMLElement;
  private statScore: HTMLElement;
  private statDeflected: HTMLElement;
  private statRecoveries: HTMLElement;
  private statBreaths: HTMLElement;

  private lastScreen = '';
  private lastNotifKey = '';
  private lastChipKey = '';
  private isCoarse = false;

  constructor(private callbacks: HudCallbacks) {
    this.isCoarse =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;

    this.hudTop = document.getElementById('hud-top')!;
    this.hudBottom = document.getElementById('hud-bottom')!;
    this.statusStrip = document.getElementById('status-strip')!;
    this.notifLayer = document.getElementById('notif-layer')!;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.endOverlay = document.getElementById('end-overlay')!;
    this.endPanel = document.getElementById('end-panel')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.stressVal = document.getElementById('hud-stress-val')!;
    this.stressBar = document.getElementById('hud-stress-bar')!;
    this.chronicVal = document.getElementById('hud-chronic-val')!;
    this.loopVal = document.getElementById('hud-loop-val')!;
    this.loopBar = document.getElementById('hud-loop-bar')!;
    this.phasePill = document.getElementById('hud-phase-pill')!;
    this.scoreVal = document.getElementById('hud-score-val')!;
    this.calmVal = document.getElementById('hud-calm-val')!;
    this.calmBar = document.getElementById('hud-calm-bar')!;
    this.resPips = [
      document.getElementById('res-pip-0')!,
      document.getElementById('res-pip-1')!,
      document.getElementById('res-pip-2')!,
    ];

    this.actionBtns = {
      sleep: {
        btn: document.getElementById('btn-sleep') as HTMLButtonElement,
        cd: document.getElementById('cd-sleep')!,
      },
      move: {
        btn: document.getElementById('btn-move') as HTMLButtonElement,
        cd: document.getElementById('cd-move')!,
      },
      social: {
        btn: document.getElementById('btn-social') as HTMLButtonElement,
        cd: document.getElementById('cd-social')!,
      },
    };

    this.breathBtn = document.getElementById('btn-breath') as HTMLButtonElement;
    this.breathCd = document.getElementById('cd-breath')!;
    this.breathProg = document.getElementById('breath-progress')!;
    this.breathTitle = document.getElementById('breath-title')!;
    this.breathSub = document.getElementById('breath-sub')!;

    this.endEyebrow = document.getElementById('end-eyebrow')!;
    this.endTitle = document.getElementById('end-title')!;
    this.endDesc = document.getElementById('end-desc')!;
    this.statScore = document.getElementById('stat-score')!;
    this.statDeflected = document.getElementById('stat-deflected')!;
    this.statRecoveries = document.getElementById('stat-recoveries')!;
    this.statBreaths = document.getElementById('stat-breaths')!;

    this.applyDeviceCopy();
    this.bindEvents();
  }

  private applyDeviceCopy(): void {
    if (!this.isCoarse) return;
    const controls = document.getElementById('title-controls');
    if (controls) {
      controls.innerHTML = `
        <div class="control-item"><strong>Drag Stabilizer</strong>Slide thumb to deflect stress &amp; catch calm orbs</div>
        <div class="control-item"><strong>Recovery Nodes</strong>Tap Sleep, Movement &amp; Social buttons below</div>
        <div class="control-item"><strong>Deep Breath</strong>Hold Breathe button to calm spikes &amp; clear Freeze</div>
        <div class="control-item"><strong>Phone Pings</strong>Tap glowing alerts before they drain calm</div>
      `;
    }
    this.actionBtns.sleep.btn.querySelector('.btn-title')!.textContent = 'SLEEP';
    this.actionBtns.move.btn.querySelector('.btn-title')!.textContent = 'MOVEMENT';
    this.actionBtns.social.btn.querySelector('.btn-title')!.textContent = 'SOCIAL';
    this.breathTitle.textContent = 'BREATHE';
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      if (!this.btnStart.disabled) this.callbacks.onStart();
    });
    this.btnRestart.addEventListener('click', () => this.callbacks.onRestart());

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMuteIcon(muted);
    });

    (['sleep', 'move', 'social'] as RecoveryActionId[]).forEach((id) => {
      this.actionBtns[id].btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.callbacks.onTriggerAction(id);
      });
    });

    this.breathBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.callbacks.onBreathDown();
    });
    const releaseBreath = () => this.callbacks.onBreathUp();
    this.breathBtn.addEventListener('pointerup', releaseBreath);
    this.breathBtn.addEventListener('pointerleave', releaseBreath);
    this.breathBtn.addEventListener('pointercancel', releaseBreath);
  }

  setReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'START BALANCE';
  }

  setMuteIcon(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  sync(sim: NeuralSimulation): void {
    // Screen transitions
    if (sim.screen !== this.lastScreen) {
      this.lastScreen = sim.screen;
      const playing = sim.screen === 'playing';
      this.hudTop.classList.toggle('hidden', !playing);
      this.hudBottom.classList.toggle('hidden', !playing);
      this.titleOverlay.classList.toggle('hidden', sim.screen !== 'title');
      this.endOverlay.classList.toggle('hidden', sim.screen !== 'gameover');

      if (sim.screen === 'gameover') {
        this.renderEndSummary(sim);
      }
      if (!playing) {
        this.statusStrip.innerHTML = '';
        this.notifLayer.innerHTML = '';
        this.lastChipKey = '';
        this.lastNotifKey = '';
      }
    }

    if (sim.screen !== 'playing') return;

    // Top meters
    const stressPct = Math.round(sim.stress);
    const calmPct = Math.round(sim.calm);
    const loopPct = Math.round(sim.loopProgress);

    this.stressVal.textContent = `${stressPct}%`;
    this.stressBar.style.width = `${stressPct}%`;
    this.chronicVal.textContent = `Loop: ${Math.round(sim.chronicLoad)}`;

    this.loopVal.textContent = `${loopPct}%`;
    this.loopBar.style.width = `${loopPct}%`;
    this.phasePill.textContent = PHASE_NAMES[Math.min(2, sim.phase - 1)];
    this.scoreVal.textContent = `SCORE ${Math.round(sim.score)}`;

    this.calmVal.textContent = `${calmPct}%`;
    this.calmBar.style.width = `${calmPct}%`;

    // 3 Resilience pips
    for (let i = 0; i < 3; i++) {
      const segStart = i * 33.33;
      const fill = Math.max(0, Math.min(100, ((sim.resilience - segStart) / 33.33) * 100));
      this.resPips[i].style.width = `${fill}%`;
      this.resPips[i].style.background = sim.resilience < 35 ? '#ff3b4e' : '#14e3c9';
    }

    // Recovery action cooldowns
    (['sleep', 'move', 'social'] as RecoveryActionId[]).forEach((id) => {
      const cd = sim.cooldowns[id];
      const maxCd = ACTION_COOLDOWNS[id];
      const ratio = Math.max(0, Math.min(1, cd / maxCd));
      this.actionBtns[id].btn.disabled = cd > 0;
      this.actionBtns[id].cd.style.transform = `scaleY(${ratio})`;
    });

    // Deep Breath button state
    if (sim.brainFreeze) {
      this.breathBtn.disabled = false;
      this.breathBtn.classList.add('urgent');
      this.breathCd.style.transform = 'scaleY(0)';
      this.breathProg.style.width = `${Math.round(sim.breathHold * 100)}%`;
      this.breathTitle.textContent = this.isCoarse ? 'HOLD BREATHE!' : 'HOLD [SPACE]!';
      this.breathSub.textContent = 'Clear Brain Freeze';
    } else {
      this.breathBtn.classList.remove('urgent');
      this.breathProg.style.width = '0%';
      const ratio = Math.max(0, Math.min(1, sim.breathCooldown / BREATH_COOLDOWN));
      this.breathBtn.disabled = sim.breathCooldown > 0;
      this.breathCd.style.transform = `scaleY(${ratio})`;
      this.breathTitle.textContent = this.isCoarse ? 'BREATHE' : '[SPACE] BREATHE';
      this.breathSub.textContent = sim.breathCooldown > 0 ? `${sim.breathCooldown.toFixed(1)}s` : 'Stabilize Fulcrum';
    }

    // Status chips
    const chips: Array<{ text: string; cls: string }> = [];
    if (sim.brainFreeze) {
      chips.push({ text: 'BRAIN FREEZE · CONTROLS INVERTED', cls: 'status-chip freeze' });
    }
    if (sim.caffeineTimer > 0) {
      chips.push({ text: `CAFFEINE SPIKE ${sim.caffeineTimer.toFixed(1)}s`, cls: 'status-chip' });
    }
    if (sim.chronicLoad >= 15) {
      chips.push({ text: 'CHRONIC CORTISOL LOOP', cls: 'status-chip' });
    }
    if (sim.socialShieldTimer > 0) {
      chips.push({ text: `SOCIAL SHIELD ${sim.socialShieldTimer.toFixed(1)}s`, cls: 'status-chip teal' });
    }
    if (!sim.brainFreeze && sim.stress <= 45 && sim.calm >= 50) {
      chips.push({ text: 'TEAL EQUILIBRIUM · CHARGING', cls: 'status-chip teal' });
    }

    const chipKey = chips.map((c) => c.text).join('|');
    if (chipKey !== this.lastChipKey) {
      this.lastChipKey = chipKey;
      this.statusStrip.innerHTML = chips
        .map((c) => `<span class="${c.cls}">${c.text}</span>`)
        .join('');
    }

    // Floating phone notifications
    const notifKey = sim.notifications.map((n) => n.id).join(',');
    if (notifKey !== this.lastNotifKey) {
      this.lastNotifKey = notifKey;
      this.notifLayer.innerHTML = '';
      for (const n of sim.notifications) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'phone-notif';
        el.innerHTML = `
          <span class="notif-dot"></span>
          <span class="notif-body">
            <span class="notif-title">${n.title}</span>
            <span class="notif-sub">${n.subtitle}</span>
          </span>
          <span class="notif-dismiss">${this.isCoarse ? 'TAP' : 'X'}</span>
        `;
        el.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          this.callbacks.onDismissNotif(n.id);
        });
        this.notifLayer.appendChild(el);
      }
    }
  }

  private renderEndSummary(sim: NeuralSimulation): void {
    const won = sim.outcome === 'win';
    this.endPanel.classList.toggle('burnout', !won);
    this.endEyebrow.textContent = won ? 'Equilibrium Restored' : 'Amygdala Overdrive';
    this.endTitle.textContent = won ? 'LOOP BROKEN' : 'BURNOUT';
    this.endDesc.textContent = won
      ? 'You regulated sympathetic spikes and restored executive prefrontal calm, breaking the chronic cortisol feedback loop.'
      : 'Chronic cortisol alarms overwhelmed prefrontal integrity. Use Deep Breath and parasympathetic recovery to reset the loop.';

    this.statScore.textContent = String(Math.round(sim.score));
    this.statDeflected.textContent = String(sim.stats.deflected);
    this.statRecoveries.textContent = String(sim.stats.recoveries);
    this.statBreaths.textContent = String(sim.stats.breaths);
  }
}
