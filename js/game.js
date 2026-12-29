// ============================================================================
// LOOM APERTURE — HTML5 Canvas + JavaScript
// Built across 21 structured development phases
// ============================================================================

// --- Phase 1: Canvas & Context Initialization ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const uiLevel = document.getElementById('ui-level');
const uiThreads = document.getElementById('ui-threads');
const uiSteps = document.getElementById('ui-steps');
const uiLight = document.getElementById('ui-light');
const uiAperture = document.getElementById('ui-aperture');
const uiTime = document.getElementById('ui-time');
const GRID_SIZE = 48;

const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySubtitle = document.getElementById('overlay-subtitle');
const btnPrimary = document.getElementById('btn-primary');
const btnSecondary = document.getElementById('btn-secondary');

// --- Phase 3: Input Manager (Keyboard + Mouse) ---
const Input = {
  keys: {},
  justPressed: {},
  mouse: {
    x: 0,
    y: 0,
    down: false,
    justClicked: false
  },
  init() {
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys[e.code]) {
        this.justPressed[e.code] = true;
      }
      this.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.mouse.down = true;
        this.mouse.justClicked = true;
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.down = false;
    });
  },
  isDown(code) {
    return !!this.keys[code];
  },
  wasPressed(code) {
    return !!this.justPressed[code];
  },
  endFrame() {
    this.justPressed = {};
    this.mouse.justClicked = false;
  }
};

// --- Phase 4: Web Audio Procedural Synthesizer ---
const Sound = {
  ctx: null,
  ensure() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },
  playTone(freq, endFreq, duration, type = 'sine', gainVal = 0.12) {
    this.ensure();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  },
  jump() { this.playTone(240, 520, 0.14, 'triangle', 0.12); },
  phase() { this.playTone(320, 680, 0.18, 'sine', 0.14); },
  thread() { this.playTone(580, 980, 0.16, 'sine', 0.13); },
  hurt() { this.playTone(180, 55, 0.25, 'sawtooth', 0.14); },
  win() {
    this.playTone(440, 660, 0.15, 'triangle', 0.14);
    setTimeout(() => this.playTone(660, 880, 0.22, 'triangle', 0.14), 120);
  }
};

// --- Phase 13: Particle System ---
const Particles = {
  list: [],
  spawn(x, y, color, count = 10, speed = 140) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      this.list.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 2 + Math.random() * 3,
        color
      });
    }
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      p.life -= dt;
      if (p.life <= 0) this.list.splice(i, 1);
    }
  },
  draw(ctx, camX, camY) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - camX, p.y - camY, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
};

// --- Phase 15, 16, 17: Level Data Architecture & 2 Playable Levels ---
const LEVELS = [
  {
    name: 'Level 1: The First Weave',
    stepBudget: 40,
    width: 1800,
    height: 600,
    spawn: { x: 80, y: 420 },
    gate: { x: 1660, y: 200, w: 46, h: 64 },
    // phase: 0 = always solid, 1 = Cyan Reality, 2 = Violet Phase
    platforms: [
      { x: 0, y: 500, w: 420, h: 100, phase: 0 },
      { x: 480, y: 440, w: 180, h: 24, phase: 1 },
      { x: 720, y: 380, w: 180, h: 24, phase: 2 },
      { x: 960, y: 320, w: 180, h: 24, phase: 1 },
      { x: 1200, y: 380, w: 220, h: 24, phase: 0 },
      { x: 1480, y: 264, w: 260, h: 24, phase: 2 },
      { x: 1580, y: 264, w: 180, h: 24, phase: 0 }
    ],
    movingPlatforms: [],
    threads: [
      { x: 560, y: 400 },
      { x: 800, y: 340 },
      { x: 1040, y: 280 },
      { x: 1300, y: 340 }
    ],
    spikes: [
      { x: 280, y: 484, w: 48, h: 16 },
      { x: 1260, y: 364, w: 32, h: 16 }
    ],
    drones: [],
    apertureNodes: [
      { x: 640, y: 310, radius: 34, targetFocus: 0.75 },
      { x: 1180, y: 260, radius: 34, targetFocus: 0.35 }
    ]
  },
  {
    name: 'Level 2: Aperture Nexus',
    stepBudget: 55,
    width: 2200,
    height: 640,
    spawn: { x: 70, y: 460 },
    gate: { x: 2060, y: 156, w: 46, h: 64 },
    platforms: [
      { x: 0, y: 540, w: 320, h: 100, phase: 0 },
      { x: 390, y: 470, w: 150, h: 22, phase: 1 },
      { x: 610, y: 400, w: 150, h: 22, phase: 2 },
      { x: 1120, y: 340, w: 220, h: 24, phase: 0 },
      { x: 1420, y: 280, w: 160, h: 22, phase: 1 },
      { x: 1650, y: 220, w: 160, h: 22, phase: 2 },
      { x: 1940, y: 220, w: 220, h: 24, phase: 0 }
    ],
    movingPlatforms: [
      { x: 820, y: 370, w: 130, h: 20, startX: 800, endX: 1000, speed: 95, dir: 1, phase: 0 }
    ],
    threads: [
      { x: 460, y: 430 },
      { x: 680, y: 360 },
      { x: 930, y: 320 },
      { x: 1490, y: 240 },
      { x: 1720, y: 180 }
    ],
    spikes: [
      { x: 190, y: 524, w: 48, h: 16 },
      { x: 1200, y: 324, w: 48, h: 16 }
    ],
    drones: [
      { x: 1150, y: 300, minX: 1130, maxX: 1310, speed: 110, dir: 1, r: 12 }
    ],
    apertureNodes: [
      { x: 540, y: 320, radius: 34, targetFocus: 0.8 },
      { x: 1380, y: 210, radius: 34, targetFocus: 0.25 }
    ]
  }
];

