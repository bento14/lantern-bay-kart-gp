// Input abstraction: raw keyboard/mouse events become named actions
// (steer, throttle, brake, drift, useItem) plus one-shot UI commands, so
// physics and menus never read key codes directly. Mouse hold steers the
// kart toward the pointer; right-click fires the item.

export class InputActions {
  constructor(canvas) {
    this.keys = new Set();
    this.pointer = { x: 0, y: 0, down: false };
    this.pressed = new Set(); // one-shot commands consumed each frame
    this.canvas = canvas;
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.key.toLowerCase()));
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = event.clientX - rect.left;
      this.pointer.y = event.clientY - rect.top;
    });
    canvas.addEventListener('pointerdown', (event) => {
      this.pointer.down = true;
      this.pressed.add(event.button === 2 ? 'item-click' : 'click');
      this.clickPoint = { x: this.pointer.x, y: this.pointer.y };
    });
    window.addEventListener('pointerup', () => { this.pointer.down = false; });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  has(...names) {
    return names.some((name) => this.keys.has(name));
  }

  wasPressed(...names) {
    return names.some((name) => this.pressed.has(name));
  }

  // Driving actions for one step. pointerAngle is the world direction from
  // kart to pointer when the mouse is held, else null.
  drivingInput(pointerSteer) {
    let steer = 0;
    if (this.has('a', 'arrowleft')) steer -= 1;
    if (this.has('d', 'arrowright')) steer += 1;
    if (steer === 0 && pointerSteer !== null) steer = pointerSteer;
    return {
      steer,
      throttle: this.has('w', 'arrowup') || (this.pointer.down && pointerSteer !== null),
      brake: this.has('s', 'arrowdown'),
      drift: this.has('shift', ' '),
      useItem: this.wasPressed('e', 'enter', 'item-click'),
    };
  }

  endFrame() {
    this.pressed.clear();
  }
}
