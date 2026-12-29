import { createInitialObjects, OBJECT_TYPES } from './objects.js';

/**
 * Core game state, coastal environment layout, and simulation logic.
 */

export const GAME_STATES = {
  START: 'start',
  LEVEL_INTRO: 'level_intro',
  PLAYING: 'playing',
  PAUSED: 'paused',
  VICTORY: 'victory',
  FAILED: 'failed',
};

export const LEVEL_CONFIGS = [
  {
    number: 1,
    title: 'First Watch',
    layoutVariant: 'standard',
    drainRate: 0,
    timeLimit: 0,
    pumpSpeedMultiplier: 1.0,
    windMaxStrength: 34,
    fogCount: 1,
    fogSlow: 0.72,
    intro: 'Begin the evening watch. Rotate the Archimedes screw-pumps to lift coastal water into the upper cisterns.',
    levelTip: 'Tip: Drag or scroll on a Screw-Pump (or press A/D) to lift Water Parcels into the Upper Cisterns.',
    objectiveText: 'Fill upper cisterns to 400 L',
    targetVolume: 400,
    initialWestVolume: 120,
    initialEastVolume: 80,
  },
  {
    number: 2,
    title: 'Rising Tide',
    layoutVariant: 'extended',
    drainRate: 1.8,
    timeLimit: 0,
    pumpSpeedMultiplier: 1.06,
    windMaxStrength: 42,
    fogCount: 2,
    fogSlow: 0.64,
    intro: 'New reef & cliff-ledge pump nodes are online! Chain water across all 4 screw nodes while the beacon boiler draws 1.8 L/s.',
    levelTip: 'Tip: Keep the Reef, Cliff-Ledge, and Jetty Screw-Pumps spinning forward to chain water uphill.',
    objectiveText: 'Fill upper cisterns to 550 L',
    targetVolume: 550,
    initialWestVolume: 110,
    initialEastVolume: 60,
  },
  {
    number: 3,
    title: 'Fresnel Surge',
    layoutVariant: 'level3',
    drainRate: 2.8,
    timeLimit: 100,
    pumpSpeedMultiplier: 1.12,
    windMaxStrength: 48,
    fogCount: 2,
    fogSlow: 0.58,
    intro: 'Dual transfer paths! Route reef water via the Upper Aqueduct or Lower Jetty to beat the 100s watch timer.',
    levelTip: 'Tip: Keep the Upper Aqueduct Screw-Pump active for a faster shortcut before the 100s timer runs out.',
    objectiveText: 'Fill upper cisterns to 680 L in 100s',
    targetVolume: 680,
    initialWestVolume: 100,
    initialEastVolume: 60,
  },
  {
    number: 4,
    title: 'Gale Watch',
    layoutVariant: 'level4',
    drainRate: 3.8,
    timeLimit: 110,
    pumpSpeedMultiplier: 1.18,
    windMaxStrength: 54,
    fogCount: 3,
    fogSlow: 0.54,
    intro: 'Interconnected assemblies! Reef & Jetty share an assist belt, while Cliff-Ledge & Aqueduct are inverse-geared. Coordinate both chains!',
    levelTip: 'Tip: Watch orange ⇄ inverse gear belts and click Loose Tokens to anchor them before wind gusts hit!',
    objectiveText: 'Fill upper cisterns to 780 L in 110s',
    targetVolume: 780,
    initialWestVolume: 80,
    initialEastVolume: 60,
  },
  {
    number: 5,
    title: 'Grand Reservoir',
    layoutVariant: 'level5',
    drainRate: 4.8,
    timeLimit: 120,
    pumpSpeedMultiplier: 1.25,
    windMaxStrength: 60,
    fogCount: 4,
    fogSlow: 0.5,
    intro: 'Final watch! Combine all 6 screw nodes against dense sea-fog, fierce gusts, and storm sluice gates (click or shine beam to open).',
    levelTip: 'Tip: Click Storm Sluice Gates or aim the Lighthouse Beam over them to clear blocked water paths!',
    objectiveText: 'Fill upper cisterns to 900 L in 120s',
    targetVolume: 900,
    initialWestVolume: 60,
    initialEastVolume: 60,
  },
];

