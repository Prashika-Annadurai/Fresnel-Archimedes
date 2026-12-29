import { GAME_STATES } from './game.js';
import { OBJECT_TYPES } from './objects.js';

/**
 * Renders the 1000x600 coastal lighthouse environment, platforms, lodges,
 * upper cisterns, placement slots, and UI overlays.
 */
export class Renderer {
  constructor(ctx, { width, height, assets }) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;
    this.palette = assets.getPalette();
  }

  render(game) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    this._drawSky(game);
    this._drawClouds(game);
    this._drawOcean(game);
    this._drawDistantShip(game);
    this._drawSeaStack(game);
    this._drawBeam(game);
    this._drawCliffs(game);
    this._drawUpperCisterns(game);
    this._drawPlatforms(game);
    this._drawLodges(game);
    this._drawLighthouse(game);
    this._drawShorelineFoam(game);
    this._drawPlacementSlots(game);
    this._drawArchimedesAssembly(game);
    this._drawTransferObstacles(game);
    this._drawWaterTransportPaths(game);
    this._drawGameObjects(game);
    this._drawWaterEffects(game);
    this._drawSeaFogBands(game);
    this._drawWindEffects(game);

    if (game.state === GAME_STATES.START) {
      this._drawStartScreen(game);
    } else if (game.state === GAME_STATES.LEVEL_INTRO) {
      this._drawLevelIntro(game);
    } else if (game.state === GAME_STATES.VICTORY) {
      this._drawVictoryScreen(game);
    } else if (game.state === GAME_STATES.FAILED) {
      this._drawFailedScreen(game);
    } else if (game.state === GAME_STATES.PAUSED) {
      this._drawPlayingHud(game);
      this._drawCisternProgressPanel(game);
      this._drawPauseMenu(game);
    } else {
      this._drawPlayingHud(game);
      this._drawCisternProgressPanel(game);
      this._drawInteractiveTutorial(game);
      this._drawPauseButton(game);
    }

    this._drawSoundControl(game);
    this._drawTransitionOverlay(game);
  }

  _drawSky(game) {
    const ctx = this.ctx;
    const p = this.palette;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, game.horizonY);
    skyGrad.addColorStop(0, p.skyTop);
    skyGrad.addColorStop(0.58, p.skyMid);
    skyGrad.addColorStop(1, p.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, game.horizonY);

    // Subtle atmospheric horizon band
    const hGlow = ctx.createLinearGradient(0, game.horizonY - 70, 0, game.horizonY);
    hGlow.addColorStop(0, 'rgba(69, 132, 178, 0)');
    hGlow.addColorStop(1, p.horizonGlow);
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, game.horizonY - 70, this.width, 70);

    // Twinkling stars
    for (const star of game.stars) {
      const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(game.time * 1.8 + star.phase));
      ctx.fillStyle = `rgba(231, 241, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moon & halo
    const moonX = 820;
    const moonY = 96;
    const halo = ctx.createRadialGradient(moonX, moonY, 12, moonX, moonY, 96);
    halo.addColorStop(0, p.moonGlow);
    halo.addColorStop(1, 'rgba(225, 238, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 96, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.moonCore;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 23, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawClouds(game) {
    const ctx = this.ctx;
    ctx.fillStyle = this.palette.cloud;

    for (const cloud of game.clouds) {
      ctx.save();
      ctx.translate(cloud.x, cloud.y);
      ctx.scale(cloud.scale, cloud.scale);
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.arc(28, -8, 34, 0, Math.PI * 2);
      ctx.arc(62, -2, 26, 0, Math.PI * 2);
      ctx.arc(32, 10, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }


  _drawOcean(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const top = game.horizonY;

    const seaGrad = ctx.createLinearGradient(0, top, 0, this.height);
    seaGrad.addColorStop(0, p.seaSurface);
    seaGrad.addColorStop(0.42, p.seaMid);
    seaGrad.addColorStop(1, p.seaDeep);
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, top, this.width, this.height - top);

    // Moon shimmer on the water
    const shimmerGrad = ctx.createLinearGradient(820, top, 820, this.height);
    shimmerGrad.addColorStop(0, 'rgba(237, 244, 255, 0.16)');
    shimmerGrad.addColorStop(1, 'rgba(237, 244, 255, 0)');
    ctx.fillStyle = shimmerGrad;
    ctx.fillRect(790, top, 60, this.height - top);

    // Layered animated ocean swells
    const layers = [
      { y: top + 18, amp: 3.5, freq: 0.02, speed: 1.0, color: 'rgba(24, 78, 120, 0.5)' },
      { y: top + 54, amp: 5, freq: 0.015, speed: -0.9, color: 'rgba(15, 57, 92, 0.62)' },
      { y: top + 102, amp: 6.5, freq: 0.012, speed: 1.35, color: 'rgba(10, 40, 68, 0.72)' },
      { y: top + 154, amp: 8, freq: 0.01, speed: -1.15, color: 'rgba(7, 27, 47, 0.85)' },
    ];

    for (const layer of layers) {
      ctx.beginPath();
      ctx.moveTo(0, this.height);
      for (let x = 0; x <= this.width; x += 20) {
        const y = layer.y + Math.sin(x * layer.freq + game.time * layer.speed) * layer.amp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(this.width, this.height);
      ctx.closePath();
      ctx.fillStyle = layer.color;
      ctx.fill();

      ctx.beginPath();
      for (let x = 0; x <= this.width; x += 20) {
        const y = layer.y + Math.sin(x * layer.freq + game.time * layer.speed) * layer.amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = p.seaFoam;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  _drawDistantShip(game) {
    const ctx = this.ctx;
    const bob = Math.sin(game.time * 1.8) * 2.5;
    const x = game.ship.x;
    const y = game.ship.baseY + bob;

    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#0d1a29';

    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(26, 0);
    ctx.lineTo(18, 9);
    ctx.lineTo(-20, 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillRect(-6, -12, 12, 12);
    ctx.fillRect(-1, -24, 2, 14);

    ctx.fillStyle = '#ffd670';
    ctx.beginPath();
    ctx.arc(0, -25, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawSeaStack(game) {
    const ctx = this.ctx;
    const p = this.palette;

    // Rocky sea stack on the right side supporting the Reef Beacon Shoal
    ctx.fillStyle = p.cliffDark;
    ctx.beginPath();
    ctx.moveTo(806, 512);
    ctx.lineTo(824, 446);
    ctx.lineTo(840, 434);
    ctx.lineTo(908, 434);
    ctx.lineTo(930, 466);
    ctx.lineTo(954, 516);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.cliffMid;
    ctx.beginPath();
    ctx.moveTo(828, 446);
    ctx.lineTo(842, 436);
    ctx.lineTo(898, 436);
    ctx.lineTo(914, 488);
    ctx.lineTo(848, 502);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.cliffMoss;
    ctx.fillRect(838, 432, 66, 5);
  }

  _drawBeam(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const { lanternX, lanternY, beamAngle, beamSpread, beamLength } = game.lighthouse;

    const a1 = beamAngle - beamSpread * 0.5;
    const a2 = beamAngle + beamSpread * 0.5;
    const endX = lanternX + Math.cos(beamAngle) * beamLength;
    const endY = lanternY + Math.sin(beamAngle) * beamLength;

    const grad = ctx.createLinearGradient(lanternX, lanternY, endX, endY);
    grad.addColorStop(0, p.beamCore);
    grad.addColorStop(0.55, p.beamMid);
    grad.addColorStop(1, p.beamEdge);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(lanternX, lanternY);
    ctx.lineTo(
      lanternX + Math.cos(a1) * beamLength,
      lanternY + Math.sin(a1) * beamLength
    );
    ctx.lineTo(
      lanternX + Math.cos(a2) * beamLength,
      lanternY + Math.sin(a2) * beamLength
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawCliffs() {
    const ctx = this.ctx;
    const p = this.palette;

    // Upper western bluff (supports cisterns) + main headland + lower rocky shelf
    ctx.fillStyle = p.cliffDark;
    ctx.beginPath();
    ctx.moveTo(0, 310);
    ctx.lineTo(138, 310);
    ctx.lineTo(156, 392);
    ctx.lineTo(366, 392);
    ctx.lineTo(384, 444);
    ctx.lineTo(432, 466);
    ctx.lineTo(465, 534);
    ctx.lineTo(482, this.height);
    ctx.lineTo(0, this.height);
    ctx.closePath();
    ctx.fill();

    // Mid-tone rock strata
    ctx.fillStyle = p.cliffMid;
    ctx.beginPath();
    ctx.moveTo(0, 326);
    ctx.lineTo(126, 326);
    ctx.lineTo(148, 404);
    ctx.lineTo(352, 404);
    ctx.lineTo(395, 486);
    ctx.lineTo(255, 540);
    ctx.lineTo(0, 520);
    ctx.closePath();
    ctx.fill();

    // Lit granite facets
    ctx.fillStyle = p.cliffLight;
    ctx.beginPath();
    ctx.moveTo(14, 336);
    ctx.lineTo(122, 336);
    ctx.lineTo(132, 396);
    ctx.lineTo(340, 406);
    ctx.lineTo(306, 442);
    ctx.lineTo(128, 440);
    ctx.lineTo(28, 386);
    ctx.closePath();
    ctx.fill();

    // Subtle cliff rim highlights & coastal grass/moss trim
    ctx.fillStyle = p.cliffMoss;
    ctx.fillRect(0, 306, 138, 6);
    ctx.fillRect(150, 388, 214, 6);

    ctx.fillStyle = p.cliffMossHighlight;
    ctx.fillRect(10, 306, 95, 3);
    ctx.fillRect(160, 388, 175, 3);
  }

  _drawUpperCisterns(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const cisterns = game.environment.cisterns;

    // Connecting pipework from upper cisterns down to lighthouse terrace
    ctx.strokeStyle = p.pipeMetal;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(56, 308);
    ctx.lineTo(56, 322);
    ctx.lineTo(144, 322);
    ctx.lineTo(144, 388);
    ctx.lineTo(172, 388);
    ctx.stroke();

    // Pipe joints
    ctx.fillStyle = p.cisternBand;
    ctx.fillRect(139, 344, 10, 5);
    ctx.fillRect(139, 368, 10, 5);

    // Upper balance pipe connecting West and East cisterns
    ctx.strokeStyle = p.pipeMetal;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(78, 286);
    ctx.lineTo(88, 286);
    ctx.stroke();

    for (const c of cisterns) {
      // Timber support legs under each cistern
      ctx.fillStyle = p.timberDark;
      ctx.fillRect(c.x + 4, c.y + c.height - 6, 5, 10);
      ctx.fillRect(c.x + c.width - 9, c.y + c.height - 6, 5, 10);

      // Tank body
      ctx.fillStyle = p.cisternBody;
      this._roundRect(ctx, c.x, c.y, c.width, c.height, 6);
      ctx.fill();

      // Left highlight & right shading for cylindrical depth
      ctx.fillStyle = p.cisternHighlight;
      ctx.fillRect(c.x + 5, c.y + 4, 8, c.height - 8);
      ctx.fillStyle = p.cisternShade;
      ctx.fillRect(c.x + c.width - 10, c.y + 4, 7, c.height - 8);

      // Riveted iron bands
      ctx.fillStyle = p.cisternBand;
      ctx.fillRect(c.x - 1, c.y + 12, c.width + 2, 4);
      ctx.fillRect(c.x - 1, c.y + c.height - 16, c.width + 2, 4);

      // Cap dome
      ctx.fillStyle = p.cisternHighlight;
      ctx.beginPath();
      ctx.ellipse(c.x + c.width / 2, c.y + 2, c.width / 2, 5, 0, Math.PI, 0);
      ctx.fill();

      // Graduated water-level sight glass on front
      const glassW = 10;
      const glassX = c.x + c.width / 2 - glassW / 2;
      const glassY = c.y + 16;
      const glassH = c.height - 30;
      ctx.fillStyle = '#0b1824';
      ctx.fillRect(glassX, glassY, glassW, glassH);

      const fillRatio = c.displayFill ?? c.fill;
      const waterH = Math.max(2, glassH * fillRatio);
      const waterTop = glassY + glassH - waterH;
      ctx.fillStyle = c.flashTimer > 0 ? p.parcelWaterLight : p.cisternWater;
      ctx.fillRect(glassX + 1, waterTop, glassW - 2, waterH);

      // Bright water meniscus line
      ctx.fillStyle = p.prismCore;
      ctx.fillRect(glassX + 1, waterTop, glassW - 2, 1.5);

      // Sight-glass tick marks (25%, 50%, 75%)
      ctx.fillStyle = 'rgba(231, 241, 255, 0.45)';
      for (const frac of [0.25, 0.5, 0.75]) {
        const ty = glassY + glassH * (1 - frac);
        ctx.fillRect(glassX + 1, ty, 3, 1);
      }

      // Percentage readout badge above each cistern
      const pct = Math.round((c.fill ?? 0) * 100);
      const badgeText = pct >= 100 ? 'FULL' : `${pct}%`;
      ctx.save();
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = pct >= 100 ? p.uiAccent : p.uiText;
      ctx.fillText(badgeText, c.x + c.width / 2, c.y - 7);
      ctx.restore();

      if (c.flashTimer > 0) {
        const pulse = Math.min(1, c.flashTimer);
        ctx.save();
        ctx.strokeStyle = `rgba(124, 224, 255, ${(0.85 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        this._roundRect(ctx, c.x - 1, c.y - 1, c.width + 2, c.height + 2, 7);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Small brass valve wheel on the west cistern pipe
    ctx.strokeStyle = p.uiAccent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(118, 322, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  _drawPlatforms(game) {
    const ctx = this.ctx;
    const p = this.palette;

    // Timber pilings for the coastal jetty (drawn behind deck)
    const jetty = game.environment.platforms.find((pl) => pl.id === 'coastal-jetty');
    if (jetty) {
      const pilings = [jetty.x + 18, jetty.x + 68, jetty.x + 116, jetty.x + jetty.width - 14];
      for (const px of pilings) {
        ctx.fillStyle = p.timberDark;
        ctx.fillRect(px - 4, jetty.y + 6, 8, 66);
        ctx.fillStyle = p.timber;
        ctx.fillRect(px - 3, jetty.y + 6, 3, 66);
      }
    }

    // Coastal rock pillar under extended Mid-Cliff Pump Ledge
    const midLedge = game.environment.platforms.find((pl) => pl.id === 'mid-cliff-ledge');
    if (midLedge) {
      ctx.fillStyle = p.cliffDark;
      ctx.beginPath();
      ctx.moveTo(midLedge.x + 8, midLedge.y + 8);
      ctx.lineTo(midLedge.x + midLedge.width - 8, midLedge.y + 8);
      ctx.lineTo(midLedge.x + midLedge.width + 6, 524);
      ctx.lineTo(midLedge.x - 10, 524);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = p.cliffMid;
      ctx.beginPath();
      ctx.moveTo(midLedge.x + 16, midLedge.y + 10);
      ctx.lineTo(midLedge.x + midLedge.width - 20, midLedge.y + 10);
      ctx.lineTo(midLedge.x + midLedge.width - 10, 514);
      ctx.lineTo(midLedge.x + 10, 518);
      ctx.closePath();
      ctx.fill();
    }

    // Timber pilings under extended Reef Sluice Platform
    const outcrop = game.environment.platforms.find((pl) => pl.id === 'beacon-outcrop');
    if (outcrop) {
      for (const px of [outcrop.x + 16, outcrop.x + outcrop.width - 16]) {
        ctx.fillStyle = p.timberDark;
        ctx.fillRect(px - 4, outcrop.y + 6, 8, 86);
        ctx.fillStyle = p.timber;
        ctx.fillRect(px - 3, outcrop.y + 6, 3, 86);
      }
    }

    // Timber trestle supports under Level 3 Upper Aqueduct Deck
    const aqueductDeck = game.environment.platforms.find((pl) => pl.id === 'upper-aqueduct-deck');
    if (aqueductDeck) {
      for (const px of [aqueductDeck.x + 16, aqueductDeck.x + aqueductDeck.width - 16]) {
        ctx.fillStyle = p.timberDark;
        ctx.fillRect(px - 4, aqueductDeck.y + 6, 8, 92);
        ctx.fillStyle = p.timber;
        ctx.fillRect(px - 3, aqueductDeck.y + 6, 3, 92);
      }
      // Diagonal cross-brace
      ctx.strokeStyle = p.timberDark;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(aqueductDeck.x + 16, aqueductDeck.y + 12);
      ctx.lineTo(aqueductDeck.x + aqueductDeck.width - 16, aqueductDeck.y + 72);
      ctx.moveTo(aqueductDeck.x + aqueductDeck.width - 16, aqueductDeck.y + 12);
      ctx.lineTo(aqueductDeck.x + 16, aqueductDeck.y + 72);
      ctx.stroke();
    }

    for (const plat of game.environment.platforms) {
      if (plat.kind === 'timber') {
        ctx.fillStyle = p.timber;
        this._roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 3);
        ctx.fill();

        ctx.fillStyle = p.timberLight;
        ctx.fillRect(plat.x + 2, plat.y, plat.width - 4, 3);

        // Plank seams
        ctx.fillStyle = p.timberDark;
        for (let sx = plat.x + 16; sx < plat.x + plat.width - 8; sx += 18) {
          ctx.fillRect(sx, plat.y + 1, 1.5, plat.height - 2);
        }
      } else {
        ctx.fillStyle = p.cliffRim;
        this._roundRect(ctx, plat.x, plat.y, plat.width, plat.height, 3);
        ctx.fill();
        ctx.fillStyle = p.cliffLight;
        ctx.fillRect(plat.x + 2, plat.y + 4, plat.width - 4, plat.height - 5);
      }

      // Guardrails on safe edges vs. hazard trim on unguarded dangerous ledges
      if (plat.guardedLeft) {
        ctx.fillStyle = p.timberDark;
        ctx.fillRect(plat.x + 2, plat.y - 12, 3, 12);
        ctx.fillStyle = p.timberLight;
        ctx.fillRect(plat.x + 2, plat.y - 10, 14, 2.5);
      } else {
        ctx.fillStyle = 'rgba(220, 82, 65, 0.85)';
        ctx.fillRect(plat.x, plat.y, 7, 3);
      }

      if (plat.guardedRight) {
        ctx.fillStyle = p.timberDark;
        ctx.fillRect(plat.x + plat.width - 5, plat.y - 12, 3, 12);
        ctx.fillStyle = p.timberLight;
        ctx.fillRect(plat.x + plat.width - 16, plat.y - 10, 14, 2.5);
      } else {
        ctx.fillStyle = 'rgba(220, 82, 65, 0.85)';
        ctx.fillRect(plat.x + plat.width - 7, plat.y, 7, 3);
      }
    }
  }

  _drawLodges(game) {
    const ctx = this.ctx;
    const p = this.palette;

    for (const lodge of game.environment.lodges) {
      const { x, y, width, height, chimneyX, chimneyY } = lodge;

      // Chimney & rising smoke puffs
      ctx.fillStyle = p.cliffMid;
      ctx.fillRect(chimneyX - 5, chimneyY, 10, y - chimneyY + 6);

      for (const puff of game.smokePuffs) {
        const cycle = (game.time * 0.22 + puff.offset) % 1;
        const px = chimneyX + Math.sin(cycle * 5 + puff.offset * 6) * 8 + cycle * 14;
        const py = chimneyY - 6 - cycle * 44;
        const radius = 3 + cycle * 8;
        const alpha = (1 - cycle) * 0.22;
        ctx.fillStyle = `rgba(205, 222, 240, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lodge walls
      ctx.fillStyle = p.lodgeWall;
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = p.lodgeWallShade;
      ctx.fillRect(x + width - 16, y, 16, height);

      // Timber framing trim
      ctx.fillStyle = p.timberDark;
      ctx.fillRect(x, y, 4, height);
      ctx.fillRect(x + width - 4, y, 4, height);
      ctx.fillRect(x, y + height - 5, width, 5);

      // Pitched slate roof
      ctx.fillStyle = p.lodgeRoof;
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 2);
      ctx.lineTo(x + width / 2, y - 20);
      ctx.lineTo(x + width + 8, y + 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = p.lodgeRoofEdge;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Door & warm glowing windows
      const doorW = 14;
      const doorH = 24;
      ctx.fillStyle = p.timber;
      ctx.fillRect(x + 14, y + height - doorH, doorW, doorH);

      const winPositions =
        width > 80 ? [x + 38, x + 64] : [x + 38];
      for (const wx of winPositions) {
        const wy = y + 16;
        const glow = ctx.createRadialGradient(wx + 7, wy + 7, 2, wx + 7, wy + 7, 22);
        glow.addColorStop(0, p.windowGlow);
        glow.addColorStop(1, 'rgba(255, 207, 112, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(wx + 7, wy + 7, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.windowWarm;
        ctx.fillRect(wx, wy, 14, 14);
        ctx.strokeStyle = p.timberDark;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(wx, wy, 14, 14);
      }
    }
  }

  _drawLighthouse(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const { baseX, baseY, lanternX, lanternY } = game.lighthouse;

    // Stone plinth foundation
    ctx.fillStyle = p.cliffRim;
    ctx.fillRect(baseX - 38, baseY - 14, 76, 14);
    ctx.fillStyle = p.cliffLight;
    ctx.fillRect(baseX - 36, baseY - 12, 72, 4);

    // Tapered tower body in alternating cream & terracotta bands
    const towerTopY = lanternY + 26;
    const towerHeight = baseY - 14 - towerTopY;
    const bottomHalfW = 30;
    const topHalfW = 19;
    const bands = 5;

    for (let i = 0; i < bands; i++) {
      const t0 = i / bands;
      const t1 = (i + 1) / bands;
      const y0 = towerTopY + towerHeight * t0;
      const y1 = towerTopY + towerHeight * t1;
      const w0 = topHalfW + (bottomHalfW - topHalfW) * t0;
      const w1 = topHalfW + (bottomHalfW - topHalfW) * t1;

      ctx.fillStyle = i % 2 === 0 ? p.towerLight : p.towerStripe;
      ctx.beginPath();
      ctx.moveTo(baseX - w0, y0);
      ctx.lineTo(baseX + w0, y0);
      ctx.lineTo(baseX + w1, y1);
      ctx.lineTo(baseX - w1, y1);
      ctx.closePath();
      ctx.fill();
    }

    // Cylindrical right-side shading
    ctx.fillStyle = p.towerShadow;
    ctx.beginPath();
    ctx.moveTo(baseX + 3, towerTopY);
    ctx.lineTo(baseX + topHalfW, towerTopY);
    ctx.lineTo(baseX + bottomHalfW, baseY - 14);
    ctx.lineTo(baseX + 6, baseY - 14);
    ctx.closePath();
    ctx.fill();

    // Spiral staircase windows & arched entrance door
    ctx.fillStyle = p.windowWarm;
    ctx.fillRect(baseX - 4, towerTopY + 34, 7, 11);
    ctx.fillRect(baseX + 4, towerTopY + 86, 7, 11);
    ctx.fillRect(baseX - 8, towerTopY + 136, 7, 11);

    ctx.fillStyle = p.timberDark;
    ctx.beginPath();
    ctx.arc(baseX, baseY - 30, 8, Math.PI, 0);
    ctx.lineTo(baseX + 8, baseY - 14);
    ctx.lineTo(baseX - 8, baseY - 14);
    ctx.closePath();
    ctx.fill();

    // Gallery deck & railing
    ctx.fillStyle = p.lanternMetal;
    ctx.fillRect(baseX - 27, towerTopY - 6, 54, 7);
    ctx.strokeStyle = p.lanternMetalLight;
    ctx.lineWidth = 2;
    ctx.strokeRect(baseX - 25, towerTopY - 14, 50, 8);

    // Lantern glass housing
    ctx.fillStyle = 'rgba(255, 232, 160, 0.25)';
    ctx.fillRect(lanternX - 15, lanternY - 12, 30, 28);
    ctx.strokeStyle = p.lanternMetal;
    ctx.lineWidth = 2;
    ctx.strokeRect(lanternX - 15, lanternY - 12, 30, 28);

    // Fresnel lens core glow
    const lampGlow = ctx.createRadialGradient(lanternX, lanternY, 2, lanternX, lanternY, 34);
    lampGlow.addColorStop(0, '#ffffff');
    lampGlow.addColorStop(0.35, p.lampGlow);
    lampGlow.addColorStop(1, 'rgba(255, 230, 153, 0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Patinated copper dome & lightning finial
    ctx.fillStyle = p.copperDome;
    ctx.beginPath();
    ctx.arc(lanternX, lanternY - 12, 17, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.copperHighlight;
    ctx.beginPath();
    ctx.arc(lanternX - 4, lanternY - 14, 10, Math.PI, Math.PI * 1.55);
    ctx.strokeStyle = p.copperHighlight;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = p.lanternMetal;
    ctx.fillRect(lanternX - 1.5, lanternY - 37, 3, 10);
  }

  _drawShorelineFoam(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const pulse = 0.65 + 0.35 * Math.sin(game.time * 2.4);

    ctx.save();
    ctx.strokeStyle = p.splashFoam;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = pulse;

    // Foam around cliff base
    ctx.beginPath();
    ctx.moveTo(395, 514);
    ctx.quadraticCurveTo(432, 506 + Math.sin(game.time * 2) * 3, 472, 518);
    ctx.stroke();

    // Foam around east sea-stack
    ctx.beginPath();
    ctx.moveTo(800, 512);
    ctx.quadraticCurveTo(880, 504 + Math.cos(game.time * 2.2) * 3, 958, 514);
    ctx.stroke();
    ctx.restore();
  }

  _drawPlacementSlots(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const isPlaying = game.state === GAME_STATES.PLAYING;

    for (const slot of game.placementSlots) {
      const isSelected = game.selectedSlot?.id === slot.id;
      const active = isPlaying && (slot.hovered || isSelected);

      // Base mounting plate visible on platforms/lodges/cisterns
      ctx.save();
      ctx.fillStyle = active ? p.slotHover : p.slotIdle;
      ctx.strokeStyle = active ? p.uiAccent : p.slotBorder;
      ctx.lineWidth = active ? 2 : 1.2;

      const rx = slot.x - slot.width / 2;
      const ry = slot.y - 6;
      this._roundRect(ctx, rx, ry, slot.width, 6, 2);
      ctx.fill();
      ctx.stroke();

      // Subtle anchor marker above slot when in active play mode
      if (isPlaying) {
        const pulse = 0.45 + 0.35 * Math.sin(game.time * 3 + slot.x * 0.02);
        ctx.strokeStyle = active ? p.uiAccent : `rgba(186, 224, 255, ${pulse.toFixed(2)})`;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(rx + 2, ry - 18, slot.width - 4, 15);
        ctx.setLineDash([]);

        if (active) {
          ctx.font = '600 11px system-ui, sans-serif';
          ctx.textAlign = 'center';
          const labelW = ctx.measureText(slot.label).width + 16;
          const labelX = Math.max(8, Math.min(this.width - labelW - 8, slot.x - labelW / 2));
          const labelY = ry - 44;

          ctx.fillStyle = p.uiPanel;
          ctx.strokeStyle = p.uiAccent;
          ctx.lineWidth = 1;
          this._roundRect(ctx, labelX, labelY, labelW, 22, 5);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = p.uiText;
          ctx.fillText(slot.label, labelX + labelW / 2, labelY + 15);
        }
      }

      ctx.restore();
    }
  }

  _drawArchimedesAssembly(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const screwsById = new Map(
      game.objects
        .filter((o) => o.type === OBJECT_TYPES.ARCHIMEDES_SCREW)
        .map((s) => [s.id, s])
    );
    const flash = game.archimedesAssembly.transferFlash;

    for (const link of game.archimedesAssembly.links) {
      const fromScrew = screwsById.get(link.from);
      const toScrew = screwsById.get(link.to);
      if (!fromScrew || !toScrew) continue;

      const { p0, p1, p2 } = game.getAssemblyConduitPoints(fromScrew, toScrew);
      const isFlowing =
        game.archimedesAssembly.activeTransfer ||
        Math.abs(fromScrew.angularVelocity) > 0.25 ||
        Math.abs(toScrew.angularVelocity) > 0.25;

      ctx.save();
      ctx.strokeStyle = p.pipeMetal;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
      ctx.stroke();

      ctx.strokeStyle = flash > 0 ? 'rgba(124, 224, 255, 0.72)' : 'rgba(15, 36, 56, 0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
      ctx.stroke();

      if (isFlowing) {
        ctx.strokeStyle =
          game.archimedesAssembly.activeTransfer || flash > 0
            ? p.parcelWaterLight
            : 'rgba(56, 152, 201, 0.78)';
        ctx.lineWidth = game.archimedesAssembly.activeTransfer ? 3.2 : 2.2;
        ctx.setLineDash([8, 10]);
        ctx.lineDashOffset = game.archimedesAssembly.conduitFlow;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      for (const pt of [p0, p2]) {
        ctx.fillStyle = flash > 0 ? p.uiAccent : p.brass;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.brassDark;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw mechanical gear-coupling drive belts between interconnected nodes
    for (const gear of game.archimedesAssembly.gearCouplings) {
      const screwA = screwsById.get(gear.a);
      const screwB = screwsById.get(gear.b);
      if (!screwA || !screwB) continue;

      const ax = screwA.x;
      const ay = screwA.y - 18;
      const bx = screwB.x;
      const by = screwB.y - 18;
      const isInverse = gear.kind === 'inverse';

      ctx.save();
      ctx.strokeStyle = isInverse ? 'rgba(255, 145, 102, 0.55)' : 'rgba(245, 185, 66, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 5]);
      ctx.lineDashOffset = -game.time * 18;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small gear badge at midpoint
      const mx = (ax + bx) * 0.5;
      const my = (ay + by) * 0.5;
      ctx.fillStyle = p.uiPanel;
      ctx.strokeStyle = isInverse ? '#ff9166' : p.uiAccent;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isInverse ? '#ff9166' : p.uiAccent;
      ctx.fillText(isInverse ? '⇄' : '+', mx, my + 3.5);
      ctx.restore();
    }
  }

  _drawTransferObstacles(game) {
    if (!game.transferObstacles || game.transferObstacles.length === 0) return;
    const ctx = this.ctx;
    const p = this.palette;

    for (const obs of game.transferObstacles) {
      ctx.save();
      const pulse = 0.7 + 0.3 * Math.sin(game.time * 4);

      // Valve housing
      ctx.fillStyle = p.uiPanel;
      ctx.strokeStyle = obs.open ? p.prismCore : '#ff7b6b';
      ctx.lineWidth = obs.hovered ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (obs.open) {
        // Open countdown ring
        const frac = Math.max(0, obs.openTimer / obs.recloseDuration);
        ctx.strokeStyle = p.parcelWaterLight;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.radius - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.stroke();

        ctx.fillStyle = p.prismCore;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Closed storm sluice barrier X
        ctx.strokeStyle = `rgba(255, 123, 107, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 2.6;
        const d = obs.radius * 0.45;
        ctx.beginPath();
        ctx.moveTo(obs.x - d, obs.y - d);
        ctx.lineTo(obs.x + d, obs.y + d);
        ctx.moveTo(obs.x + d, obs.y - d);
        ctx.lineTo(obs.x - d, obs.y + d);
        ctx.stroke();
      }

      if (obs.hovered && game.state === GAME_STATES.PLAYING) {
        const label = obs.open
          ? `${obs.label} [OPEN]`
          : `${obs.label} [BLOCKED • Click or Beam]`;
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        const labelW = ctx.measureText(label).width + 16;
        const lx = Math.max(8, Math.min(this.width - labelW - 8, obs.x - labelW / 2));
        const ly = obs.y - obs.radius - 28;

        ctx.fillStyle = p.uiPanel;
        ctx.strokeStyle = obs.open ? p.prismCore : '#ff7b6b';
        ctx.lineWidth = 1;
        this._roundRect(ctx, lx, ly, labelW, 22, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = p.uiText;
        ctx.fillText(label, lx + labelW / 2, ly + 15);
      }

      ctx.restore();
    }
  }

  _drawWaterTransportPaths(game) {
    const ctx = this.ctx;
    const screwsById = new Map(
      game.objects
        .filter((o) => o.type === OBJECT_TYPES.ARCHIMEDES_SCREW)
        .map((s) => [s.id, s])
    );
    const cisternsById = new Map(
      game.environment.cisterns.map((c) => [c.id, c])
    );

    for (const obj of game.objects) {
      if (obj.type !== OBJECT_TYPES.WATER_PARCEL) continue;
      if (
        obj.transportState !== 'lifting' &&
        obj.transportState !== 'transferring' &&
        obj.transportState !== 'delivering'
      ) {
        continue;
      }

      const screw = screwsById.get(obj.screwId);
      const cistern = cisternsById.get(obj.targetCisternId);
      if (!screw || !cistern) continue;

      const { outletX, outletY } = game.getScrewEndpoints(screw);
      const endX = cistern.x + cistern.width / 2;
      const endY = cistern.y + 4;
      const ctrlX = (outletX + endX) * 0.5;
      const ctrlY = Math.min(outletY, endY) - 65;

      ctx.save();
      ctx.strokeStyle = obj.transportState === 'delivering'
        ? 'rgba(124, 224, 255, 0.55)'
        : 'rgba(124, 224, 255, 0.28)';
      ctx.lineWidth = obj.transportState === 'delivering' ? 2.5 : 1.5;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -game.time * 28;
      ctx.beginPath();
      ctx.moveTo(outletX, outletY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      const glow = ctx.createRadialGradient(obj.x, obj.y - 12, 2, obj.x, obj.y - 12, 24);
      glow.addColorStop(0, 'rgba(124, 224, 255, 0.42)');
      glow.addColorStop(1, 'rgba(46, 163, 220, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(obj.x, obj.y - 12, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawWaterEffects(game) {
    const ctx = this.ctx;

    for (const fx of game.waterEffects) {
      const alpha = Math.max(0, fx.life / fx.maxLife);
      ctx.save();

      if (fx.kind === 'droplet') {
        ctx.fillStyle = `rgba(124, 224, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (fx.kind === 'ripple') {
        const progress = 1 - alpha;
        const rx = 8 + progress * 24;
        const ry = 3 + progress * 8;
        ctx.strokeStyle = `rgba(168, 242, 255, ${(alpha * 0.85).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(fx.x, fx.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.kind === 'label') {
        ctx.font = '700 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(168, 242, 255, ${alpha.toFixed(2)})`;
        ctx.fillText(fx.text, fx.x, fx.y);
      }

      ctx.restore();
    }
  }

  _drawSeaFogBands(game) {
    const ctx = this.ctx;
    const p = this.palette;

    for (const band of game.fogBands) {
      const { x, y, width, height, phase } = band;
      const cy = y + height * 0.5;
      const shimmer = 0.75 + 0.25 * Math.sin(game.time * 2.1 + phase);

      ctx.save();
      // Feathered horizontal sea-fog body
      const fogGrad = ctx.createLinearGradient(x, y, x + width, y);
      fogGrad.addColorStop(0, 'rgba(170, 212, 238, 0)');
      fogGrad.addColorStop(0.22, `rgba(170, 212, 238, ${(0.18 * shimmer).toFixed(2)})`);
      fogGrad.addColorStop(0.5, `rgba(195, 232, 252, ${(0.24 * shimmer).toFixed(2)})`);
      fogGrad.addColorStop(0.78, `rgba(170, 212, 238, ${(0.18 * shimmer).toFixed(2)})`);
      fogGrad.addColorStop(1, 'rgba(170, 212, 238, 0)');

      ctx.fillStyle = fogGrad;
      ctx.beginPath();
      ctx.ellipse(x + width * 0.5, cy, width * 0.5, height * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated prismatic refraction ribbons inside the fog band
      for (let r = 0; r < 3; r++) {
        const ry = y + height * (0.28 + r * 0.22);
        const wave = Math.sin(game.time * 2.5 + phase + r * 1.4) * 4;
        ctx.strokeStyle =
          r === 1
            ? `rgba(168, 242, 255, ${(0.28 * shimmer).toFixed(2)})`
            : `rgba(255, 232, 175, ${(0.18 * shimmer).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 28, ry);
        ctx.quadraticCurveTo(x + width * 0.5, ry + wave, x + width - 28, ry - wave * 0.5);
        ctx.stroke();
      }

      // Extra soft light scatter when fog band drifts across the lighthouse tower
      const lhX = game.lighthouse.baseX;
      if (x < lhX + 45 && x + width > lhX - 45) {
        const scatter = ctx.createRadialGradient(lhX, cy, 4, lhX, cy, 54);
        scatter.addColorStop(0, `rgba(255, 236, 179, ${(0.18 * shimmer).toFixed(2)})`);
        scatter.addColorStop(1, 'rgba(255, 236, 179, 0)');
        ctx.fillStyle = scatter;
        ctx.beginPath();
        ctx.arc(lhX, cy, 54, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  _drawWindEffects(game) {
    const w = game.wind;
    if (w.strength < 2) return;

    const ctx = this.ctx;
    const intensity = Math.min(1, w.strength / w.maxStrength);

    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < w.streaks.length; i++) {
      const s = w.streaks[i];
      const alpha = (0.08 + (i % 3) * 0.06) * intensity;
      ctx.strokeStyle = `rgba(200, 232, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.2 + (i % 2) * 0.8;

      const endX = s.x + w.direction * s.length * (0.6 + 0.4 * intensity);
      const curveY = s.y + Math.sin(game.time * 4 + i) * 5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.quadraticCurveTo((s.x + endX) * 0.5, curveY, endX, s.y + (i % 2 === 0 ? 2 : -2));
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawGameObjects(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const isPlaying = game.state === GAME_STATES.PLAYING;

    for (const obj of game.objects) {
      if (obj.fallen && obj.respawnTimer > 0) continue;

      // Subtle contact shadow on the platform surface
      if (!obj.fallen) {
        ctx.save();
        ctx.fillStyle = 'rgba(4, 10, 20, 0.35)';
        ctx.beginPath();
        ctx.ellipse(obj.x, obj.y, obj.width * 0.45, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Important object highlight cues (tutorial targets, loose tokens in wind, idle pumps)
      if (isPlaying) {
        const isTutorialScrew =
          game.tutorial.active &&
          game.tutorial.step === 0 &&
          obj.type === OBJECT_TYPES.ARCHIMEDES_SCREW;
        const isTutorialParcel =
          game.tutorial.active &&
          game.tutorial.step === 1 &&
          obj.type === OBJECT_TYPES.WATER_PARCEL;
        const isLooseInWind =
          obj.type === OBJECT_TYPES.LIGHTWEIGHT_TOKEN &&
          !obj.active &&
          !obj.fallen &&
          game.wind.strength > 12;

        if (isTutorialScrew || isTutorialParcel || isLooseInWind) {
          const pulse = 0.55 + 0.45 * Math.sin(game.time * 5 + obj.x * 0.03);
          const ringColor = isLooseInWind
            ? `rgba(255, 145, 102, ${(0.8 * pulse).toFixed(2)})`
            : `rgba(255, 208, 107, ${(0.85 * pulse).toFixed(2)})`;
          ctx.save();
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(
            obj.x,
            obj.y - obj.height * 0.5,
            obj.width * 0.68 + pulse * 3,
            obj.height * 0.62 + pulse * 3,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();

          if (isTutorialScrew || isTutorialParcel) {
            const bobY = obj.y - obj.height - 10 - pulse * 4;
            ctx.fillStyle = p.uiAccentHover;
            ctx.beginPath();
            ctx.moveTo(obj.x, bobY + 6);
            ctx.lineTo(obj.x - 5, bobY);
            ctx.lineTo(obj.x + 5, bobY);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      }

      if (obj.type === OBJECT_TYPES.WATER_PARCEL) {
        this._drawWaterParcel(obj, game.time);
        if (obj.inFog) {
          ctx.save();
          ctx.strokeStyle = 'rgba(168, 242, 255, 0.72)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(obj.x, obj.y - obj.height / 2, obj.width * 0.65, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      } else if (obj.type === OBJECT_TYPES.LIGHTWEIGHT_TOKEN) {
        this._drawLightweightToken(obj, game.time);
      } else if (obj.type === OBJECT_TYPES.BEACON_PRISM) {
        this._drawBeaconPrism(obj, game.time);
      } else if (obj.type === OBJECT_TYPES.ARCHIMEDES_SCREW) {
        this._drawArchimedesScrew(obj, game.time);
      }

      // Interactive highlight & tooltip in playing mode
      if (isPlaying && (obj.hovered || obj.selected)) {
        ctx.save();
        ctx.strokeStyle = obj.selected ? p.uiAccent : p.prismCore;
        ctx.lineWidth = obj.selected ? 2 : 1.5;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(
          obj.x - obj.width / 2 - 4,
          obj.y - obj.height - 4,
          obj.width + 8,
          obj.height + 6
        );
        ctx.setLineDash([]);

        if (obj.hovered) {
          ctx.font = '600 11px system-ui, sans-serif';
          ctx.textAlign = 'center';
          let status = obj.active ? 'ON' : 'OFF';
          if (obj.type === OBJECT_TYPES.ARCHIMEDES_SCREW) {
            const speed = Math.abs(obj.angularVelocity);
            if (speed > 0.25) {
              status = obj.angularVelocity >= 0 ? 'FWD ↻' : 'REV ↺';
            } else {
              status = 'IDLE';
            }
          } else if (obj.type === OBJECT_TYPES.LIGHTWEIGHT_TOKEN) {
            status = obj.active ? 'ANCHORED' : 'LOOSE';
          } else if (obj.type === OBJECT_TYPES.WATER_PARCEL && obj.inFog) {
            status = 'REFRACTED';
          }
          const label = `${obj.label} [${status}]`;
          const labelW = ctx.measureText(label).width + 16;
          const labelX = Math.max(8, Math.min(this.width - labelW - 8, obj.x - labelW / 2));
          const labelY = obj.y - obj.height - 32;

          ctx.fillStyle = p.uiPanel;
          ctx.strokeStyle = p.uiAccent;
          ctx.lineWidth = 1;
          this._roundRect(ctx, labelX, labelY, labelW, 22, 5);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = p.uiText;
          ctx.fillText(label, labelX + labelW / 2, labelY + 15);
        }
        ctx.restore();
      }
    }
  }

  _drawWaterParcel(obj, time) {
    const ctx = this.ctx;
    const p = this.palette;
    const w = obj.width;
    const h = obj.height;
    const left = obj.x - w / 2;
    const top = obj.y - h;

    ctx.save();
    // Glass container body
    ctx.fillStyle = p.parcelGlass;
    this._roundRect(ctx, left, top + 4, w, h - 4, 4);
    ctx.fill();

    // Sloshing water inside
    const slosh = Math.sin(time * 2.6 + obj.phase) * 1.8;
    ctx.save();
    this._roundRect(ctx, left + 2, top + 6, w - 4, h - 8, 3);
    ctx.clip();

    ctx.fillStyle = p.parcelWater;
    ctx.beginPath();
    ctx.moveTo(left, obj.y);
    ctx.lineTo(left, top + 13 + slosh);
    ctx.quadraticCurveTo(obj.x, top + 11 - slosh, left + w, top + 13 - slosh);
    ctx.lineTo(left + w, obj.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p.parcelWaterLight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(left + 2, top + 13 + slosh);
    ctx.quadraticCurveTo(obj.x, top + 11 - slosh, left + w - 2, top + 13 - slosh);
    ctx.stroke();
    ctx.restore();

    // Brass frame & sealed cap
    ctx.strokeStyle = p.brass;
    ctx.lineWidth = 2;
    this._roundRect(ctx, left, top + 4, w, h - 4, 4);
    ctx.stroke();

    ctx.fillStyle = p.brassDark;
    ctx.fillRect(obj.x - 6, top, 12, 5);
    ctx.fillStyle = p.brassLight;
    ctx.fillRect(obj.x - 4, top + 1, 8, 2);
    ctx.restore();
  }

  _drawLightweightToken(obj, time) {
    const ctx = this.ctx;
    const p = this.palette;
    const hoverBob = obj.active ? Math.sin(time * 3.5 + obj.phase) * 2.2 - 2 : 0;
    const cx = obj.x;
    const cy = obj.y - obj.height / 2 + hoverBob;
    const r = obj.width / 2;

    ctx.save();
    if (obj.active) {
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, r + 9);
      glow.addColorStop(0, 'rgba(255, 216, 122, 0.45)');
      glow.addColorStop(1, 'rgba(255, 216, 122, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer brass coin/token rim
    ctx.fillStyle = p.brassDark;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.brass;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.fill();

    // Inner engraved ring & lightweight core
    ctx.strokeStyle = p.brassLight;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = p.brassLight;
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawBeaconPrism(obj, time) {
    const ctx = this.ctx;
    const p = this.palette;
    const cx = obj.x;
    const baseY = obj.y;

    ctx.save();
    // Brass gimbal pedestal
    ctx.fillStyle = p.brassDark;
    ctx.fillRect(cx - 10, baseY - 5, 20, 5);
    ctx.fillStyle = p.brass;
    ctx.fillRect(cx - 3, baseY - 12, 6, 8);

    const crystalCy = baseY - 23;

    // Refraction aura when active
    if (obj.active) {
      const pulse = 0.7 + 0.3 * Math.sin(time * 3 + obj.phase);
      const glow = ctx.createRadialGradient(cx, crystalCy, 2, cx, crystalCy, 24);
      glow.addColorStop(0, `rgba(168, 242, 255, ${(0.48 * pulse).toFixed(2)})`);
      glow.addColorStop(1, 'rgba(86, 199, 235, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, crystalCy, 24, 0, Math.PI * 2);
      ctx.fill();

      // Subtle refracted glint rays
      ctx.strokeStyle = `rgba(168, 242, 255, ${(0.45 * pulse).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, crystalCy);
      ctx.lineTo(cx + Math.cos(obj.refractionAngle) * 34, crystalCy + Math.sin(obj.refractionAngle) * 34);
      ctx.stroke();
    }

    // Faceted optical prism diamond
    ctx.fillStyle = p.prismEdge;
    ctx.beginPath();
    ctx.moveTo(cx, crystalCy - 14);
    ctx.lineTo(cx + 12, crystalCy);
    ctx.lineTo(cx, crystalCy + 12);
    ctx.lineTo(cx - 12, crystalCy);
    ctx.closePath();
    ctx.fill();

    // Inner bright facet
    ctx.fillStyle = p.prismCore;
    ctx.beginPath();
    ctx.moveTo(cx, crystalCy - 12);
    ctx.lineTo(cx + 6, crystalCy);
    ctx.lineTo(cx, crystalCy + 9);
    ctx.lineTo(cx - 4, crystalCy - 1);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, crystalCy - 14);
    ctx.lineTo(cx + 12, crystalCy);
    ctx.lineTo(cx, crystalCy + 12);
    ctx.lineTo(cx - 12, crystalCy);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  _drawArchimedesScrew(obj, time) {
    const ctx = this.ctx;
    const p = this.palette;
    const cx = obj.x;
    const baseY = obj.y;

    ctx.save();
    // Timber A-frame support cradle
    ctx.strokeStyle = p.timberDark;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 14, baseY);
    ctx.lineTo(cx - 6, baseY - 18);
    ctx.moveTo(cx + 14, baseY);
    ctx.lineTo(cx + 8, baseY - 26);
    ctx.stroke();

    // Angled Archimedes screw barrel
    ctx.save();
    ctx.translate(cx, baseY - 18);
    ctx.rotate(-0.48);

    // Outer cutaway trough
    ctx.fillStyle = p.cisternShade;
    this._roundRect(ctx, -20, -8, 40, 16, 4);
    ctx.fill();
    ctx.strokeStyle = p.cisternBand;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Central shaft
    ctx.fillStyle = p.pipeMetal;
    ctx.fillRect(-19, -2, 38, 4);

    // Animated helical screw flights (handles both positive and negative rotation)
    ctx.save();
    ctx.beginPath();
    ctx.rect(-18, -7, 36, 14);
    ctx.clip();

    const rawShift = (obj.rotation / (Math.PI * 2)) * 10;
    const phaseShift = ((rawShift % 10) + 10) % 10;
    ctx.strokeStyle = p.screwHighlight;
    ctx.lineWidth = 3;
    for (let sx = -26 + phaseShift; sx <= 24; sx += 10) {
      ctx.beginPath();
      ctx.moveTo(sx, -6);
      ctx.lineTo(sx + 5, 6);
      ctx.stroke();
    }

    // Water droplets inside trough moving in the current rotation direction
    const speed = Math.abs(obj.angularVelocity);
    if (obj.active || speed > 0.25) {
      const dir = obj.angularVelocity >= 0 ? 1 : -1;
      ctx.fillStyle = dir > 0 ? p.parcelWaterLight : '#ffb37a';
      for (let i = 0; i < 3; i++) {
        const rawT = obj.flowOffset + i * 0.333;
        const t = ((rawT % 1) + 1) % 1;
        const dx = -15 + t * 30;
        ctx.beginPath();
        ctx.arc(dx, 3, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Top flywheel with rotating spokes & crank handle
    ctx.fillStyle = p.brassDark;
    ctx.beginPath();
    ctx.arc(21, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.brass;
    ctx.beginPath();
    ctx.arc(21, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // Rotating cross-spokes for unmistakable spin visibility
    ctx.strokeStyle = p.brassLight;
    ctx.lineWidth = 1.6;
    for (let s = 0; s < 3; s++) {
      const a = obj.rotation + (s * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(21, 0);
      ctx.lineTo(21 + Math.cos(a) * 5, Math.sin(a) * 5);
      ctx.stroke();
    }

    const crankX = 21 + Math.cos(obj.rotation) * 7.5;
    const crankY = Math.sin(obj.rotation) * 7.5;
    ctx.strokeStyle = p.brassLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.lineTo(crankX, crankY);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(crankX, crankY, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Visible directional arc arrow around the flywheel when rotating or interacted with
    if (speed > 0.25 || obj.hovered || obj.selected) {
      const dir = (speed > 0.25 ? obj.angularVelocity : obj.direction) >= 0 ? 1 : -1;
      const arcColor = dir > 0 ? p.prismCore : '#ff9b6a';
      const arcRadius = 11;
      const startA = dir > 0 ? -Math.PI * 0.75 : Math.PI * 0.75;
      const endA = dir > 0 ? Math.PI * 0.2 : -Math.PI * 0.2;

      ctx.strokeStyle = arcColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(21, 0, arcRadius, startA, endA, dir < 0);
      ctx.stroke();

      // Arrowhead at endA
      const tipX = 21 + Math.cos(endA) * arcRadius;
      const tipY = Math.sin(endA) * arcRadius;
      const tangent = endA + (dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      ctx.fillStyle = arcColor;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(
        tipX - Math.cos(tangent - 0.5) * 5,
        tipY - Math.sin(tangent - 0.5) * 5
      );
      ctx.lineTo(
        tipX - Math.cos(tangent + 0.5) * 5,
        tipY - Math.sin(tangent + 0.5) * 5
      );
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  _drawStartScreen(game) {
    const ctx = this.ctx;
    const p = this.palette;

    ctx.fillStyle = 'rgba(4, 10, 20, 0.38)';
    ctx.fillRect(0, 0, this.width, this.height);

    const cardW = 490;
    const cardH = 304;
    const cardX = (this.width - cardW) / 2;
    const cardY = 140;

    ctx.save();
    ctx.fillStyle = p.uiPanel;
    ctx.strokeStyle = p.uiBorder;
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = p.uiAccent;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('COASTAL LIGHTHOUSE WATCH', this.width / 2, cardY + 42);

    ctx.fillStyle = p.uiText;
    ctx.font = '700 40px Georgia, "Times New Roman", serif';
    ctx.fillText('FRESNEL BEACON', this.width / 2, cardY + 90);

    ctx.fillStyle = p.uiMuted;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(
      'Select an unlocked watch level and fill the upper cisterns.',
      this.width / 2,
      cardY + 124
    );

    // 5-Level Selector Row
    for (const lBtn of game.levelSelectButtons) {
      const unlocked = lBtn.level <= game.unlockedLevel;
      const selected = lBtn.level === game.selectedStartLevel;

      ctx.fillStyle = !unlocked
        ? 'rgba(18, 30, 46, 0.7)'
        : selected
          ? p.uiAccent
          : lBtn.hovered
            ? 'rgba(245, 185, 66, 0.28)'
            : 'rgba(25, 48, 74, 0.85)';
      ctx.strokeStyle = !unlocked
        ? 'rgba(130, 165, 204, 0.2)'
        : selected || lBtn.hovered
          ? p.uiAccentHover
          : p.uiBorder;
      ctx.lineWidth = selected ? 2 : 1;
      this._roundRect(ctx, lBtn.x, lBtn.y, lBtn.width, lBtn.height, 7);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillStyle = !unlocked
        ? 'rgba(166, 189, 214, 0.4)'
        : selected
          ? '#091524'
          : p.uiText;
      const label = unlocked ? `${lBtn.level}` : `L${lBtn.level}`;
      ctx.fillText(label, lBtn.x + lBtn.width / 2, lBtn.y + (unlocked ? 23 : 19));

      if (!unlocked) {
        ctx.font = '9px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(166, 189, 214, 0.45)';
        ctx.fillText('LOCK', lBtn.x + lBtn.width / 2, lBtn.y + 30);
      }
    }

    const btn = game.startButton;
    ctx.fillStyle = btn.hovered ? p.uiAccentHover : p.uiAccent;
    this._roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 8);
    ctx.fill();

    ctx.fillStyle = '#091524';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(
      `START LEVEL ${game.selectedStartLevel}`,
      btn.x + btn.width / 2,
      btn.y + 30
    );

    ctx.fillStyle = p.uiMuted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(
      'Click a level or press SPACE / ENTER to begin',
      this.width / 2,
      cardY + 282
    );
    ctx.restore();
  }

  _drawLevelIntro(game) {
    const ctx = this.ctx;
    const p = this.palette;

    ctx.fillStyle = 'rgba(4, 10, 20, 0.48)';
    ctx.fillRect(0, 0, this.width, this.height);

    const cardW = 540;
    const cardH = 336;
    const cardX = (this.width - cardW) / 2;
    const cardY = 126;

    ctx.save();
    ctx.fillStyle = p.uiPanel;
    ctx.strokeStyle = p.uiBorder;
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = p.prismCore;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`LEVEL ${game.level.number} OF 5`, this.width / 2, cardY + 38);

    ctx.fillStyle = p.uiText;
    ctx.font = '700 34px Georgia, "Times New Roman", serif';
    ctx.fillText(game.level.title.toUpperCase(), this.width / 2, cardY + 78);

    // Wrapped level introduction text
    ctx.fillStyle = p.uiMuted;
    ctx.font = '14px system-ui, sans-serif';
    this._drawWrappedText(ctx, game.level.intro, this.width / 2, cardY + 110, cardW - 76, 19);

    // Highlighted Objective Box
    const objW = cardW - 76;
    const objX = cardX + 38;
    const objY = cardY + 154;
    ctx.fillStyle = 'rgba(13, 34, 61, 0.85)';
    ctx.strokeStyle = p.uiAccent;
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, objX, objY, objW, 34, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.uiAccent;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`OBJECTIVE: ${game.level.objectiveText}`, this.width / 2, objY + 22);

    // Level-specific tactical instruction
    if (game.level.levelTip) {
      ctx.fillStyle = p.prismCore;
      ctx.font = '600 12px system-ui, sans-serif';
      this._drawWrappedText(ctx, game.level.levelTip, this.width / 2, objY + 54, objW, 17);
    }

    // Begin Level Button
    const btn = game.beginLevelButton;
    btn.y = cardY + 242;
    ctx.fillStyle = btn.hovered ? p.uiAccentHover : p.uiAccent;
    this._roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 8);
    ctx.fill();

    ctx.fillStyle = '#091524';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`BEGIN LEVEL ${game.level.number} →`, btn.x + btn.width / 2, btn.y + 30);

    ctx.fillStyle = p.uiMuted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Press SPACE / ENTER to start  •  ESC: Back', this.width / 2, cardY + 318);
    ctx.restore();
  }

  _drawWrappedText(ctx, text, centerX, startY, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let y = startY;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, centerX, y);
        line = word;
        y += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, centerX, y);
    }
  }

  _drawPauseButton(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const btn = game.pauseButton;

    ctx.save();
    ctx.fillStyle = btn.hovered ? 'rgba(18, 38, 64, 0.92)' : p.uiPanel;
    ctx.strokeStyle = btn.hovered ? p.uiAccent : p.uiBorder;
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = p.uiText;
    ctx.fillText('⏸ PAUSE', btn.x + btn.width / 2, btn.y + 19);
    ctx.restore();
  }

  _drawPauseMenu(game) {
    const ctx = this.ctx;
    const p = this.palette;

    ctx.fillStyle = 'rgba(4, 10, 20, 0.58)';
    ctx.fillRect(0, 0, this.width, this.height);

    const cardW = 360;
    const cardH = 310;
    const cardX = (this.width - cardW) / 2;
    const cardY = 136;

    ctx.save();
    ctx.fillStyle = p.uiPanel;
    ctx.strokeStyle = p.uiBorder;
    ctx.lineWidth = 1.6;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = p.prismCore;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(
      `LEVEL ${game.level.number}  •  ${game.level.title.toUpperCase()}`,
      this.width / 2,
      cardY + 38
    );

    ctx.fillStyle = p.uiText;
    ctx.font = '700 30px Georgia, "Times New Roman", serif';
    ctx.fillText('WATCH PAUSED', this.width / 2, cardY + 78);

    const { resume, restart, mainMenu } = game.pauseMenuButtons;
    const items = [
      { btn: resume, label: 'RESUME WATCH', primary: true },
      { btn: restart, label: `RESTART LEVEL ${game.level.number}`, primary: false },
      { btn: mainMenu, label: 'MAIN MENU', primary: false },
    ];

    for (const item of items) {
      const { btn, label, primary } = item;
      ctx.fillStyle = primary
        ? btn.hovered
          ? p.uiAccentHover
          : p.uiAccent
        : btn.hovered
          ? 'rgba(36, 62, 92, 0.95)'
          : 'rgba(20, 38, 60, 0.88)';
      ctx.strokeStyle = primary ? p.uiAccentHover : btn.hovered ? p.uiAccent : p.uiBorder;
      ctx.lineWidth = 1.2;
      this._roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = primary ? '#091524' : p.uiText;
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText(label, btn.x + btn.width / 2, btn.y + 27);
    }

    ctx.fillStyle = p.uiMuted;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('Press ESC / P to resume', this.width / 2, cardY + 292);
    ctx.restore();
  }

  _drawSoundControl(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const btn = game.muteButton;
    const muted = game.sound?.isMuted() ?? false;

    ctx.save();
    ctx.fillStyle = btn.hovered ? 'rgba(18, 38, 64, 0.92)' : p.uiPanel;
    ctx.strokeStyle = btn.hovered
      ? p.uiAccent
      : muted
        ? 'rgba(255, 123, 107, 0.55)'
        : p.uiBorder;
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = muted ? '#ff9b7a' : p.uiText;
    const label = muted ? '🔇 MUTED' : '🔊 SOUND';
    ctx.fillText(label, btn.x + btn.width / 2, btn.y + 19);
    ctx.restore();
  }

  _drawTransitionOverlay(game) {
    if (game.transition.alpha <= 0.01) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = `rgba(6, 16, 31, ${game.transition.alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  _drawVictoryScreen(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const stats = game.getCisternStats();

    ctx.fillStyle = 'rgba(4, 10, 20, 0.48)';
    ctx.fillRect(0, 0, this.width, this.height);

    const cardW = 500;
    const cardH = 285;
    const cardX = (this.width - cardW) / 2;
    const cardY = 148;

    ctx.save();
    ctx.fillStyle = p.uiPanel;
    ctx.strokeStyle = p.uiAccent;
    ctx.lineWidth = 2;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = p.prismCore;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(
      `LEVEL ${game.level.number} COMPLETE  •  ${game.level.title.toUpperCase()}`,
      this.width / 2,
      cardY + 46
    );

    ctx.fillStyle = p.uiText;
    ctx.font = '700 36px Georgia, "Times New Roman", serif';
    ctx.fillText('CISTERNS FILLED!', this.width / 2, cardY + 94);

    ctx.fillStyle = p.uiMuted;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(
      `Stored: ${stats.currentVolume} / ${game.level.targetVolume} L   •   Deliveries: ${stats.deliveredCount}   •   Transfers: ${game.archimedesAssembly.transferCount}`,
      this.width / 2,
      cardY + 134
    );

    // Next Level Button
    const btn = game.nextLevelButton;
    const isFinal = game.level.number >= 5;
    const btnLabel = isFinal
      ? 'PLAY AGAIN (LEVEL 1)'
      : `NEXT LEVEL (LEVEL ${game.level.number + 1}) →`;

    ctx.fillStyle = btn.hovered ? p.uiAccentHover : p.uiAccent;
    this._roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 8);
    ctx.fill();

    ctx.fillStyle = '#091524';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(btnLabel, btn.x + btn.width / 2, btn.y + 32);

    ctx.fillStyle = p.uiMuted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(
      'Click button or press SPACE / ENTER  •  ESC: Main Menu',
      this.width / 2,
      cardY + 264
    );
    ctx.restore();
  }

  _drawFailedScreen(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const stats = game.getCisternStats();

    ctx.fillStyle = 'rgba(4, 10, 20, 0.56)';
    ctx.fillRect(0, 0, this.width, this.height);

    const cardW = 500;
    const cardH = 304;
    const cardX = (this.width - cardW) / 2;
    const cardY = 140;

    ctx.save();
    ctx.fillStyle = p.uiPanel;
    ctx.strokeStyle = p.towerStripe;
    ctx.lineWidth = 2;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9b7a';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`LEVEL ${game.level.number}  •  WATCH FAILED`, this.width / 2, cardY + 42);

    ctx.fillStyle = p.uiText;
    ctx.font = '700 38px Georgia, "Times New Roman", serif';
    ctx.fillText('GAME OVER', this.width / 2, cardY + 88);

    // Specific lose reason
    ctx.fillStyle = p.uiMuted;
    ctx.font = '14px system-ui, sans-serif';
    const reason = game.failReason || 'Upper cisterns could not be filled in time.';
    this._drawWrappedText(ctx, reason, this.width / 2, cardY + 122, cardW - 64, 20);

    // Risk & water stats summary
    ctx.fillStyle = p.uiText;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(
      `Stored: ${stats.currentVolume}/${game.level.targetVolume} L   •   Failed Transfers: ${game.failedTransfers}/${game.maxFailedTransfers}   •   Tokens Lost: ${game.lostTokens}/${game.maxLostTokens}`,
      this.width / 2,
      cardY + 178
    );

    const btn = game.retryButton;
    ctx.fillStyle = btn.hovered ? p.uiAccentHover : p.uiAccent;
    this._roundRect(ctx, btn.x, btn.y, btn.width, btn.height, 8);
    ctx.fill();

    ctx.fillStyle = '#091524';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`INSTANT RETRY (LEVEL ${game.level.number}) ↻`, btn.x + btn.width / 2, btn.y + 32);

    ctx.fillStyle = p.uiMuted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Click button or press R / SPACE / ENTER  •  ESC: Main Menu', this.width / 2, cardY + 282);
    ctx.restore();
  }

  _drawPlayingHud(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const stats = game.getCisternStats();

    // 1. Top-left Level & Objective Card
    const cardX = 20;
    const cardY = 18;
    const cardW = 340;
    const cardH = 68;

    ctx.save();
    ctx.fillStyle = p.uiPanel;
    ctx.strokeStyle = game.level.completed ? p.uiAccent : p.uiBorder;
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 10);
    ctx.fill();
    ctx.stroke();

    // Level pill
    ctx.fillStyle = p.uiAccent;
    this._roundRect(ctx, cardX + 12, cardY + 11, 66, 20, 5);
    ctx.fill();

    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#091524';
    ctx.fillText(`LEVEL ${game.level.number}`, cardX + 45, cardY + 25);

    // Active wind / screw-pump status badge
    const activeScrew =
      game.selectedObject?.type === OBJECT_TYPES.ARCHIMEDES_SCREW
        ? game.selectedObject
        : game.objects.find((o) => o.type === OBJECT_TYPES.ARCHIMEDES_SCREW);

    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    if (game.wind.strength > 6) {
      const arrow = game.wind.direction > 0 ? '→' : '←';
      ctx.fillStyle = p.prismCore;
      ctx.fillText(`WIND GUST ${arrow} (Click Tokens to Anchor)`, cardX + cardW - 14, cardY + 25);
    } else if (activeScrew) {
      const v = activeScrew.angularVelocity;
      const dirLabel =
        Math.abs(v) > 0.25 ? (v >= 0 ? 'FWD ↻' : 'REV ↺') : 'IDLE';
      ctx.fillStyle = Math.abs(v) > 0.25 ? p.prismCore : p.uiMuted;
      ctx.fillText(`${activeScrew.label} [${dirLabel}]`, cardX + cardW - 14, cardY + 25);
    }

    // Objective line
    const targetPct = Math.min(
      100,
      Math.round((stats.currentVolume / Math.max(1, game.level.targetVolume)) * 100)
    );
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = game.level.completed ? p.uiAccentHover : p.uiText;
    const objText = game.level.completed
      ? 'Objective Complete! Upper cisterns filled.'
      : `Objective: ${game.level.objectiveText} (${targetPct}%)`;
    ctx.fillText(objText, cardX + 14, cardY + 52);
    ctx.restore();

    // Top-center Watch Timer pill on timed levels
    if (game.level.timeLimit > 0) {
      const secs = Math.ceil(game.level.timeRemaining);
      const mins = Math.floor(secs / 60);
      const rem = String(secs % 60).padStart(2, '0');
      const timerW = 114;
      const timerX = (this.width - timerW) / 2 + 12;
      const timerY = 18;
      const urgent = secs <= 15;

      ctx.save();
      ctx.fillStyle = p.uiPanel;
      ctx.strokeStyle = urgent ? '#ff7b6b' : p.uiBorder;
      ctx.lineWidth = urgent ? 1.6 : 1.2;
      this._roundRect(ctx, timerX, timerY, timerW, 38, 9);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillStyle = urgent ? '#ff9b7a' : secs <= 30 ? p.uiAccent : p.uiText;
      ctx.fillText(`⏱ ${mins}:${rem}`, timerX + timerW / 2, timerY + 24);
      ctx.restore();
    }

    // 2. Bottom-center Clean Screw-Pump Controls Bar
    ctx.save();
    const hintText =
      'Rotate Screw-Pumps: Drag Pump  •  Scroll Wheel  •  A / D or ← / →  •  R: Reverse  •  ESC / P: Pause';
    ctx.font = '12px system-ui, sans-serif';
    const barW = Math.min(this.width - 40, ctx.measureText(hintText).width + 36);
    const barH = 30;
    const barX = (this.width - barW) / 2;
    const barY = this.height - barH - 14;

    ctx.fillStyle = 'rgba(8, 19, 34, 0.82)';
    ctx.strokeStyle = p.uiBorder;
    ctx.lineWidth = 1;
    this._roundRect(ctx, barX, barY, barW, barH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = p.uiText;
    ctx.fillText(hintText, this.width / 2, barY + 19);
    ctx.restore();
  }

  _drawCisternProgressPanel(game) {
    const ctx = this.ctx;
    const p = this.palette;
    const stats = game.getCisternStats();
    const targetVol = game.level.targetVolume;
    const targetRatio = Math.min(1, stats.currentVolume / Math.max(1, targetVol));
    const targetPct = Math.round(targetRatio * 100);

    const panelW = 264;
    const panelH = 68;
    const panelX = this.width - panelW - 20;
    const panelY = 18;

    ctx.save();
    ctx.fillStyle = p.uiPanel;
    ctx.strokeStyle = targetPct >= 100 ? p.uiAccent : p.uiBorder;
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, panelX, panelY, panelW, panelH, 10);
    ctx.fill();
    ctx.stroke();

    // Header row: title & volume ratio
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = p.uiAccent;
    ctx.fillText('UPPER CISTERNS', panelX + 14, panelY + 20);

    ctx.textAlign = 'right';
    ctx.fillStyle = p.uiText;
    ctx.fillText(
      `${stats.currentVolume} / ${targetVol} L (${targetPct}%)`,
      panelX + panelW - 14,
      panelY + 20
    );

    // Visual filling progress bar
    const barX = panelX + 14;
    const barY = panelY + 29;
    const barW = panelW - 28;
    const barH = 12;

    ctx.fillStyle = '#091522';
    this._roundRect(ctx, barX, barY, barW, barH, 6);
    ctx.fill();

    const fillW = Math.max(0, (barW - 2) * targetRatio);
    if (fillW > 0) {
      const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      barGrad.addColorStop(0, p.cisternWater);
      barGrad.addColorStop(1, p.parcelWaterLight);
      ctx.fillStyle = barGrad;
      this._roundRect(ctx, barX + 1, barY + 1, fillW, barH - 2, 5);
      ctx.fill();
    }

    // Progress bar quarter ticks
    ctx.fillStyle = 'rgba(231, 241, 255, 0.25)';
    for (const frac of [0.25, 0.5, 0.75]) {
      ctx.fillRect(barX + barW * frac, barY + 1, 1, barH - 2);
    }

    // Delivered water counter, draw rate & risk counters footer
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const hasRisk = game.failedTransfers > 0 || game.lostTokens > 0;
    ctx.fillStyle = hasRisk ? '#ff9b7a' : p.uiMuted;
    const drainNote = game.level.drainRate > 0 ? ` • -${game.level.drainRate}L/s` : '';
    const riskNote = ` • Fail:${game.failedTransfers}/${game.maxFailedTransfers} • Lost:${game.lostTokens}/${game.maxLostTokens}`;
    ctx.fillText(
      `+${stats.deliveredVolume}L${drainNote}${riskNote}`,
      panelX + 14,
      panelY + 56
    );
    ctx.restore();
  }

  _drawInteractiveTutorial(game) {
    if (!game.tutorial?.active) return;
    const ctx = this.ctx;
    const p = this.palette;

    const steps = [
      'Step 1/3: Drag a Screw-Pump, scroll wheel, or press A / D to rotate it.',
      'Step 2/3: Keep rotating forward (↻) to lift & transfer a Water Parcel.',
      'Step 3/3: Deliver water into the Upper Cisterns! (Click loose tokens to anchor.)',
    ];
    const msg = steps[game.tutorial.step] ?? steps[0];

    ctx.save();
    ctx.font = '600 12px system-ui, sans-serif';
    const textW = ctx.measureText(msg).width;
    const boxW = Math.min(this.width - 80, textW + 150);
    const boxH = 34;
    const boxX = (this.width - boxW) / 2;
    const boxY = 96;

    ctx.fillStyle = 'rgba(10, 26, 48, 0.9)';
    ctx.strokeStyle = p.uiAccent;
    ctx.lineWidth = 1.4;
    this._roundRect(ctx, boxX, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = p.uiAccent;
    ctx.fillText('TUTORIAL', boxX + 12, boxY + 21);

    ctx.fillStyle = p.uiText;
    ctx.fillText(msg, boxX + 78, boxY + 21);

    ctx.textAlign = 'right';
    ctx.fillStyle = p.uiMuted;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('[T: Hide]', boxX + boxW - 10, boxY + 21);
    ctx.restore();
  }

  _roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}
