import { AssetManager } from './assets.js';
import { InputManager } from './input.js';
import { CoastalAmbience } from './audio.js';
import { Game } from './game.js';
import { Renderer } from './renderer.js';

const CANVAS_WIDTH = 1000;
const CANVAS_HEIGHT = 600;

async function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Could not find #game-canvas element.');
  }

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D rendering context is unavailable.');
  }

  const assets = new AssetManager();
  await assets.loadAll();

  const input = new InputManager(canvas);
  const audio = new CoastalAmbience();
  const game = new Game({
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    assets,
    audio,
  });
  const renderer = new Renderer(ctx, {
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    assets,
  });

  let lastTime = performance.now();

  function frame(now) {
    // Cap delta time to avoid large jumps when switching browser tabs
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    game.update(dt, input);
    renderer.render(game);
    input.endFrame();

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootstrap().catch((error) => {
  console.error('Failed to initialize game:', error);
});
