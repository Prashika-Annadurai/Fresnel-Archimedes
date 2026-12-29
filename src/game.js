import { createInitialObjects, OBJECT_TYPES } from './objects.js';

/**
 * Core game state, coastal environment layout, and simulation logic.
 */

export const GAME_STATES = {
  START: 'start',
  PLAYING: 'playing',
};

export class Game {
  constructor({ width, height, assets }) {
    this.width = width;
    this.height = height;
    this.assets = assets;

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
        { id: 'cistern-west', x: 34, y: 246, width: 44, height: 64, fill: 0.78 },
        { id: 'cistern-east', x: 88, y: 256, width: 40, height: 54, fill: 0.62 },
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
      platforms: [
        {
          id: 'cistern-catwalk',
          label: 'Upper Cistern Catwalk',
          x: 24,
          y: 310,
          width: 116,
          height: 10,
          kind: 'timber',
        },
        {
          id: 'lighthouse-terrace',
          label: 'Headland Stone Terrace',
          x: 138,
          y: 392,
          width: 230,
          height: 12,
          kind: 'stone',
        },
        {
          id: 'lodge-watch-deck',
          label: 'Lodge Watch Deck',
          x: 262,
          y: 334,
          width: 82,
          height: 8,
          kind: 'timber',
        },
        {
          id: 'coastal-jetty',
          label: 'Coastal Timber Jetty',
          x: 360,
          y: 444,
          width: 170,
          height: 12,
          kind: 'timber',
        },
        {
          id: 'reef-shoal-pad',
          label: 'East Sea-Stack Platform',
          x: 828,
          y: 434,
          width: 88,
          height: 12,
          kind: 'stone',
        },
      ],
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

    // Start button bounds in canvas coordinates (1000x600)
    this.startButton = {
      x: width / 2 - 115,
      y: 332,
      width: 230,
      height: 54,
      hovered: false,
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

    // Update animated interactive objects (e.g., active Archimedes screw-pumps)
    for (const obj of this.objects) {
      if (obj.type === OBJECT_TYPES.ARCHIMEDES_SCREW && obj.active) {
        obj.rotation = (obj.rotation + dt * obj.pumpRate * 2.4) % (Math.PI * 2);
      }
    }

    if (this.state === GAME_STATES.START) {
      this._updateStartScreen(dt, input);
    } else if (this.state === GAME_STATES.PLAYING) {
      this._updatePlaying(dt, input);
    }
  }

  _updateStartScreen(dt, input) {
    this.lighthouse.beamAngle = Math.sin(this.time * this.lighthouse.sweepSpeed) * 0.34 + 0.08;

    const mouse = input.getMousePos();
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
      this.state = GAME_STATES.PLAYING;
    }
  }

  _updatePlaying(dt, input) {
    if (input.wasKeyPressed('Escape')) {
      this.state = GAME_STATES.START;
      return;
    }

    const mouse = input.getMousePos();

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
        hoveredObject.active = !hoveredObject.active;
        this.selectedObject = hoveredObject;
        this.selectedSlot = null;
      } else if (hoveredSlot) {
        this.selectedSlot = hoveredSlot.id === this.selectedSlot?.id ? null : hoveredSlot;
        for (const obj of this.objects) {
          obj.selected = false;
        }
        this.selectedObject = null;
      }
    }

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
}