export class Game {
  constructor({ width, height, assets, sound = null }) {
    this.width = width;
    this.height = height;
    this.assets = assets;
    this.sound = sound;

    this.state = GAME_STATES.START;
    this.time = 0;
    this.horizonY = 400;

    // Lighthouse structure perched on the main headland terrace
    this.lighthouse = {
      baseX: 196,
      baseY: 392,
      lanternX: 196,
      lanternY: 168,
      beamAngle: 0.14,
      beamSpread: 0.24,
      beamLength: 920,
      sweepSpeed: 0.45,
    };

    // Structured coastal environment geometry ready for gameplay systems
    this.environment = {
      cisterns: [
        {
          id: 'cistern-west',
          label: 'West Cistern',
          x: 34,
          y: 246,
          width: 44,
          height: 64,
          capacity: 500,
          currentVolume: 120,
          fill: 120 / 500,
          displayFill: 120 / 500,
          flashTimer: 0,
        },
        {
          id: 'cistern-east',
          label: 'East Cistern',
          x: 88,
          y: 256,
          width: 40,
          height: 54,
          capacity: 400,
          currentVolume: 80,
          fill: 80 / 400,
          displayFill: 80 / 400,
          flashTimer: 0,
        },
      ],
      lodges: [
        {
          id: 'keepers-lodge',
          label: "Keeper's Lodge",
          x: 254,
          y: 340,
          width: 98,
          height: 52,
          chimneyX: 332,
          chimneyY: 316,
        },
        {
          id: 'dock-lodge',
          label: 'Harbor Boathouse',
          x: 370,
          y: 402,
          width: 72,
          height: 42,
          chimneyX: 384,
          chimneyY: 386,
        },
      ],
      platforms: this._buildPlatforms('standard'),
    };

    // Object placement slots on cisterns, lodges, and platforms
    this.placementSlots = [
      {
        id: 'slot-cistern-top',
        label: 'Cistern Pump Mount',
        x: 56,
        y: 246,
        width: 34,
        height: 14,
        category: 'hydraulic',
        occupiedBy: null,
        hovered: false,
      },
      {
        id: 'slot-lodge-roof',
        label: 'Lodge Mirror Mount',
        x: 303,
        y: 334,
        width: 38,
        height: 14,
        category: 'optic',
        occupiedBy: null,
        hovered: false,
      },
      {
        id: 'slot-terrace-east',
        label: 'Terrace Pedestal',
        x: 152,
        y: 392,
        width: 34,
        height: 14,
        category: 'optic',
        occupiedBy: null,
        hovered: false,
      },
      {
        id: 'slot-jetty-mid',
        label: 'Jetty Gear Mount',
        x: 472,
        y: 444,
        width: 38,
        height: 14,
        category: 'dock',
        occupiedBy: null,
        hovered: false,
      },
      {
        id: 'slot-jetty-tip',
        label: 'Jetty Beacon Post',
        x: 512,
        y: 444,
        width: 32,
        height: 14,
        category: 'dock',
        occupiedBy: null,
        hovered: false,
      },
      {
        id: 'slot-reef-shoal',
        label: 'Sea-Stack Relay',
        x: 872,
        y: 434,
        width: 40,
        height: 14,
        category: 'relay',
        occupiedBy: null,
        hovered: false,
      },
    ];

    this.selectedSlot = null;
    this.objects = createInitialObjects(this.environment.platforms);
    this.selectedObject = null;
    this.draggedScrew = null;
    this.dragDistance = 0;
    this.waterDeliveredCount = 0;
    this.waterDeliveredVolume = 0;
    this.failedTransfers = 0;
    this.maxFailedTransfers = 3;
    this.lostTokens = 0;
    this.maxLostTokens = 2;
    this.failReason = '';
    this.waterEffects = [];
    this.wind = {
      active: false,
      timer: 3.5,
      gustDuration: 3.4,
      cooldown: 5.5,
      direction: 1,
      strength: 0,
      maxStrength: 46,
      gustCount: 0,
      streaks: this._createWindStreaks(22),
    };

    this.fogBands = this._createFogBands(LEVEL_CONFIGS[0].fogCount, LEVEL_CONFIGS[0].fogSlow);
    this.transferObstacles = [];

    this.unlockedLevel = this._loadUnlockedLevel();
    this.selectedStartLevel = 1;

    this.level = {
      number: 1,
      title: LEVEL_CONFIGS[0].title,
      layoutVariant: LEVEL_CONFIGS[0].layoutVariant,
      drainRate: LEVEL_CONFIGS[0].drainRate,
      timeLimit: LEVEL_CONFIGS[0].timeLimit,
      timeRemaining: LEVEL_CONFIGS[0].timeLimit,
      pumpSpeedMultiplier: LEVEL_CONFIGS[0].pumpSpeedMultiplier,
      intro: LEVEL_CONFIGS[0].intro,
      levelTip: LEVEL_CONFIGS[0].levelTip,
      objectiveText: LEVEL_CONFIGS[0].objectiveText,
      targetVolume: LEVEL_CONFIGS[0].targetVolume,
      completed: false,
    };

    this.tutorial = {
      active: true,
      step: 0, // 0: rotate pump, 1: transfer water, 2: fill cistern
      completed: false,
      dismissed: false,
    };

    // Screen fade transition state
    this.transition = {
      alpha: 0,
      phase: 'idle',
      speed: 3.4,
      onMidpoint: null,
    };

    this.archimedesAssembly = {
      lowerScrewId: 'screw-jetty',
      upperScrewId: 'screw-cistern',
      links: [{ from: 'screw-jetty', to: 'screw-cistern' }],
      gearCouplings: [],
      transferCount: 0,
      transferFlash: 0,
      conduitFlow: 0,
      activeTransfer: false,
    };

    // Start, Level Intro, and Victory button bounds in canvas coordinates (1000x600)
    this.startButton = {
      x: width / 2 - 115,
      y: 350,
      width: 230,
      height: 50,
      hovered: false,
    };

    this.levelSelectButtons = LEVEL_CONFIGS.map((cfg, idx) => ({
      level: cfg.number,
      x: width / 2 - 125 + idx * 52,
      y: 294,
      width: 42,
      height: 36,
      hovered: false,
    }));

    this.beginLevelButton = {
      x: width / 2 - 115,
      y: 354,
      width: 230,
      height: 50,
      hovered: false,
    };

    this.nextLevelButton = {
      x: width / 2 - 125,
      y: 344,
      width: 250,
      height: 52,
      hovered: false,
    };

    this.retryButton = {
      x: width / 2 - 120,
      y: 344,
      width: 240,
      height: 52,
      hovered: false,
    };

    this.muteButton = {
      x: width - 114,
      y: height - 44,
      width: 96,
      height: 30,
      hovered: false,
    };

    this.pauseButton = {
      x: width - 218,
      y: height - 44,
      width: 96,
      height: 30,
      hovered: false,
    };

    this.pauseMenuButtons = {
      resume: { x: width / 2 - 115, y: 244, width: 230, height: 44, hovered: false },
      restart: { x: width / 2 - 115, y: 298, width: 230, height: 44, hovered: false },
      mainMenu: { x: width / 2 - 115, y: 352, width: 230, height: 44, hovered: false },
    };

    this.stars = this._createStars(60);
    this.clouds = this._createClouds(5);
    this.smokePuffs = this._createSmokePuffs(6);
    this.ship = {
      x: 740,
      baseY: 414,
      speed: -9,
    };
  }

  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + 13) % 233280) / 233280;
      const r3 = ((seed * 13 + 37) % 233280) / 233280;

      stars.push({
        x: 24 + r1 * (this.width - 48),
        y: 20 + r2 * (this.horizonY - 95),
        radius: 0.75 + r3 * 1.4,
        phase: r1 * Math.PI * 2,
      });
    }
    return stars;
  }

  _createClouds(count) {
    return Array.from({ length: count }, (_, i) => ({
      x: i * 235 + 60,
      y: 70 + (i % 3) * 46,
      scale: 0.78 + (i % 3) * 0.24,
      speed: 5.5 + (i % 2) * 3.5,
    }));
  }

  _createSmokePuffs(count) {
    return Array.from({ length: count }, (_, i) => ({
      offset: i / count,
    }));
  }

  update(dt, input) {
    // Unlock Web Audio on first user interaction & handle global mute/unmute
    if (input.wasMouseClicked() || input.keysPressed.size > 0) {
      this.sound?.unlock();
    }

    const mouse = input.getMousePos();
    const mBtn = this.muteButton;
    mBtn.hovered =
      mouse.x >= mBtn.x &&
      mouse.x <= mBtn.x + mBtn.width &&
      mouse.y >= mBtn.y &&
      mouse.y <= mBtn.y + mBtn.height;

    const muteToggled =
      (mBtn.hovered && input.wasMouseClicked()) || input.wasKeyPressed('KeyM');
    if (muteToggled) {
      this.sound?.toggleMute();
    }

    this._updateTransition(dt);

    if (this.state === GAME_STATES.PAUSED) {
      this._updatePaused(input);
      this.sound?.updateContinuous({ windRatio: 0, maxPumpSpeed: 0 });
      return;
    }

    this.time += dt;

    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x - 140 > this.width) {
        cloud.x = -140;
      }
    }

    this.ship.x += this.ship.speed * dt;
    if (this.ship.x < 545) {
      this.ship.x = this.width + 85;
    }

    // Update animated interactive objects (smooth screw-pump rotation & flow)
    const speedMult = this.level.pumpSpeedMultiplier ?? 1;
    for (const obj of this.objects) {
      if (obj.type === OBJECT_TYPES.ARCHIMEDES_SCREW) {
        if (this.state === GAME_STATES.START && obj.active) {
          const targetVel = obj.direction * obj.pumpRate * 2.2 * speedMult;
          obj.angularVelocity += (targetVel - obj.angularVelocity) * Math.min(1, 6 * dt);
        } else if (this.draggedScrew?.id !== obj.id) {
          const targetVel = obj.active ? obj.direction * obj.pumpRate * 2.2 * speedMult : 0;
          const damping = 1 - Math.exp(-5.5 * dt);
          obj.angularVelocity += (targetVel - obj.angularVelocity) * damping;
        }

        obj.rotation += obj.angularVelocity * dt;
        obj.flowOffset += obj.angularVelocity * dt * 0.16;
        if (Math.abs(obj.angularVelocity) > 0.15) {
          obj.direction = obj.angularVelocity >= 0 ? 1 : -1;
        }
      }
    }

    this._updateFogBands(dt);
    this._updateWaterParcelTransport(dt);
    this._updateWindAndTokens(dt);
    this._resolveObjectPairCollisions();
    this._updateWaterEffects(dt);

    // Update continuous wind & screw-pump audio
    let maxPumpSpeed = 0;
    if (this.state === GAME_STATES.PLAYING) {
      for (const obj of this.objects) {
        if (obj.type === OBJECT_TYPES.ARCHIMEDES_SCREW) {
          maxPumpSpeed = Math.max(maxPumpSpeed, Math.abs(obj.angularVelocity));
        }
      }
    }
    const windRatio = Math.min(
      1,
      this.wind.strength / Math.max(1, this.wind.maxStrength)
    );
    this.sound?.updateContinuous({ windRatio, maxPumpSpeed });

    if (this.transition.phase === 'idle') {
      if (this.state === GAME_STATES.START) {
        this._updateStartScreen(dt, input);
      } else if (this.state === GAME_STATES.LEVEL_INTRO) {
        this._updateLevelIntro(dt, input);
      } else if (this.state === GAME_STATES.PLAYING) {
        this._updatePlaying(dt, input);
      } else if (this.state === GAME_STATES.VICTORY) {
        this._updateVictoryScreen(dt, input);
      } else if (this.state === GAME_STATES.FAILED) {
        this._updateFailedScreen(dt, input);
      }
    } else {
      this.lighthouse.beamAngle = Math.sin(this.time * this.lighthouse.sweepSpeed) * 0.34 + 0.08;
    }
  }

  _loadUnlockedLevel() {
    try {
      const saved = Number(localStorage.getItem('fresnel_unlocked_level'));
      if (Number.isFinite(saved) && saved >= 1 && saved <= LEVEL_CONFIGS.length) {
        return saved;
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
    return 1;
  }

  _saveUnlockedLevel(levelNum) {
    try {
      localStorage.setItem('fresnel_unlocked_level', String(levelNum));
    } catch {
      // Ignore storage errors
    }
  }

  _startTransition(onMidpoint) {
    if (this.transition.phase !== 'idle') return;
    this.transition.phase = 'out';
    this.transition.alpha = 0;
    this.transition.onMidpoint = onMidpoint;
  }

  _updateTransition(dt) {
    const tr = this.transition;
    if (tr.phase === 'out') {
      tr.alpha = Math.min(1, tr.alpha + tr.speed * dt);
      if (tr.alpha >= 1) {
        if (tr.onMidpoint) {
          tr.onMidpoint();
          tr.onMidpoint = null;
        }
        tr.phase = 'in';
      }
    } else if (tr.phase === 'in') {
      tr.alpha = Math.max(0, tr.alpha - tr.speed * dt);
      if (tr.alpha <= 0) {
        tr.phase = 'idle';
      }
    }
  }

  _updateStartScreen(dt, input) {
    this.lighthouse.beamAngle = Math.sin(this.time * this.lighthouse.sweepSpeed) * 0.34 + 0.08;

    const mouse = input.getMousePos();

    // Handle level selector buttons
    for (const lBtn of this.levelSelectButtons) {
      const unlocked = lBtn.level <= this.unlockedLevel;
      lBtn.hovered =
        unlocked &&
        mouse.x >= lBtn.x &&
        mouse.x <= lBtn.x + lBtn.width &&
        mouse.y >= lBtn.y &&
        mouse.y <= lBtn.y + lBtn.height;

      if (lBtn.hovered && input.wasMouseClicked()) {
        this.selectedStartLevel = lBtn.level;
      }
    }

    const btn = this.startButton;
    btn.hovered =
      mouse.x >= btn.x &&
      mouse.x <= btn.x + btn.width &&
      mouse.y >= btn.y &&
      mouse.y <= btn.y + btn.height;

    const startTriggered =
      (btn.hovered && input.wasMouseClicked()) ||
      input.wasKeyPressed('Space') ||
      input.wasKeyPressed('Enter');

    if (startTriggered) {
      const targetLevel = Math.min(this.selectedStartLevel, this.unlockedLevel);
      this._startTransition(() => {
        this.loadLevel(targetLevel);
        this.state = GAME_STATES.LEVEL_INTRO;
      });
    }
  }

  _updateLevelIntro(dt, input) {
    this.lighthouse.beamAngle = Math.sin(this.time * this.lighthouse.sweepSpeed) * 0.34 + 0.08;

    if (input.wasKeyPressed('Escape')) {
      this._startTransition(() => {
        this.resetToMainMenu();
      });
      return;
    }

    const mouse = input.getMousePos();
    const btn = this.beginLevelButton;
    btn.hovered =
      mouse.x >= btn.x &&
      mouse.x <= btn.x + btn.width &&
      mouse.y >= btn.y &&
      mouse.y <= btn.y + btn.height;

    const beginTriggered =
      (btn.hovered && input.wasMouseClicked()) ||
      input.wasKeyPressed('Space') ||
      input.wasKeyPressed('Enter');

    if (beginTriggered) {
      this._startTransition(() => {
        this.state = GAME_STATES.PLAYING;
      });
    }
  }

  _updateVictoryScreen(dt, input) {
    this.lighthouse.beamAngle = Math.sin(this.time * this.lighthouse.sweepSpeed) * 0.34 + 0.08;

    if (input.wasKeyPressed('Escape')) {
      this._startTransition(() => {
        this.resetToMainMenu();
      });
      return;
    }

    const mouse = input.getMousePos();
    const btn = this.nextLevelButton;
    btn.hovered =
      mouse.x >= btn.x &&
      mouse.x <= btn.x + btn.width &&
      mouse.y >= btn.y &&
      mouse.y <= btn.y + btn.height;

    const proceedTriggered =
      (btn.hovered && input.wasMouseClicked()) ||
      input.wasKeyPressed('Space') ||
      input.wasKeyPressed('Enter');

    if (proceedTriggered) {
      const nextNum = this.level.number >= LEVEL_CONFIGS.length ? 1 : this.level.number + 1;
      this.selectedStartLevel = nextNum;
      this._startTransition(() => {
        this.loadLevel(nextNum);
        this.state = GAME_STATES.LEVEL_INTRO;
      });
    }
  }

  _updateFailedScreen(dt, input) {
    this.lighthouse.beamAngle = Math.sin(this.time * this.lighthouse.sweepSpeed) * 0.34 + 0.08;

    if (input.wasKeyPressed('Escape')) {
      this._startTransition(() => {
        this.resetToMainMenu();
      });
      return;
    }

    const mouse = input.getMousePos();
    const btn = this.retryButton;
    btn.hovered =
      mouse.x >= btn.x &&
      mouse.x <= btn.x + btn.width &&
      mouse.y >= btn.y &&
      mouse.y <= btn.y + btn.height;

    const retryTriggered =
      (btn.hovered && input.wasMouseClicked()) ||
      input.wasKeyPressed('Space') ||
      input.wasKeyPressed('Enter') ||
      input.wasKeyPressed('KeyR');

    if (retryTriggered) {
      this.loadLevel(this.level.number);
      this.state = GAME_STATES.PLAYING;
    }
  }

  _triggerGameOver(reason) {
    if (this.state === GAME_STATES.FAILED || this.level.completed) return;
    this.failReason = reason;
    this.draggedScrew = null;
    this.state = GAME_STATES.FAILED;
  }

  loadLevel(levelNumber) {
    const cfg = LEVEL_CONFIGS.find((l) => l.number === levelNumber) ?? LEVEL_CONFIGS[0];
    this.level = {
      number: cfg.number,
      title: cfg.title,
      layoutVariant: cfg.layoutVariant,
      drainRate: cfg.drainRate,
      timeLimit: cfg.timeLimit,
      timeRemaining: cfg.timeLimit,
      pumpSpeedMultiplier: cfg.pumpSpeedMultiplier,
      intro: cfg.intro,
      levelTip: cfg.levelTip,
      objectiveText: cfg.objectiveText,
      targetVolume: cfg.targetVolume,
      completed: false,
    };

    this.tutorial.active = cfg.number === 1 && !this.tutorial.completed && !this.tutorial.dismissed;
    if (this.tutorial.active) {
      this.tutorial.step = 0;
    }

    this.environment.platforms = this._buildPlatforms(cfg.layoutVariant);
    this.wind.maxStrength = cfg.windMaxStrength;
    this.fogBands = this._createFogBands(cfg.fogCount, cfg.fogSlow);

    if (cfg.layoutVariant === 'level5') {
      this.archimedesAssembly.links = [
        { from: 'screw-reef', to: 'screw-mid' },
        { from: 'screw-mid', to: 'screw-jetty' },
        { from: 'screw-jetty', to: 'screw-cistern' },
        { from: 'screw-shoal', to: 'screw-aqueduct' },
        { from: 'screw-aqueduct', to: 'screw-cistern' },
      ];
      this.archimedesAssembly.gearCouplings = [
        { a: 'screw-reef', b: 'screw-jetty', ratio: 0.65, kind: 'assist' },
        { a: 'screw-mid', b: 'screw-aqueduct', ratio: -0.65, kind: 'inverse' },
        { a: 'screw-shoal', b: 'screw-cistern', ratio: -0.5, kind: 'inverse' },
      ];
      this.wind.gustDuration = 3.8;
      this.wind.cooldown = 4.6;
      this.transferObstacles = [
        {
          id: 'sluice-aqueduct',
          label: 'Upper Sluice Gate',
          linkFrom: 'screw-aqueduct',
          linkTo: 'screw-cistern',
          x: 290,
          y: 266,
          radius: 16,
          open: false,
          openTimer: 0,
          recloseDuration: 14,
          hovered: false,
        },
        {
          id: 'sluice-reef',
          label: 'Reef Sluice Gate',
          linkFrom: 'screw-reef',
          linkTo: 'screw-mid',
          x: 702,
          y: 368,
          radius: 16,
          open: true,
          openTimer: 8,
          recloseDuration: 14,
          hovered: false,
        },
      ];
    } else if (cfg.layoutVariant === 'level4') {
      this.archimedesAssembly.links = [
        { from: 'screw-reef', to: 'screw-mid' },
        { from: 'screw-mid', to: 'screw-jetty' },
        { from: 'screw-jetty', to: 'screw-cistern' },
        { from: 'screw-shoal', to: 'screw-aqueduct' },
        { from: 'screw-aqueduct', to: 'screw-cistern' },
      ];
      this.archimedesAssembly.gearCouplings = [
        { a: 'screw-reef', b: 'screw-jetty', ratio: 0.65, kind: 'assist' },
        { a: 'screw-mid', b: 'screw-aqueduct', ratio: -0.65, kind: 'inverse' },
      ];
      this.wind.gustDuration = 3.4;
      this.wind.cooldown = 5.5;
      this.transferObstacles = [];
    } else if (cfg.layoutVariant === 'level3') {
      this.archimedesAssembly.links = [
        { from: 'screw-reef', to: 'screw-mid' },
        { from: 'screw-mid', to: 'screw-aqueduct' },
        { from: 'screw-mid', to: 'screw-jetty' },
        { from: 'screw-aqueduct', to: 'screw-cistern' },
        { from: 'screw-jetty', to: 'screw-cistern' },
      ];
      this.archimedesAssembly.gearCouplings = [];
      this.wind.gustDuration = 3.4;
      this.wind.cooldown = 5.5;
      this.transferObstacles = [];
    } else if (cfg.layoutVariant === 'extended') {
      this.archimedesAssembly.links = [
        { from: 'screw-reef', to: 'screw-mid' },
        { from: 'screw-mid', to: 'screw-jetty' },
        { from: 'screw-jetty', to: 'screw-cistern' },
      ];
      this.archimedesAssembly.gearCouplings = [];
      this.wind.gustDuration = 3.4;
      this.wind.cooldown = 5.5;
      this.transferObstacles = [];
    } else {
      this.archimedesAssembly.links = [{ from: 'screw-jetty', to: 'screw-cistern' }];
      this.archimedesAssembly.gearCouplings = [];
      this.wind.gustDuration = 3.4;
      this.wind.cooldown = 6.0;
      this.transferObstacles = [];
    }

    const west = this.environment.cisterns.find((c) => c.id === 'cistern-west');
    const east = this.environment.cisterns.find((c) => c.id === 'cistern-east');
    if (west) {
      west.currentVolume = cfg.initialWestVolume;
      west.fill = west.currentVolume / west.capacity;
      west.displayFill = west.fill;
      west.flashTimer = 0;
    }
    if (east) {
      east.currentVolume = cfg.initialEastVolume;
      east.fill = east.currentVolume / east.capacity;
      east.displayFill = east.fill;
      east.flashTimer = 0;
    }

    this.waterDeliveredCount = 0;
    this.waterDeliveredVolume = 0;
    this.failedTransfers = 0;
    this.lostTokens = 0;
    this.failReason = '';
    this.waterEffects = [];
    this.wind.active = false;
    this.wind.timer = 3.5;
    this.wind.strength = 0;
    this.wind.gustCount = 0;
    this.archimedesAssembly.transferCount = 0;
    this.archimedesAssembly.transferFlash = 0;
    this.archimedesAssembly.conduitFlow = 0;
    this.archimedesAssembly.activeTransfer = false;
    this.objects = createInitialObjects(this.environment.platforms, cfg.layoutVariant);
    this.selectedObject = null;
    this.selectedSlot = null;
    this.draggedScrew = null;
    this.dragDistance = 0;
  }

  resetToMainMenu() {
    this.loadLevel(this.selectedStartLevel);
    this.state = GAME_STATES.START;
  }

  _updatePaused(input) {
    if (input.wasKeyPressed('Escape') || input.wasKeyPressed('KeyP')) {
      this.state = GAME_STATES.PLAYING;
      return;
    }

    const mouse = input.getMousePos();
    const { resume, restart, mainMenu } = this.pauseMenuButtons;

    for (const btn of [resume, restart, mainMenu]) {
      btn.hovered =
        mouse.x >= btn.x &&
        mouse.x <= btn.x + btn.width &&
        mouse.y >= btn.y &&
        mouse.y <= btn.y + btn.height;
    }

    if ((resume.hovered && input.wasMouseClicked()) || input.wasKeyPressed('Space') || input.wasKeyPressed('Enter')) {
      this.state = GAME_STATES.PLAYING;
    } else if (restart.hovered && input.wasMouseClicked()) {
      this.loadLevel(this.level.number);
      this.state = GAME_STATES.PLAYING;
    } else if (mainMenu.hovered && input.wasMouseClicked()) {
      this.resetToMainMenu();
    }
  }

  _buildPlatforms(layoutVariant) {
    const base = [
      {
        id: 'cistern-catwalk',
        label: 'Upper Cistern Catwalk',
        x: 24,
        y: 310,
        width: 116,
        height: 10,
        kind: 'timber',
        guardedLeft: true,
        guardedRight: false,
      },
      {
        id: 'lighthouse-terrace',
        label: 'Headland Stone Terrace',
        x: 138,
        y: 392,
        width: 230,
        height: 12,
        kind: 'stone',
        guardedLeft: true,
        guardedRight: false,
      },
      {
        id: 'lodge-watch-deck',
        label: 'Lodge Watch Deck',
        x: 262,
        y: 334,
        width: 82,
        height: 8,
        kind: 'timber',
        guardedLeft: true,
        guardedRight: false,
      },
      {
        id: 'coastal-jetty',
        label: 'Coastal Timber Jetty',
        x: 360,
        y: 444,
        width: 170,
        height: 12,
        kind: 'timber',
        guardedLeft: true,
        guardedRight: false,
      },
      {
        id: 'reef-shoal-pad',
        label: 'East Sea-Stack Platform',
        x: 828,
        y: 434,
        width: 88,
        height: 12,
        kind: 'stone',
        guardedLeft: false,
        guardedRight: false,
      },
    ];

    if (layoutVariant === 'extended' || layoutVariant === 'level3' || layoutVariant === 'level4' || layoutVariant === 'level5') {
      base.push(
        {
          id: 'mid-cliff-ledge',
          label: 'Mid-Cliff Pump Ledge',
          x: 560,
          y: 406,
          width: 118,
          height: 10,
          kind: 'stone',
          guardedLeft: false,
          guardedRight: false,
        },
        {
          id: 'beacon-outcrop',
          label: 'Reef Sluice Platform',
          x: 716,
          y: 428,
          width: 96,
          height: 10,
          kind: 'timber',
          guardedLeft: false,
          guardedRight: true,
        }
      );
    }

    if (layoutVariant === 'level3' || layoutVariant === 'level4' || layoutVariant === 'level5') {
      base.push({
        id: 'upper-aqueduct-deck',
        label: 'Upper Aqueduct Deck',
        x: 388,
        y: 318,
        width: 112,
        height: 10,
        kind: 'timber',
        guardedLeft: true,
        guardedRight: false,
      });
    }

    return base;
  }

  _updatePlaying(dt, input) {
    const mouse = input.getMousePos();
    const pBtn = this.pauseButton;
    pBtn.hovered =
      mouse.x >= pBtn.x &&
      mouse.x <= pBtn.x + pBtn.width &&
      mouse.y >= pBtn.y &&
      mouse.y <= pBtn.y + pBtn.height;

    if (
      input.wasKeyPressed('Escape') ||
      input.wasKeyPressed('KeyP') ||
      (pBtn.hovered && input.wasMouseClicked())
    ) {
      this.draggedScrew = null;
      this.state = GAME_STATES.PAUSED;
      return;
    }

    // Countdown watch timer on timed levels (Levels 3+)
    if (this.level.timeLimit > 0 && !this.level.completed) {
      this.level.timeRemaining = Math.max(0, this.level.timeRemaining - dt);
      if (this.level.timeRemaining <= 0) {
        this._triggerGameOver('Watch timer expired before upper cisterns were filled.');
        return;
      }
    }

    // Update hover state on interactive objects first
    let hoveredObject = null;
    for (const obj of this.objects) {
      const halfW = obj.width / 2 + 5;
      const inX = mouse.x >= obj.x - halfW && mouse.x <= obj.x + halfW;
      const inY = mouse.y >= obj.y - obj.height - 6 && mouse.y <= obj.y + 4;
      obj.hovered = inX && inY;
      if (obj.hovered) {
        hoveredObject = obj;
      }
    }

    // Update hover state on object placement slots
    let hoveredSlot = null;
    for (const slot of this.placementSlots) {
      const halfW = slot.width / 2 + 6;
      const inX = mouse.x >= slot.x - halfW && mouse.x <= slot.x + halfW;
      const inY = mouse.y >= slot.y - 26 && mouse.y <= slot.y + 8;
      slot.hovered = !hoveredObject && inX && inY;
      if (slot.hovered) {
        hoveredSlot = slot;
      }
    }

    if (input.wasMouseClicked()) {
      if (hoveredObject) {
        for (const obj of this.objects) {
          obj.selected = obj.id === hoveredObject.id;
        }
        this.selectedObject = hoveredObject;
        this.selectedSlot = null;

        if (hoveredObject.type === OBJECT_TYPES.ARCHIMEDES_SCREW) {
          this.draggedScrew = hoveredObject;
          this.dragDistance = 0;
        } else {
          hoveredObject.active = !hoveredObject.active;
        }
      } else if (hoveredSlot) {
        this.selectedSlot = hoveredSlot.id === this.selectedSlot?.id ? null : hoveredSlot;
        for (const obj of this.objects) {
          obj.selected = false;
        }
        this.selectedObject = null;
      }
    }

    this._updateScrewPumpControls(dt, input, hoveredObject);
    this._updateTransferObstacles(dt, input);
    this._updateTutorial(input);

    // Aim Fresnel beam via keyboard or mouse
    const aimSpeed = 1.1;
    if (input.isKeyDown('ArrowUp') || input.isKeyDown('KeyW')) {
      this.lighthouse.beamAngle -= aimSpeed * dt;
    } else if (input.isKeyDown('ArrowDown') || input.isKeyDown('KeyS')) {
      this.lighthouse.beamAngle += aimSpeed * dt;
    } else {
      const dx = mouse.x - this.lighthouse.lanternX;
      const dy = mouse.y - this.lighthouse.lanternY;
      if (dx > 10) {
        this.lighthouse.beamAngle = Math.atan2(dy, dx);
      }
    }

    this.lighthouse.beamAngle = Math.max(-0.55, Math.min(0.65, this.lighthouse.beamAngle));
  }

  _updateScrewPumpControls(dt, input, hoveredObject) {
    // 1. Mouse drag rotation on a grabbed screw-pump
    if (this.draggedScrew && input.isMouseDown()) {
      const { dx, dy } = input.getMouseDelta();
      const move = Math.hypot(dx, dy);
      this.dragDistance += move;

      if (move > 0) {
        // Dragging right/up rotates clockwise (forward); left/down rotates counter-clockwise (reverse)
        const deltaAngle = (dx - dy * 0.65) * 0.085;
        this.draggedScrew.rotation += deltaAngle;
        this.draggedScrew.angularVelocity = Math.max(-14, Math.min(14, deltaAngle / Math.max(dt, 0.008)));
        this.draggedScrew.flowOffset += deltaAngle * 0.16;
        if (Math.abs(deltaAngle) > 0.002) {
          this.draggedScrew.direction = deltaAngle >= 0 ? 1 : -1;
        }
      }
    }

    if (this.draggedScrew && input.wasMouseReleased()) {
      // Short click without dragging toggles active auto-pump state
      if (this.dragDistance < 5) {
        this.draggedScrew.active = !this.draggedScrew.active;
      }
      this.draggedScrew = null;
    }

    // Determine target screw-pump for wheel & keyboard controls
    const targetScrew =
      this.draggedScrew ??
      (hoveredObject?.type === OBJECT_TYPES.ARCHIMEDES_SCREW ? hoveredObject : null) ??
      (this.selectedObject?.type === OBJECT_TYPES.ARCHIMEDES_SCREW ? this.selectedObject : null) ??
      this.objects.find((o) => o.type === OBJECT_TYPES.ARCHIMEDES_SCREW);

    if (!targetScrew) return;

    // 2. Mouse wheel rotation
    const wheelDelta = input.getWheelDelta();
    if (wheelDelta !== 0 && (hoveredObject?.id === targetScrew.id || this.selectedObject?.id === targetScrew.id)) {
      const impulse = -Math.sign(wheelDelta) * 3.6;
      targetScrew.angularVelocity = Math.max(-12, Math.min(12, targetScrew.angularVelocity + impulse));
      targetScrew.direction = targetScrew.angularVelocity >= 0 ? 1 : -1;
      for (const obj of this.objects) {
        obj.selected = obj.id === targetScrew.id;
      }
      this.selectedObject = targetScrew;
    }

    // 3. Smooth keyboard rotation: A/ArrowLeft/Q (reverse) and D/ArrowRight/E (forward)
    let keyDir = 0;
    if (input.isKeyDown('ArrowRight') || input.isKeyDown('KeyD') || input.isKeyDown('KeyE')) {
      keyDir += 1;
    }
    if (input.isKeyDown('ArrowLeft') || input.isKeyDown('KeyA') || input.isKeyDown('KeyQ')) {
      keyDir -= 1;
    }

    if (keyDir !== 0) {
      for (const obj of this.objects) {
        obj.selected = obj.id === targetScrew.id;
      }
      this.selectedObject = targetScrew;
      const targetManualVel = keyDir * 8.5;
      const accel = 1 - Math.exp(-10 * dt);
      targetScrew.angularVelocity += (targetManualVel - targetScrew.angularVelocity) * accel;
      targetScrew.direction = keyDir;
    }

    // 4. Reverse direction key (R)
    if (input.wasKeyPressed('KeyR')) {
      targetScrew.direction *= -1;
      targetScrew.angularVelocity = -targetScrew.angularVelocity;
      if (!targetScrew.active && Math.abs(targetScrew.angularVelocity) < 0.5) {
        targetScrew.angularVelocity = targetScrew.direction * 4.5;
      }
      for (const obj of this.objects) {
        obj.selected = obj.id === targetScrew.id;
      }
      this.selectedObject = targetScrew;
    }
  }

  getScrewEndpoints(screw) {
    const angle = -0.48;
    const cx = screw.x;
    const cy = screw.y - 18;
    const halfLen = 20;
    return {
      intakeX: cx - Math.cos(angle) * halfLen,
      intakeY: cy - Math.sin(angle) * halfLen + 12,
      outletX: cx + Math.cos(angle) * halfLen,
      outletY: cy + Math.sin(angle) * halfLen + 8,
    };
  }

  getAssemblyConduitPoints(lowerScrew, upperScrew) {
    const lower = this.getScrewEndpoints(lowerScrew);
    const upper = this.getScrewEndpoints(upperScrew);
    const p0 = { x: lower.outletX, y: lower.outletY - 4 };
    const p2 = { x: upper.intakeX, y: upper.intakeY - 4 };
    const p1 = { x: (p0.x + p2.x) * 0.5 + 15, y: Math.min(p0.y, p2.y) - 34 };
    return { p0, p1, p2 };
  }

  _evalQuadraticBezier(p0, p1, p2, t) {
    const omt = 1 - t;
    return {
      x: omt * omt * p0.x + 2 * omt * t * p1.x + t * t * p2.x,
      y: omt * omt * p0.y + 2 * omt * t * p1.y + t * t * p2.y,
    };
  }

  _updateWaterParcelTransport(dt) {
    const screwsById = new Map(
      this.objects
        .filter((o) => o.type === OBJECT_TYPES.ARCHIMEDES_SCREW)
        .map((s) => [s.id, s])
    );
    const cisternsById = new Map(
      this.environment.cisterns.map((c) => [c.id, c])
    );

    const links = this.archimedesAssembly.links;

    if (this.archimedesAssembly.transferFlash > 0) {
      this.archimedesAssembly.transferFlash = Math.max(
        0,
        this.archimedesAssembly.transferFlash - dt
      );
    }

    // Apply mechanical gear couplings (assist or inverse) between interconnected screw nodes
    for (const gear of this.archimedesAssembly.gearCouplings) {
      const screwA = screwsById.get(gear.a);
      const screwB = screwsById.get(gear.b);
      if (!screwA || !screwB) continue;

      if (Math.abs(screwA.angularVelocity) > 0.4 && this.draggedScrew?.id !== screwB.id && !screwB.active) {
        const coupledVel = screwA.angularVelocity * gear.ratio;
        screwB.angularVelocity += (coupledVel - screwB.angularVelocity) * Math.min(1, 3.0 * dt);
      } else if (Math.abs(screwB.angularVelocity) > 0.4 && this.draggedScrew?.id !== screwA.id && !screwA.active) {
        const coupledVel = screwB.angularVelocity * gear.ratio;
        screwA.angularVelocity += (coupledVel - screwA.angularVelocity) * Math.min(1, 3.0 * dt);
      }
    }

    // Gentle rotational coupling & conduit flow across all connected assembly links
    let flowSum = 0;
    for (const link of links) {
      const fromScrew = screwsById.get(link.from);
      const toScrew = screwsById.get(link.to);
      if (!fromScrew || !toScrew) continue;
      flowSum += (fromScrew.angularVelocity + toScrew.angularVelocity) * 0.5;
      if (Math.abs(fromScrew.angularVelocity) > 0.5 && !toScrew.active && this.draggedScrew?.id !== toScrew.id) {
        toScrew.angularVelocity += (fromScrew.angularVelocity * 0.5 - toScrew.angularVelocity) * Math.min(1, 2.2 * dt);
      }
    }
    this.archimedesAssembly.conduitFlow += (flowSum / Math.max(1, links.length)) * dt * 14;

    // Beacon boiler water draw challenge on extended levels during active play
    if (this.state === GAME_STATES.PLAYING && this.level.drainRate > 0) {
      let remainingDrain = this.level.drainRate * dt;
      for (const c of this.environment.cisterns) {
        if (remainingDrain <= 0) break;
        const take = Math.min(c.currentVolume, remainingDrain);
        c.currentVolume -= take;
        remainingDrain -= take;
      }
    }

    for (const c of this.environment.cisterns) {
      if (c.flashTimer > 0) {
        c.flashTimer = Math.max(0, c.flashTimer - dt);
      }
      c.fill = c.currentVolume / c.capacity;
      c.displayFill += (c.fill - c.displayFill) * Math.min(1, 5.5 * dt);
    }

    let anyTransferring = false;

    for (const obj of this.objects) {
      if (obj.type !== OBJECT_TYPES.WATER_PARCEL) continue;

      const screw = screwsById.get(obj.screwId);
      const cistern = cisternsById.get(obj.targetCisternId);
      if (!screw || !cistern) continue;

      const fogBand = this.getFogBandAt(obj.x, obj.y - 12);
      obj.inFog = Boolean(fogBand);
      const fogFactor = fogBand ? fogBand.refractionSlow : 1;

      const { intakeX, intakeY, outletX, outletY } = this.getScrewEndpoints(screw);
      const vel = screw.angularVelocity;
      const prevX = obj.x;
      const prevY = obj.y;

      if (obj.transportState === 'resting') {
        obj.x += (obj.homeX - obj.x) * Math.min(1, 6 * dt);
        obj.y += (obj.homeY - obj.y) * Math.min(1, 6 * dt);
        if (vel > 0.25) {
          obj.transportState = 'intake';
        }
      } else if (obj.transportState === 'intake') {
        if (vel < -0.25) {
          obj.transportState = 'resting';
          continue;
        }
        const speed = (42 + Math.max(0, vel) * 14) * fogFactor;
        const dx = intakeX - obj.x;
        const dy = intakeY - obj.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= speed * dt || dist < 3) {
          obj.x = intakeX;
          obj.y = intakeY;
          obj.liftProgress = 0;
          obj.transportState = 'lifting';
        } else {
          obj.x += (dx / dist) * speed * dt;
          obj.y += (dy / dist) * speed * dt;
        }
      } else if (obj.transportState === 'lifting') {
        obj.liftProgress += vel * 0.105 * fogFactor * dt;

        if (obj.liftProgress <= 0) {
          const prevLink = links.find((l) => l.to === screw.id);
          if (prevLink && obj.id !== 'parcel-cistern' && vel < -0.25) {
            obj.liftProgress = 0;
            obj.transferProgress = 1;
            obj.transferLink = prevLink;
            obj.transportState = 'transferring';
          } else {
            obj.liftProgress = 0;
            obj.transportState = vel < -0.25 ? 'resting' : 'intake';
          }
        } else if (obj.liftProgress >= 1) {
          obj.liftProgress = 1;
          const nextLinks = links.filter((l) => l.from === screw.id);
          if (nextLinks.length > 0) {
            // Choose the fastest active downstream link when multiple paths exist
            let chosenLink = nextLinks[0];
            if (nextLinks.length > 1) {
              chosenLink = nextLinks.reduce((best, candidate) => {
                const bestVel = screwsById.get(best.to)?.angularVelocity ?? -999;
                const candVel = screwsById.get(candidate.to)?.angularVelocity ?? -999;
                return candVel > bestVel ? candidate : best;
              }, nextLinks[0]);
            }
            obj.transferProgress = 0;
            obj.transferLink = chosenLink;
            obj.transportState = 'transferring';
            this._spawnWaterSplash(outletX, outletY - 8, 6, false);
          } else {
            obj.deliveryProgress = 0;
            obj.transportState = 'delivering';
            this._spawnWaterSplash(outletX, outletY - 8, 5, false);
          }
        } else {
          const t = obj.liftProgress;
          const wobble = fogBand ? Math.sin(this.time * 6 + obj.phase) * 2.2 : 0;
          obj.x = intakeX + (outletX - intakeX) * t + wobble;
          obj.y = intakeY + (outletY - intakeY) * t;
        }
      } else if (obj.transportState === 'transferring') {
        const link = obj.transferLink ?? links[0];
        const fromScrew = link ? screwsById.get(link.from) : null;
        const toScrew = link ? screwsById.get(link.to) : null;
        if (!fromScrew || !toScrew) continue;
        anyTransferring = true;

        const { p0, p1, p2 } = this.getAssemblyConduitPoints(fromScrew, toScrew);
        const netVel = fromScrew.angularVelocity * 0.6 + toScrew.angularVelocity * 0.4;
        let step = (netVel >= 0 ? Math.max(1.6, netVel) : Math.min(-1.6, netVel)) * 0.12 * fogFactor * dt;

        // Check if a closed storm sluice obstacle blocks this conduit link
        const blockingObstacle = this.transferObstacles.find(
          (obs) => obs.linkFrom === fromScrew.id && obs.linkTo === toScrew.id && !obs.open
        );
        if (blockingObstacle && step > 0 && obj.transferProgress >= 0.46) {
          obj.transferProgress = 0.46;
          step = 0;
          obj.blockedTimer = (obj.blockedTimer ?? 0) + dt;
          if (obj.blockedTimer >= 4.0) {
            obj.blockedTimer = 0;
            this._recordFailedTransfer(obj, fromScrew, blockingObstacle.x, blockingObstacle.y);
            continue;
          }
        } else {
          obj.blockedTimer = 0;
        }

        obj.transferProgress = Math.max(0, Math.min(1, obj.transferProgress + step));

        const pos = this._evalQuadraticBezier(p0, p1, p2, obj.transferProgress);
        const wobble = fogBand ? Math.sin(this.time * 5.5 + obj.phase) * 3 : 0;
        obj.x = pos.x;
        obj.y = pos.y + 6 + wobble;

        if (obj.transferProgress >= 1) {
          obj.screwId = toScrew.id;
          obj.liftProgress = 0.02;
          obj.transferLink = null;
          obj.blockedTimer = 0;
          obj.transportState = 'lifting';
          this.archimedesAssembly.transferCount += 1;
          this.archimedesAssembly.transferFlash = 1.0;
          this._spawnWaterSplash(p2.x, p2.y, 10, true, 'TRANSFER!');
          this.sound?.playTransferChime();
        } else if (obj.transferProgress <= 0 && step < 0) {
          this._recordFailedTransfer(obj, fromScrew, p0.x, p0.y);
        }
      } else if (obj.transportState === 'delivering') {
        obj.deliveryProgress = Math.min(1, obj.deliveryProgress + dt * 0.85 * fogFactor);
        const t = obj.deliveryProgress;
        const endX = cistern.x + cistern.width / 2;
        const endY = cistern.y + 4;
        const ctrlX = (outletX + endX) * 0.5;
        const ctrlY = Math.min(outletY, endY) - 65;

        const omt = 1 - t;
        const wobble = fogBand ? Math.sin(this.time * 6 + obj.phase) * 2.5 : 0;
        obj.x = omt * omt * outletX + 2 * omt * t * ctrlX + t * t * endX;
        obj.y = omt * omt * outletY + 2 * omt * t * ctrlY + t * t * endY + wobble;

        if (t >= 1) {
          const added = this._collectWaterIntoCistern(cistern, obj.volume ?? 100);
          const label = added > 0 ? `+${added}L` : 'FULL';
          this._spawnWaterSplash(endX, cistern.y + 2, 12, true, label);
          this.sound?.playWaterSplash(1.0);

          if (obj.id === 'parcel-shoal') {
            obj.screwId = 'screw-shoal';
          } else if (obj.id === 'parcel-reef') {
            obj.screwId = 'screw-reef';
          } else if (obj.id === 'parcel-jetty') {
            obj.screwId = 'screw-jetty';
          }
          obj.transportState = 'resting';
          obj.liftProgress = 0;
          obj.transferProgress = 0;
          obj.transferLink = null;
          obj.deliveryProgress = 0;
          obj.x = obj.homeX;
          obj.y = obj.homeY;
        }
      }

      // Enforce solid-surface & platform collisions for resting/intake parcels
      if (obj.transportState === 'resting' || obj.transportState === 'intake') {
        this._resolveSolidCollisions(obj, prevX, prevY, { checkPlatforms: true });
      } else {
        // Keep guided parcels within canvas bounds and clear of solid lodge/cliff interiors
        this._resolveSolidCollisions(obj, prevX, prevY, { checkPlatforms: false });
      }
    }

    this.archimedesAssembly.activeTransfer = anyTransferring;
  }

  _recordFailedTransfer(obj, fallbackScrew, fxX, fxY) {
    this.failedTransfers += 1;
    this._spawnWaterSplash(fxX, fxY, 10, true, 'TRANSFER FAILED!');

    if (obj.id === 'parcel-shoal') {
      obj.screwId = 'screw-shoal';
    } else if (obj.id === 'parcel-reef') {
      obj.screwId = 'screw-reef';
    } else if (obj.id === 'parcel-jetty') {
      obj.screwId = 'screw-jetty';
    } else {
      obj.screwId = fallbackScrew?.id ?? obj.screwId;
    }

    obj.transportState = 'resting';
    obj.liftProgress = 0;
    obj.transferProgress = 0;
    obj.transferLink = null;
    obj.deliveryProgress = 0;
    obj.blockedTimer = 0;
    obj.x = obj.homeX;
    obj.y = obj.homeY;

    if (this.state === GAME_STATES.PLAYING && this.failedTransfers >= this.maxFailedTransfers) {
      this._triggerGameOver(
        `Too many failed water transfers (${this.failedTransfers}/${this.maxFailedTransfers}). Clear sluices and keep pumps moving forward.`
      );
    }
  }

  _collectWaterIntoCistern(targetCistern, volume) {
    const space = Math.max(0, targetCistern.capacity - targetCistern.currentVolume);
    const directAdd = Math.min(space, volume);
    targetCistern.currentVolume += directAdd;
    targetCistern.fill = targetCistern.currentVolume / targetCistern.capacity;
    targetCistern.flashTimer = 1.15;

    let totalAdded = directAdd;
    let remaining = volume - directAdd;

    // Overflow any excess water into the paired upper cistern
    if (remaining > 0) {
      for (const other of this.environment.cisterns) {
        if (other.id === targetCistern.id) continue;
        const otherSpace = Math.max(0, other.capacity - other.currentVolume);
        const overflowAdd = Math.min(otherSpace, remaining);
        if (overflowAdd > 0) {
          other.currentVolume += overflowAdd;
          other.fill = other.currentVolume / other.capacity;
          other.flashTimer = 1.15;
          totalAdded += overflowAdd;
          remaining -= overflowAdd;
        }
      }
    }

    this.waterDeliveredCount += 1;
    this.waterDeliveredVolume += totalAdded;

    const stats = this.getCisternStats();
    if (stats.currentVolume >= this.level.targetVolume && !this.level.completed) {
      this.level.completed = true;
      this.draggedScrew = null;
      if (this.level.number >= this.unlockedLevel && this.unlockedLevel < LEVEL_CONFIGS.length) {
        this.unlockedLevel = this.level.number + 1;
        this._saveUnlockedLevel(this.unlockedLevel);
      }
      this._startTransition(() => {
        this.state = GAME_STATES.VICTORY;
      });
    }

    return Math.round(totalAdded);
  }

  getCisternStats() {
    let currentVolume = 0;
    let totalCapacity = 0;
    for (const c of this.environment.cisterns) {
      currentVolume += c.currentVolume;
      totalCapacity += c.capacity;
    }
    const ratio = totalCapacity > 0 ? currentVolume / totalCapacity : 0;
    return {
      currentVolume: Math.round(currentVolume),
      totalCapacity: Math.round(totalCapacity),
      ratio,
      percent: Math.round(ratio * 100),
      deliveredCount: this.waterDeliveredCount,
      deliveredVolume: Math.round(this.waterDeliveredVolume),
    };
  }

  _spawnWaterSplash(x, y, count, withLabel, labelText = '+WATER') {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (0.15 + (i / Math.max(1, count - 1)) * 0.7);
      const speed = 35 + ((i * 29) % 45);
      this.waterEffects.push({
        kind: 'droplet',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 15,
        life: 0.65,
        maxLife: 0.65,
        radius: 2.2 + (i % 3) * 0.6,
      });
    }

    if (withLabel) {
      this.waterEffects.push({
        kind: 'ripple',
        x,
        y,
        life: 0.8,
        maxLife: 0.8,
      });
      this.waterEffects.push({
        kind: 'label',
        x,
        y: y - 10,
        text: labelText,
        life: 1.1,
        maxLife: 1.1,
      });
    }
  }

  _createFogBands(count, fogSlow = 0.55) {
    return [
      {
        x: 110,
        y: 230,
        width: 260,
        height: 58,
        speed: 18,
        refractionSlow: fogSlow,
        phase: 0.3,
      },
      {
        x: 440,
        y: 315,
        width: 300,
        height: 66,
        speed: -14,
        refractionSlow: fogSlow,
        phase: 1.9,
      },
      {
        x: 240,
        y: 392,
        width: 280,
        height: 62,
        speed: 22,
        refractionSlow: fogSlow,
        phase: 3.1,
      },
      {
        x: 640,
        y: 268,
        width: 270,
        height: 60,
        speed: -19,
        refractionSlow: fogSlow,
        phase: 4.5,
      },
    ].slice(0, count);
  }

  _updateFogBands(dt) {
    const windPush = this.wind.direction * this.wind.strength * 0.45;
    for (const band of this.fogBands) {
      band.x += (band.speed + windPush) * dt;
      if (band.x > this.width + 60) {
        band.x = -band.width - 40;
      } else if (band.x + band.width < -60) {
        band.x = this.width + 40;
      }
    }
  }

  getFogBandAt(x, y) {
    for (const band of this.fogBands) {
      if (
        x >= band.x &&
        x <= band.x + band.width &&
        y >= band.y &&
        y <= band.y + band.height
      ) {
        return band;
      }
    }
    return null;
  }

  _createWindStreaks(count) {
    return Array.from({ length: count }, (_, i) => ({
      x: ((i * 137) % this.width),
      y: 70 + ((i * 83) % (this.height - 150)),
      length: 45 + (i % 4) * 28,
      speedFactor: 0.75 + (i % 3) * 0.25,
    }));
  }

  _updateWindAndTokens(dt) {
    const w = this.wind;
    w.timer -= dt;

    if (w.timer <= 0) {
      w.active = !w.active;
      if (w.active) {
        w.gustCount += 1;
        // Mostly seaward gusts (+1), occasional landward gust (-1)
        w.direction = w.gustCount % 4 === 0 ? -1 : 1;
        w.timer = w.gustDuration;
      } else {
        w.timer = w.cooldown;
      }
    }

    const targetStrength = w.active ? w.maxStrength : 0;
    w.strength += (targetStrength - w.strength) * Math.min(1, 3.2 * dt);

    // Move visual wind streaks across the canvas
    const baseStreakSpeed = 40 + w.strength * 7.5;
    for (const s of w.streaks) {
      s.x += w.direction * baseStreakSpeed * s.speedFactor * dt;
      if (s.x > this.width + 120) {
        s.x = -120;
      } else if (s.x < -120) {
        s.x = this.width + 120;
      }
    }

    if (this.state !== GAME_STATES.PLAYING) return;

    const platformsById = new Map(this.environment.platforms.map((p) => [p.id, p]));
    const safeDt = Math.min(dt, 0.05);

    for (const obj of this.objects) {
      if (obj.type !== OBJECT_TYPES.LIGHTWEIGHT_TOKEN) continue;

      if (obj.fallen) {
        if (obj.respawnTimer > 0) {
          obj.respawnTimer -= safeDt;
          if (obj.respawnTimer <= 0) {
            obj.fallen = false;
            obj.x = obj.homeX;
            obj.y = obj.homeY;
            obj.vx = 0;
            obj.vy = 0;
          }
          continue;
        }

        const prevX = obj.x;
        const prevY = obj.y;
        obj.vy = Math.min(420, obj.vy + 340 * safeDt);
        obj.x += obj.vx * safeDt;
        obj.y += obj.vy * safeDt;

        // Prevent falling tokens from passing through lower solid platforms or cliffs
        const hit = this._resolveSolidCollisions(obj, prevX, prevY, { checkPlatforms: true });
        if (hit.landedPlatform) {
          obj.fallen = false;
          obj.platformId = hit.landedPlatform.id;
          obj.vy = 0;
          obj.vx *= 0.4;
          continue;
        }

        if (obj.y >= 508) {
          this.lostTokens += 1;
          this._spawnWaterSplash(obj.x, 504, 10, true, 'TOKEN LOST!');
          this.sound?.playWaterSplash(0.85);
          obj.respawnTimer = 2.6;
          if (this.lostTokens >= this.maxLostTokens) {
            this._triggerGameOver(
              `Too many lightweight tokens lost overboard (${this.lostTokens}/${this.maxLostTokens}). Click tokens to anchor them against wind gusts.`
            );
            return;
          }
        }
        continue;
      }

      // Anchored tokens (active = true) resist wind gusts
      if (obj.active) {
        obj.vx *= Math.exp(-8 * safeDt);
        this._resolveSolidCollisions(obj, obj.x, obj.y, { checkPlatforms: true });
        continue;
      }

      const prevX = obj.x;
      const prevY = obj.y;

      if (w.strength > 4) {
        obj.vx += w.direction * (w.strength / Math.max(0.3, obj.mass)) * 0.45 * safeDt;
      } else {
        obj.vx *= Math.exp(-3.5 * safeDt);
      }

      obj.vx = Math.max(-180, Math.min(180, obj.vx));
      obj.x += obj.vx * safeDt;

      const plat = platformsById.get(obj.platformId);
      if (plat) {
        const leftEdge = plat.x + 8;
        const rightEdge = plat.x + plat.width - 8;

        if (obj.x <= leftEdge) {
          if (plat.guardedLeft) {
            obj.x = leftEdge;
            obj.vx = 0;
          } else {
            obj.fallen = true;
            obj.vy = 15;
            obj.vx = Math.min(-24, obj.vx);
          }
        } else if (obj.x >= rightEdge) {
          if (plat.guardedRight) {
            obj.x = rightEdge;
            obj.vx = 0;
          } else {
            obj.fallen = true;
            obj.vy = 15;
            obj.vx = Math.max(24, obj.vx);
          }
        }
      }

      this._resolveSolidCollisions(obj, prevX, prevY, { checkPlatforms: true });
    }
  }

  getSolidSurfaces() {
    const surfaces = [];

    // 1. Platforms & guardrails
    for (const plat of this.environment.platforms) {
      surfaces.push({
        id: plat.id,
        x: plat.x,
        y: plat.y,
        width: plat.width,
        height: plat.height,
        kind: 'platform',
      });

      if (plat.guardedLeft) {
        surfaces.push({
          id: `${plat.id}-rail-left`,
          x: plat.x,
          y: plat.y - 16,
          width: 6,
          height: 16,
          kind: 'ledge-rail',
        });
      }
      if (plat.guardedRight) {
        surfaces.push({
          id: `${plat.id}-rail-right`,
          x: plat.x + plat.width - 6,
          y: plat.y - 16,
          width: 6,
          height: 16,
          kind: 'ledge-rail',
        });
      }
    }

    // 2. Solid lodges (Keeper's Lodge & Boathouse)
    for (const lodge of this.environment.lodges) {
      surfaces.push({
        id: lodge.id,
        x: lodge.x,
        y: lodge.y,
        width: lodge.width,
        height: lodge.height,
        kind: 'lodge',
      });
    }

    // 3. Solid lighthouse tower base
    surfaces.push({
      id: 'lighthouse-solid',
      x: this.lighthouse.baseX - 30,
      y: this.lighthouse.lanternY + 26,
      width: 60,
      height: this.lighthouse.baseY - (this.lighthouse.lanternY + 26),
      kind: 'lighthouse',
    });

    // 4. Solid cliff blocks (upper western bluff & main headland)
    surfaces.push(
      { id: 'cliff-upper-bluff', x: 0, y: 310, width: 138, height: 290, kind: 'cliff' },
      { id: 'cliff-headland', x: 138, y: 392, width: 228, height: 208, kind: 'cliff' }
    );

    return surfaces;
  }

  _resolveSolidCollisions(obj, prevX, prevY, { checkPlatforms = true } = {}) {
    const halfW = obj.width * 0.5;
    const h = obj.height;
    let landedPlatform = null;

    // Clamp to canvas bounds
    obj.x = Math.max(halfW, Math.min(this.width - halfW, obj.x));
    obj.y = Math.max(h, Math.min(this.height, obj.y));

    const surfaces = this.getSolidSurfaces();

    for (const s of surfaces) {
      if (!checkPlatforms && s.kind === 'platform') continue;
      // Guided parcels pass smoothly by the lighthouse & cliff edges when lifting/delivering
      if (!checkPlatforms && (s.kind === 'lighthouse' || s.kind === 'cliff')) continue;

      const objLeft = obj.x - halfW;
      const objRight = obj.x + halfW;
      const objTop = obj.y - h;
      const objBottom = obj.y;

      const sRight = s.x + s.width;
      const sBottom = s.y + s.height;

      const overlaps =
        objRight > s.x &&
        objLeft < sRight &&
        objBottom > s.y &&
        objTop < sBottom;

      if (!overlaps) continue;

      // Top landing on platform or solid surface
      if (prevY <= s.y + 6 && objBottom >= s.y && (obj.vy ?? 0) >= 0) {
        obj.y = s.y;
        if (typeof obj.vy === 'number') obj.vy = 0;
        if (s.kind === 'platform') {
          landedPlatform = s;
        }
        continue;
      }

      // Compute minimum horizontal vs vertical push-out
      const pushLeft = objRight - s.x;
      const pushRight = sRight - objLeft;
      const pushUp = objBottom - s.y;
      const pushDown = sBottom - objTop;

      const minH = Math.min(pushLeft, pushRight);
      const minV = Math.min(pushUp, pushDown);

      if (minH < minV) {
        if (pushLeft < pushRight) {
          obj.x = s.x - halfW;
        } else {
          obj.x = sRight + halfW;
        }
        if (typeof obj.vx === 'number') obj.vx = 0;
      } else {
        if (pushUp < pushDown) {
          obj.y = s.y;
          if (typeof obj.vy === 'number') obj.vy = 0;
        } else {
          obj.y = sBottom + h;
          if (typeof obj.vy === 'number') obj.vy = 0;
        }
      }
    }

    return { landedPlatform };
  }

  _resolveObjectPairCollisions() {
    const dynamic = this.objects.filter(
      (o) =>
        (o.type === OBJECT_TYPES.WATER_PARCEL && o.transportState === 'resting') ||
        (o.type === OBJECT_TYPES.LIGHTWEIGHT_TOKEN && !o.fallen)
    );

    for (let i = 0; i < dynamic.length; i++) {
      for (let j = i + 1; j < dynamic.length; j++) {
        const a = dynamic[i];
        const b = dynamic[j];
        if (Math.abs(a.y - b.y) > 12) continue;

        const minSep = (a.width + b.width) * 0.5 + 2;
        const dx = b.x - a.x;
        const absDx = Math.abs(dx);
        if (absDx < minSep) {
          const push = (minSep - absDx) * 0.5;
          const dir = dx >= 0 ? 1 : -1;
          if (!a.active && a.type === OBJECT_TYPES.LIGHTWEIGHT_TOKEN) {
            a.x -= dir * push;
          }
          if (!b.active && b.type === OBJECT_TYPES.LIGHTWEIGHT_TOKEN) {
            b.x += dir * push;
          }
        }
      }
    }
  }

  _updateTutorial(input) {
    if (input.wasKeyPressed('KeyT')) {
      if (this.tutorial.active) {
        this.tutorial.active = false;
        this.tutorial.dismissed = true;
      } else {
        this.tutorial.active = true;
        this.tutorial.dismissed = false;
        this.tutorial.completed = false;
        this.tutorial.step = 0;
      }
      return;
    }

    if (!this.tutorial.active) return;

    if (this.tutorial.step === 0) {
      // Step 0 completes when player manually rotates or toggles a screw-pump
      const rotated =
        Boolean(this.draggedScrew) ||
        input.getWheelDelta() !== 0 ||
        input.isKeyDown('KeyA') ||
        input.isKeyDown('KeyD') ||
        input.isKeyDown('ArrowLeft') ||
        input.isKeyDown('ArrowRight') ||
        this.selectedObject?.type === OBJECT_TYPES.ARCHIMEDES_SCREW;
      if (rotated) {
        this.tutorial.step = 1;
      }
    } else if (this.tutorial.step === 1) {
      // Step 1 completes when a parcel begins transferring or delivering
      const moving = this.objects.some(
        (o) =>
          o.type === OBJECT_TYPES.WATER_PARCEL &&
          (o.transportState === 'transferring' || o.transportState === 'delivering')
      );
      if (moving || this.archimedesAssembly.transferCount > 0 || this.waterDeliveredCount > 0) {
        this.tutorial.step = 2;
      }
    } else if (this.tutorial.step === 2) {
      // Step 2 completes on first water delivery into an upper cistern
      if (this.waterDeliveredCount > 0) {
        this.tutorial.completed = true;
        this.tutorial.active = false;
      }
    }
  }

  _updateTransferObstacles(dt, input) {
    if (this.transferObstacles.length === 0) return;

    const mouse = input.getMousePos();
    const { lanternX, lanternY, beamAngle, beamSpread } = this.lighthouse;

    for (const obs of this.transferObstacles) {
      const distMouse = Math.hypot(mouse.x - obs.x, mouse.y - obs.y);
      obs.hovered = distMouse <= obs.radius + 6;

      if (obs.hovered && input.wasMouseClicked()) {
        obs.open = !obs.open;
        obs.openTimer = obs.open ? obs.recloseDuration : 0;
      }

      // Lighthouse Fresnel beam shining on a closed storm sluice opens it
      const angleToObs = Math.atan2(obs.y - lanternY, obs.x - lanternX);
      const diff = Math.abs(angleToObs - beamAngle);
      if (diff <= beamSpread * 0.55) {
        if (!obs.open) {
          obs.open = true;
          this._spawnWaterSplash(obs.x, obs.y, 6, true, 'SLUICE OPEN!');
        }
        obs.openTimer = obs.recloseDuration;
      }

      if (obs.open) {
        obs.openTimer -= dt;
        if (obs.openTimer <= 0) {
          obs.open = false;
        }
      }
    }
  }

  _updateWaterEffects(dt) {
    for (let i = this.waterEffects.length - 1; i >= 0; i--) {
      const fx = this.waterEffects[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        this.waterEffects.splice(i, 1);
        continue;
      }
      if (fx.kind === 'droplet') {
        fx.vy += 120 * dt;
        fx.x += fx.vx * dt;
        fx.y += fx.vy * dt;
      } else if (fx.kind === 'label') {
        fx.y -= 24 * dt;
      }
    }
  }
}
