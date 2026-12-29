/**
 * Handles keyboard and mouse input mapped to the 1000x600 canvas coordinate space.
 */
export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.keysPressed = new Set();

    this.mouse = {
      x: canvas.width * 0.5,
      y: canvas.height * 0.5,
      prevX: canvas.width * 0.5,
      prevY: canvas.height * 0.5,
      dx: 0,
      dy: 0,
      down: false,
      clicked: false,
      released: false,
      wheelDelta: 0,
    };

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onMouseMove = this._handleMouseMove.bind(this);
    this._onMouseDown = this._handleMouseDown.bind(this);
    this._onMouseUp = this._handleMouseUp.bind(this);
    this._onWheel = this._handleWheel.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    canvas.addEventListener('wheel', this._onWheel, { passive: false });
  }

  _handleKeyDown(event) {
    if (!this.keysDown.has(event.code)) {
      this.keysPressed.add(event.code);
    }
    this.keysDown.add(event.code);

    // Prevent page scrolling when using game control keys
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  }

  _handleKeyUp(event) {
    this.keysDown.delete(event.code);
  }

  _toCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  _handleMouseMove(event) {
    const pos = this._toCanvasCoords(event.clientX, event.clientY);
    this.mouse.dx += pos.x - this.mouse.x;
    this.mouse.dy += pos.y - this.mouse.y;
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
  }

  _handleMouseDown(event) {
    if (event.button !== 0) return;
    const pos = this._toCanvasCoords(event.clientX, event.clientY);
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    this.mouse.prevX = pos.x;
    this.mouse.prevY = pos.y;
    this.mouse.down = true;
    this.mouse.clicked = true;
  }

  _handleMouseUp(event) {
    if (event.button !== 0) return;
    if (this.mouse.down) {
      this.mouse.released = true;
    }
    this.mouse.down = false;
  }

  _handleWheel(event) {
    event.preventDefault();
    this.mouse.wheelDelta += event.deltaY;
  }

  isKeyDown(code) {
    return this.keysDown.has(code);
  }

  wasKeyPressed(code) {
    return this.keysPressed.has(code);
  }

  getMousePos() {
    return { x: this.mouse.x, y: this.mouse.y };
  }

  getMouseDelta() {
    return { dx: this.mouse.dx, dy: this.mouse.dy };
  }

  isMouseDown() {
    return this.mouse.down;
  }

  wasMouseClicked() {
    return this.mouse.clicked;
  }

  wasMouseReleased() {
    return this.mouse.released;
  }

  getWheelDelta() {
    return this.mouse.wheelDelta;
  }

  /**
   * Clears single-frame edge triggers at the end of each animation frame.
   */
  endFrame() {
    this.keysPressed.clear();
    this.mouse.clicked = false;
    this.mouse.released = false;
    this.mouse.dx = 0;
    this.mouse.dy = 0;
    this.mouse.wheelDelta = 0;
    this.mouse.prevX = this.mouse.x;
    this.mouse.prevY = this.mouse.y;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
  }
}
