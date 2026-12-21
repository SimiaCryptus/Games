// inputManager.js
// Unified keyboard + mouse input handler for smooth WASD movement, mouse aim,
// melee/spell triggers, dash, interact, wheel zoom, middle-mouse yaw orbit, and UI shortcuts.

export class InputManager {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.keys = new Set();
    this.mouseNdc = { x: 0, y: 0 };
    this.hasMouse = false;
    this.leftDown = false;
    this.rightDown = false;
    this.middleDown = false;
    this.lastOrbitX = 0;

    window.addEventListener('keydown', (e) => this._onKeyDown(e));
    window.addEventListener('keyup', (e) => this._onKeyUp(e));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.leftDown = false;
      this.rightDown = false;
      this.middleDown = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.hasMouse = true;
      if (this.middleDown) {
        const dx = e.clientX - this.lastOrbitX;
        this.lastOrbitX = e.clientX;
        this.callbacks.onOrbitYaw?.(dx * 0.45);
      }
    });

    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        this.leftDown = true;
        this.callbacks.onMelee?.();
      } else if (e.button === 1) {
        e.preventDefault();
        this.middleDown = true;
        this.lastOrbitX = e.clientX;
      } else if (e.button === 2) {
        this.rightDown = true;
        this.callbacks.onBolt?.();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.leftDown = false;
      if (e.button === 1) this.middleDown = false;
      if (e.button === 2) this.rightDown = false;
    });

    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.callbacks.onWheelZoom?.(Math.sign(e.deltaY) * 0.06);
      },
      { passive: false }
    );

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _onKeyDown(e) {
    // Ignore shortcuts when typing into inputs
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    const code = e.code;
    this.keys.add(code);

    if (code === 'KeyJ') this.callbacks.onMelee?.();
    else if (code === 'KeyK' || code === 'Digit1') this.callbacks.onBolt?.();
    else if (code === 'KeyQ' || code === 'Space' || code === 'Digit2') {
      e.preventDefault();
      this.callbacks.onNova?.();
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.callbacks.onDash?.();
    } else if (code === 'KeyE') {
      this.callbacks.onInteract?.();
    } else if (code === 'KeyM') {
      this.callbacks.onToggleAtlas?.();
    } else if (code === 'KeyH') {
      this.callbacks.onRecallHome?.();
    } else if (code === 'KeyV') {
      this.callbacks.onCycleCamera?.();
    } else if (code === 'KeyO') {
      this.callbacks.onToggleSettings?.();
    } else if (code === 'BracketLeft') {
      this.callbacks.onOrbitYaw?.(-15);
    } else if (code === 'BracketRight') {
      this.callbacks.onOrbitYaw?.(15);
    } else if (code === 'Escape') {
      this.callbacks.onEscape?.();
    }
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
  }

  /**
   * Return desired movement vector on XZ plane, rotated by camera yaw basis so
   * W always moves up-screen and D moves right-screen.
   */
  getMoveVector(basis = null) {
    let right = 0;
    let fwd = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

    if (!basis) return { x: right, z: -fwd };
    return {
      x: right * basis.rightX + fwd * basis.fwdX,
      z: right * basis.rightZ + fwd * basis.fwdZ,
    };
  }

  /**
   * For Turn-Centric & First-Person modes:
   * W/S (or Up/Down) move forward/backward; A/D (or Left/Right) turn the world left (+1) / right (-1).
   */
  getTurnCentricInput(basis) {
    let fwd = 0;
    let turn = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) turn += 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) turn -= 1;
    return {
      move: { x: fwd * basis.fwdX, z: fwd * basis.fwdZ },
      turn,
    };
  }
}