// --- Phase 19: Game State Machine ---
const Game = {
  state: 'menu', // 'menu' | 'playing' | 'level_complete' | 'victory'
  levelIndex: 0,
  aperturePhase: 1, // 1 = Cyan, 2 = Violet
  irisFocus: 0.5,   // 0.0 (closed) to 1.0 (open)
  bladeAngle: 0,
  lightIntensity: 1.0,
  lightFadeRate: 0.015,
  phaseCooldown: 0,
  elapsed: 0,
  shake: 0,
  camX: 0,
  camY: 0,
  threadsCollected: 0,
  totalThreads: 0,
  stepsTaken: 0,
  stepBudget: 40,
  lastGridX: 0,
  activeThreads: [],
  activeDrones: [],
  activeMoving: [],
  activeNodes: [],

  // --- Phase 5: Player Entity ---
  player: {
    x: 0, y: 0, w: 26, h: 36,
    vx: 0, vy: 0,
    onGround: false,
    coyoteTimer: 0,
    jumpBuffer: 0,
    facing: 1
  },

  loadLevel(index) {
    this.levelIndex = index;
    const lvl = LEVELS[index];
    this.player.x = lvl.spawn.x;
    this.player.y = lvl.spawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.onGround = false;
    this.player.coyoteTimer = 0;
    this.player.jumpBuffer = 0;
    this.stepsTaken = 0;
    this.stepBudget = lvl.stepBudget || 40;
    this.lastGridX = Math.floor(this.player.x / GRID_SIZE);
    this.aperturePhase = 1;
    this.phaseCooldown = 0;
    this.shake = 0;

    this.activeThreads = lvl.threads.map(t => ({ ...t, collected: false }));
    this.threadsCollected = 0;
    this.totalThreads = this.activeThreads.length;

    this.activeMoving = lvl.movingPlatforms.map(m => ({ ...m }));
    this.activeDrones = lvl.drones.map(d => ({ ...d }));
    this.activeNodes = (lvl.apertureNodes || []).map(n => ({ ...n, aligned: false }));
    this.irisFocus = 0.5;
    this.lightIntensity = 1.0;
    Particles.list = [];

    this.camX = Math.max(0, this.player.x - canvas.width * 0.35);
    this.camY = 0;
    this.updateHUD();
  },

  start(index = 0) {
    if (index === 0) this.elapsed = 0;
    this.loadLevel(index);
    this.state = 'playing';
    overlay.classList.add('hidden');
  },

  showOverlay(title, subtitle, primaryText, primaryAction, secondaryText = null, secondaryAction = null) {
    overlayTitle.textContent = title;
    overlaySubtitle.textContent = subtitle;
    btnPrimary.textContent = primaryText;
    btnPrimary.onclick = primaryAction;

    if (secondaryText && secondaryAction) {
      btnSecondary.textContent = secondaryText;
      btnSecondary.onclick = secondaryAction;
      btnSecondary.classList.remove('hidden');
    } else {
      btnSecondary.classList.add('hidden');
    }
    overlay.classList.remove('hidden');
  },

  // --- Phase 7: Loom Aperture Phase-Shift ---
  toggleAperture() {
    if (this.phaseCooldown > 0) return;
    const nextPhase = this.aperturePhase === 1 ? 2 : 1;
    const lvl = LEVELS[this.levelIndex];
    const allPlatforms = [...lvl.platforms, ...this.activeMoving];
    // Prevent invalid phase-shift if player is inside a platform of the target phase
    for (const plat of allPlatforms) {
      if (plat.phase === nextPhase && this.rectsOverlap(this.player, plat)) {
        this.shake = 4;
        Sound.hurt();
        return;
      }
    }
    this.aperturePhase = nextPhase;
    this.phaseCooldown = 0.18;
    this.shake = 5;
    Sound.phase();
    const color = this.aperturePhase === 1 ? '#38bdf8' : '#c084fc';
    Particles.spawn(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, color, 16, 180);
    this.updateHUD();
  },

  canOccupy(x, y, w, h, platforms) {
    const lvl = LEVELS[this.levelIndex];
    if (x < 0 || x + w > lvl.width || y < 0) return false;
    const box = { x, y, w, h };
    for (const plat of platforms) {
      if (this.isPlatformSolid(plat) && this.rectsOverlap(box, plat)) {
        return false;
      }
    }
    return true;
  },

  // --- Phase 6: AABB Collision Helper ---
  rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  },

  isPlatformSolid(p) {
    return p.phase === 0 || p.phase === this.aperturePhase;
  },

  // --- Phase 20: Respawn ---
  respawn() {
    Sound.hurt();
    this.shake = 10;
    Particles.spawn(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, '#f43f5e', 18, 200);
    this.loadLevel(this.levelIndex);
  },

  update(dt) {
    if (this.state !== 'playing') return;

    const lvl = LEVELS[this.levelIndex];
    this.elapsed += dt;
    this.lightIntensity = Math.max(0, this.lightIntensity - this.lightFadeRate * dt);
    if (this.lightIntensity <= 0) {
      this.state = 'failure';
      Sound.hurt();
      const failScreen = document.getElementById('screen-failure');
      const failSummary = document.getElementById('failure-summary');
      if (failSummary) failSummary.textContent = 'The light faded before the weave was complete.';
      if (failScreen) failScreen.classList.remove('hidden');
      document.getElementById('btn-failure-retry').onclick = () => {
        failScreen.classList.add('hidden');
        this.start(this.levelIndex);
      };
      document.getElementById('btn-failure-menu').onclick = () => {
        failScreen.classList.add('hidden');
        this.state = 'menu';
        ScreenManager.show('menu');
      };
      return;
    }
    if (this.phaseCooldown > 0) this.phaseCooldown -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 28 * dt);

    // Quick Restart
    if (Input.wasPressed('KeyR')) {
      this.loadLevel(this.levelIndex);
      return;
    }

    const allPlatforms = [...lvl.platforms, ...this.activeMoving];

    // Shuttle-Weft Grid Step (Q = Left 1 cell, F = Right 1 cell) with obstacle check
    if (Input.wasPressed('KeyQ')) {
      const nextX = Math.max(0, Math.round((this.player.x - GRID_SIZE) / GRID_SIZE) * GRID_SIZE);
      if (this.canOccupy(nextX, this.player.y, this.player.w, this.player.h, allPlatforms)) {
        this.player.x = nextX;
        this.player.facing = -1;
        Particles.spawn(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, '#38bdf8', 6, 80);
      }
    }
    if (Input.wasPressed('KeyF')) {
      const nextX = Math.min(lvl.width - this.player.w, Math.round((this.player.x + GRID_SIZE) / GRID_SIZE) * GRID_SIZE);
      if (this.canOccupy(nextX, this.player.y, this.player.w, this.player.h, allPlatforms)) {
        this.player.x = nextX;
        this.player.facing = 1;
        Particles.spawn(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, '#38bdf8', 6, 80);
      }
    }

    // Aperture Toggle (Keyboard or Left-Click)
    if (Input.wasPressed('KeyE') || Input.wasPressed('ShiftLeft') || Input.wasPressed('ShiftRight') || Input.mouse.justClicked) {
      this.toggleAperture();
    }

    // Iris Focus Adjustment (Z = narrow, X = widen)
    if (Input.isDown('KeyZ')) this.irisFocus = Math.max(0.1, this.irisFocus - 0.8 * dt);
    if (Input.isDown('KeyX')) this.irisFocus = Math.min(1.0, this.irisFocus + 0.8 * dt);
    this.bladeAngle += dt * 0.9;

    // --- Phase 10: Moving Platforms ---
    for (const m of this.activeMoving) {
      const prevX = m.x;
      m.x += m.speed * m.dir * dt;
      if (m.x <= m.startX) { m.x = m.startX; m.dir = 1; }
      if (m.x >= m.endX) { m.x = m.endX; m.dir = -1; }
      m.dx = m.x - prevX;
    }

    // --- Phase 12: Patrol Drones ---
    for (const d of this.activeDrones) {
      d.x += d.speed * d.dir * dt;
      if (d.x <= d.minX) { d.x = d.minX; d.dir = 1; }
      if (d.x >= d.maxX) { d.x = d.maxX; d.dir = -1; }
    }

    // --- Phase 5: Player Movement & Kinesthetics ---
    const p = this.player;
    const moveLeft = Input.isDown('KeyA') || Input.isDown('ArrowLeft');
    const moveRight = Input.isDown('KeyD') || Input.isDown('ArrowRight');
    const jumpPressed = Input.wasPressed('KeyW') || Input.wasPressed('Space') || Input.wasPressed('ArrowUp');

    const accel = 1650;
    const maxSpeed = 270;
    const friction = 1400;
    const gravity = 1280;
    const jumpVel = -520;

    if (moveLeft) {
      p.vx = Math.max(-maxSpeed, p.vx - accel * dt);
      p.facing = -1;
    } else if (moveRight) {
      p.vx = Math.min(maxSpeed, p.vx + accel * dt);
      p.facing = 1;
    } else {
      if (p.vx > 0) p.vx = Math.max(0, p.vx - friction * dt);
      if (p.vx < 0) p.vx = Math.min(0, p.vx + friction * dt);
    }

    if (p.onGround) p.coyoteTimer = 0.1;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    if (jumpPressed) p.jumpBuffer = 0.12;
    else p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);

    if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
      p.vy = jumpVel;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBuffer = 0;
      Sound.jump();
      Particles.spawn(p.x + p.w / 2, p.y + p.h, '#94a3b8', 6, 90);
    }

    p.vy = Math.min(820, p.vy + gravity * dt);

    const allPlatforms = [...lvl.platforms, ...this.activeMoving];

    // Horizontal Sweep
    p.x += p.vx * dt;
    p.x = Math.max(0, Math.min(lvl.width - p.w, p.x));
    for (const plat of allPlatforms) {
      if (!this.isPlatformSolid(plat)) continue;
      if (this.rectsOverlap(p, plat)) {
        if (p.vx > 0) p.x = plat.x - p.w;
        else if (p.vx < 0) p.x = plat.x + plat.w;
        p.vx = 0;
      }
    }

    // Vertical Sweep
    p.y += p.vy * dt;
    p.onGround = false;
    for (const plat of allPlatforms) {
      if (!this.isPlatformSolid(plat)) continue;
      if (this.rectsOverlap(p, plat)) {
        if (p.vy > 0) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
          if (plat.dx) p.x += plat.dx;
        } else if (p.vy < 0) {
          p.y = plat.y + plat.h;
          p.vy = 0;
        }
      }
    }

    // Grid-based Step Tracking & Strict Movement Budget
    const currentGridX = Math.floor(p.x / GRID_SIZE);
    if (currentGridX !== this.lastGridX) {
      this.stepsTaken += Math.abs(currentGridX - this.lastGridX);
      this.lastGridX = currentGridX;
      if (this.stepsTaken > this.stepBudget) {
        this.state = 'failure';
        Sound.hurt();
        const failScreen = document.getElementById('screen-failure');
        const failSummary = document.getElementById('failure-summary');
        if (failSummary) failSummary.textContent = `Movement budget exhausted (${this.stepsTaken} / ${this.stepBudget} steps).`;
        if (failScreen) failScreen.classList.remove('hidden');
        document.getElementById('btn-failure-retry').onclick = () => {
          failScreen.classList.add('hidden');
          this.start(this.levelIndex);
        };
        document.getElementById('btn-failure-menu').onclick = () => {
          failScreen.classList.add('hidden');
          this.state = 'menu';
          ScreenManager.show('menu');
        };
        return;
      }
    }

    // Fall out of bounds
    if (p.y > lvl.height + 60) {
      this.respawn();
      return;
    }

    // --- Phase 11: Collect Luminous Threads ---
    for (const t of this.activeThreads) {
      if (t.collected) continue;
      const dx = (p.x + p.w / 2) - t.x;
      const dy = (p.y + p.h / 2) - t.y;
      if (dx * dx + dy * dy < 24 * 24) {
        t.collected = true;
        this.threadsCollected++;
        this.lightIntensity = Math.min(1.0, this.lightIntensity + 0.15);
        Sound.thread();
        Particles.spawn(t.x, t.y, '#fbbf24', 14, 150);
        this.updateHUD();
      }
    }

    // --- Phase 12: Hazard Collisions ---
    for (const s of lvl.spikes) {
      if (this.rectsOverlap(p, s)) {
        this.respawn();
        return;
      }
    }
    for (const d of this.activeDrones) {
      const dx = (p.x + p.w / 2) - d.x;
      const dy = (p.y + p.h / 2) - d.y;
      if (dx * dx + dy * dy < (d.r + 12) * (d.r + 12)) {
        this.respawn();
        return;
      }
    }

    // --- Aperture Node Alignment & Sharp Silhouette Detection ---
    for (const node of this.activeNodes) {
      if (node.aligned) continue;
      const dx = (p.x + p.w / 2) - node.x;
      const dy = (p.y + p.h / 2) - node.y;
      if (dx * dx + dy * dy < (node.radius + 36) * (node.radius + 36)) {
        if (Math.abs(this.irisFocus - node.targetFocus) <= 0.12) {
          node.aligned = true;
          this.lightIntensity = Math.min(1.0, this.lightIntensity + 0.18);
          Sound.thread();
          Particles.spawn(node.x, node.y, '#38bdf8', 18, 170);
        }
      }
    }

    // --- Phase 14: Loom Gate Exit ---
    if (this.threadsCollected >= this.totalThreads && this.rectsOverlap(p, lvl.gate)) {
      Sound.win();
      if (this.levelIndex < LEVELS.length - 1) {
        this.state = 'level_complete';
        this.showOverlay(
          'WEAVE COMPLETE',
          `You cleared ${lvl.name} in ${this.elapsed.toFixed(1)}s!`,
          'Next Level',
          () => this.start(this.levelIndex + 1),
          'Replay Level',
          () => this.start(this.levelIndex)
        );
      } else {
        this.state = 'victory';
        this.showOverlay(
          'APERTURE MASTERED',
          `All 2 levels completed in ${this.elapsed.toFixed(1)}s!`,
          'Play Again',
          () => this.start(0)
        );
      }
    }

    // --- Phase 8: Smooth Camera ---
    const targetCamX = Math.max(0, Math.min(lvl.width - canvas.width, p.x - canvas.width * 0.38));
    const targetCamY = Math.max(0, Math.min(lvl.height - canvas.height, p.y - canvas.height * 0.55));
    this.camX += (targetCamX - this.camX) * Math.min(1, 8 * dt);
    this.camY += (targetCamY - this.camY) * Math.min(1, 8 * dt);

    Particles.update(dt);
    this.updateHUD();
  },

  // --- Phase 18: HUD Synchronization ---
  updateHUD() {
    uiLevel.textContent = `${this.levelIndex + 1} / ${LEVELS.length}`;
    uiThreads.textContent = `${this.threadsCollected} / ${this.totalThreads}`;
    if (uiSteps) {
      uiSteps.textContent = `${this.stepsTaken} / ${this.stepBudget}`;
      uiSteps.style.color = this.stepsTaken >= this.stepBudget - 5 ? '#f43f5e' : '';
    }
    if (uiLight) {
      const pct = Math.round(this.lightIntensity * 100);
      uiLight.textContent = `${pct}%`;
      uiLight.style.color = pct <= 25 ? '#f43f5e' : '#fbbf24';
    }
    uiAperture.textContent = this.aperturePhase === 1 ? 'CYAN' : 'VIOLET';
    uiAperture.style.color = this.aperturePhase === 1 ? '#38bdf8' : '#c084fc';
    uiTime.textContent = `${this.elapsed.toFixed(1)}s`;
  },

  // --- Phase 9 & 21: Parallax Loom Grid & Glow Rendering ---
  draw() {
    const lvl = LEVELS[this.levelIndex];
    const shakeX = (Math.random() - 0.5) * this.shake;
    const shakeY = (Math.random() - 0.5) * this.shake;
    const cx = this.camX + shakeX;
    const cy = this.camY + shakeY;

    // Background
    ctx.fillStyle = '#070910';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Parallax Loom Grid
    ctx.strokeStyle = this.aperturePhase === 1 ? 'rgba(56, 189, 248, 0.08)' : 'rgba(192, 132, 252, 0.08)';
    ctx.lineWidth = 1;
    const grid = 48;
    const offsetX = -(cx * 0.4) % grid;
    const offsetY = -(cy * 0.4) % grid;
    ctx.beginPath();
    for (let x = offsetX; x < canvas.width; x += grid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
    }
    for (let y = offsetY; y < canvas.height; y += grid) {
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
    }
    ctx.stroke();

    // Platforms
    const allPlatforms = [...lvl.platforms, ...this.activeMoving];
    for (const plat of allPlatforms) {
      const solid = this.isPlatformSolid(plat);
      const px = plat.x - cx;
      const py = plat.y - cy;

      if (plat.phase === 0) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(px, py, plat.w, plat.h);
        ctx.fillStyle = '#475569';
        ctx.fillRect(px, py, plat.w, 4);
      } else {
        const color = plat.phase === 1 ? '#38bdf8' : '#c084fc';
        if (solid) {
          ctx.fillStyle = plat.phase === 1 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(192, 132, 252, 0.22)';
          ctx.fillRect(px, py, plat.w, plat.h);
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.strokeRect(px, py, plat.w, plat.h);
        } else {
          ctx.save();
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = plat.phase === 1 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(192, 132, 252, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px, py, plat.w, plat.h);
          ctx.restore();
        }
      }
    }

    // Spikes
    ctx.fillStyle = '#f43f5e';
    for (const s of lvl.spikes) {
      const count = Math.floor(s.w / 16);
      for (let i = 0; i < count; i++) {
        const sx = s.x + i * 16 - cx;
        const sy = s.y - cy;
        ctx.beginPath();
        ctx.moveTo(sx, sy + s.h);
        ctx.lineTo(sx + 8, sy);
        ctx.lineTo(sx + 16, sy + s.h);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Patrol Drones
    for (const d of this.activeDrones) {
      const dx = d.x - cx;
      const dy = d.y - cy;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Luminous Threads
    const bob = Math.sin(this.elapsed * 4) * 4;
    for (const t of this.activeThreads) {
      if (t.collected) continue;
      const tx = t.x - cx;
      const ty = t.y + bob - cy;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(tx, ty, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Aperture Nodes (Rotating 6-Blade Iris Shutters)
    for (const node of this.activeNodes) {
      const nx = node.x - cx;
      const ny = node.y - cy;
      const blades = 6;
      const innerR = node.radius * (node.aligned ? node.targetFocus : this.irisFocus) * 0.65;

      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(this.bladeAngle + (node.aligned ? 0.5 : 0));

      // Outer ring
      ctx.strokeStyle = node.aligned ? '#fbbf24' : '#38bdf8';
      ctx.lineWidth = node.aligned ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating shutter blades
      ctx.strokeStyle = node.aligned ? 'rgba(251, 191, 36, 0.85)' : 'rgba(192, 132, 252, 0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < blades; i++) {
        const a = (i / blades) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
        ctx.lineTo(Math.cos(a + 0.55) * node.radius, Math.sin(a + 0.55) * node.radius);
        ctx.stroke();
      }

      // Sharp silhouette target ring
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, node.radius * node.targetFocus * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Loom Gate
    const g = lvl.gate;
    const unlocked = this.threadsCollected >= this.totalThreads;
    ctx.fillStyle = unlocked ? 'rgba(52, 211, 153, 0.25)' : 'rgba(100, 116, 139, 0.15)';
    ctx.fillRect(g.x - cx, g.y - cy, g.w, g.h);
    ctx.strokeStyle = unlocked ? '#34d399' : '#64748b';
    ctx.lineWidth = 3;
    ctx.strokeRect(g.x - cx, g.y - cy, g.w, g.h);

    // Player
    const p = this.player;
    const pColor = this.aperturePhase === 1 ? '#38bdf8' : '#c084fc';
    ctx.fillStyle = pColor;
    ctx.fillRect(p.x - cx, p.y - cy, p.w, p.h);
    // Visor
    ctx.fillStyle = '#0f172a';
    const visorX = p.facing === 1 ? p.x - cx + 14 : p.x - cx + 4;
    ctx.fillRect(visorX, p.y - cy + 8, 8, 6);

    Particles.draw(ctx, cx, cy);

    // Dynamic Light-Fading Darkness Overlay
    if (this.lightIntensity < 1.0) {
      ctx.fillStyle = `rgba(4, 6, 12, ${(1 - this.lightIntensity) * 0.72})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }
};

// --- Phase 2: Fixed-Timestep / Delta-Time Loop ---
let lastTime = 0;
function loop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;

  Game.update(dt);
  Game.draw();
  Input.endFrame();

  requestAnimationFrame(loop);
}

// --- Screen & Navigation Manager ---
const ScreenManager = {
  screens: {
    menu: document.getElementById('screen-menu'),
    levels: document.getElementById('screen-levels'),
    settings: document.getElementById('screen-settings'),
    instructions: document.getElementById('screen-instructions'),
    game: document.getElementById('screen-game')
  },
  pauseOverlay: document.getElementById('screen-pause'),
  show(name) {
    Object.values(this.screens).forEach((el) => el && el.classList.add('hidden'));
    if (this.screens[name]) this.screens[name].classList.remove('hidden');
    if (this.pauseOverlay) this.pauseOverlay.classList.add('hidden');
  },
  init() {
    // Main Menu
    document.getElementById('btn-menu-play').onclick = () => {
      this.show('game');
      Game.start(0);
    };
    document.getElementById('btn-menu-levels').onclick = () => this.show('levels');
    document.getElementById('btn-menu-settings').onclick = () => this.show('settings');
    document.getElementById('btn-menu-instructions').onclick = () => this.show('instructions');
    document.getElementById('btn-menu-exit').onclick = () => {
      window.close();
      Game.showOverlay(
        'SESSION ENDED',
        'Thank you for playing Loom Aperture. You may safely close this browser tab.',
        'Return to Menu',
        () => {
          overlay.classList.add('hidden');
          this.show('menu');
        }
      );
      this.show('game');
    };

    // Level Selection
    document.getElementById('btn-select-level-1').onclick = () => {
      this.show('game');
      Game.start(0);
    };
    document.getElementById('btn-select-level-2').onclick = () => {
      this.show('game');
      Game.start(1);
    };
    document.getElementById('btn-levels-back').onclick = () => this.show('menu');

    // Instructions
    document.getElementById('btn-instructions-back').onclick = () => this.show('menu');

    // Settings
    const sfxToggle = document.getElementById('setting-sfx');
    const shakeToggle = document.getElementById('setting-shake');
    const hintsToggle = document.getElementById('setting-hints');
    const hudHints = document.getElementById('hud-hints');

    document.getElementById('btn-settings-back').onclick = () => {
      if (!sfxToggle.checked && Sound.ctx) {
        Sound.ctx.suspend();
      } else if (sfxToggle.checked && Sound.ctx) {
        Sound.ctx.resume();
      }
      if (!shakeToggle.checked) Game.shake = 0;
      if (hudHints) hudHints.classList.toggle('hidden', !hintsToggle.checked);
      this.show('menu');
    };

    // Pause Screen
    document.getElementById('btn-pause-resume').onclick = () => {
      this.pauseOverlay.classList.add('hidden');
      Game.state = 'playing';
    };
    document.getElementById('btn-pause-restart').onclick = () => {
      this.pauseOverlay.classList.add('hidden');
      Game.start(Game.levelIndex);
    };
    document.getElementById('btn-pause-menu').onclick = () => {
      Game.state = 'menu';
      this.show('menu');
    };

    // Esc key to toggle Pause during gameplay
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape') return;
      if (Game.state === 'playing') {
        Game.state = 'paused';
        this.pauseOverlay.classList.remove('hidden');
      } else if (Game.state === 'paused') {
        Game.state = 'playing';
        this.pauseOverlay.classList.add('hidden');
      }
    });
  }
};

// Boot
Input.init();
ScreenManager.init();
ScreenManager.show('menu');
Game.loadLevel(0);
requestAnimationFrame(loop);
