import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(
  new URL('../src/index.html', import.meta.url),
  'utf8',
);
let appInstance = 0;

async function setup(t, orientationEvent) {
  const nodes = new Map();
  const element = (id) => {
    if (!nodes.has(id))
      nodes.set(id, {
        id,
        dataset: {},
        attrs: {},
        hidden: true,
        textContent: '',
        setAttribute(key, value) {
          this.attrs[key] = value;
        },
        removeAttribute(key) {
          delete this.attrs[key];
        },
        addEventListener() {},
        replaceChildren() {},
        focus() {},
        querySelector: () => ({ focus() {} }),
        classList: {
          toggle(_, active) {
            if (active) activePanel = id;
          },
          contains: () => activePanel === id,
        },
      });
    return nodes.get(id);
  };
  const listeners = new Map(),
    timers = new Map(),
    intervals = new Map();
  const calls = [];
  let now = 0,
    timerId = 0,
    activePanel,
    ready;
  const ctx = {
    document: {
      documentElement: {},
      getElementById: element,
      createElement: () => ({ getContext: () => ({}) }),
      querySelectorAll: (selector) =>
        selector === 'section.panel'
          ? ['home', 'scan', 'manual', 'flipGate', 'play'].map(element)
          : [],
      querySelector: () => ({ firstElementChild: { cloneNode: () => ({}) } }),
      addEventListener() {},
    },
    window: {
      addEventListener: (name, fn) => listeners.set(name, fn),
      removeEventListener: (name, fn) => {
        if (listeners.get(name) === fn) listeners.delete(name);
      },
      scrollTo() {},
    },
    YT: {
      Player: class {
        constructor(_, options) {
          calls.push('prepare');
          ready = () => options.events.onReady({ target: this });
        }
        playVideo() {
          calls.push('play');
        }
        unMute() {}
        pauseVideo() {
          calls.push('pause');
        }
        destroy() {
          calls.push('destroy');
        }
        getPlayerState() {
          return 1;
        }
      },
    },
    fetch: async () => ({
      ok: true,
      json: async () => ({ videoId: 'fixture' }),
    }),
    location: { origin: 'https://example.test' },
    performance: { now: () => now },
    navigator: {},
    setTimeout: (fn, delay) => {
      timers.set(++timerId, { fn, delay });
      return timerId;
    },
    clearTimeout: (id) => timers.delete(id),
    setInterval: (fn) => {
      intervals.set(++timerId, fn);
      return timerId;
    },
    clearInterval: (id) => intervals.delete(id),
  };
  ctx.window.YT = ctx.YT;
  delete ctx.YT;
  ctx.DeviceOrientationEvent = orientationEvent;
  for (const [name, value] of Object.entries(ctx)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() =>
      descriptor
        ? Object.defineProperty(globalThis, name, descriptor)
        : delete globalThis[name],
    );
  }
  await import('../src/client/app.js?test=' + ++appInstance);
  return {
    element,
    calls,
    listeners,
    intervals,
    scan: () => {
      element('link').value = 'https://game.sounder.se/v/abc12';
      element('linkForm').onsubmit({ preventDefault() {} });
    },
    sample(beta, time) {
      now = time;
      listeners.get('deviceorientation')?.({ beta, gamma: 0 });
    },
    timeout(delay) {
      for (const [id, timer] of [...timers])
        if (timer.delay === delay) {
          timers.delete(id);
          timer.fn();
        }
    },
    tick(time) {
      now = time;
      for (const tick of intervals.values()) tick();
    },
    ready: () => ready(),
    flush: () => new Promise((resolve) => setImmediate(resolve)),
  };
}

test('readiness offers no manual countdown and starts it automatically without orientation support', async (t) => {
  assert.doesNotMatch(html, /id="countdownFlip"/);
  const app = await setup(t);
  app.scan();
  assert.equal(app.element('flipNumber').textContent, '3');
  assert.equal(app.element('flipNumber').hidden, false);
  app.tick(3000);
  assert.equal(app.element('flipNumber').hidden, true);
  assert.equal(app.intervals.size, 0);
  await app.flush();
  assert.deepEqual(app.calls, ['prepare']);
});

test('readiness falls back when the browser exposes the API but sends no usable readings', async (t) => {
  const app = await setup(t, {});
  app.scan();
  app.sample(null, 0);
  app.timeout(1500);
  assert.equal(app.element('flipNumber').textContent, '3');
});

test('readiness requests sensor permission and uses a countdown if permission is denied', async (t) => {
  const app = await setup(t, {
    async requestPermission() {
      return 'denied';
    },
  });
  app.scan();
  app.timeout(1500);
  assert.equal(app.element('flipSensor').hidden, false);
  assert.equal(app.intervals.size, 0);
  await app.element('flipSensor').onclick();
  assert.equal(app.element('flipSensor').hidden, true);
  assert.equal(app.element('flipNumber').textContent, '3');
});

test('each registered inversion starts playback, including after a pause or a new scan', async (t) => {
  let permissionRequests = 0;
  const app = await setup(t, {
    async requestPermission() {
      permissionRequests++;
      return 'granted';
    },
  });
  await app.element('motionPreference').onclick();
  assert.equal(permissionRequests, 1);
  assert.equal(app.element('motionPreference').disabled, true);
  app.scan();
  app.sample(0, 0);
  app.timeout(1500);
  assert.equal(app.intervals.size, 0);
  app.sample(179, 100);
  app.sample(179, 299);
  await app.flush();
  assert.deepEqual(app.calls, ['prepare']);
  app.sample(179, 300);
  await app.flush();
  assert.deepEqual(app.calls, ['prepare']);
  app.ready();
  await app.flush();
  assert.deepEqual(app.calls, ['prepare', 'play']);
  app.sample(0, 400);
  app.sample(0, 800);
  assert.deepEqual(app.calls, ['prepare', 'play', 'pause']);
  app.sample(179, 900);
  app.sample(179, 1100);
  await app.flush();
  assert.deepEqual(app.calls, ['prepare', 'play', 'pause', 'play']);
  app.element('cancelFlip').onclick();
  assert.equal(app.listeners.has('deviceorientation'), false);
  app.scan();
  app.sample(179, 1300);
  app.sample(179, 1500);
  await app.flush();
  app.ready();
  await app.flush();
  assert.deepEqual(app.calls, [
    'prepare',
    'play',
    'pause',
    'play',
    'destroy',
    'prepare',
    'play',
  ]);
});

test('a device turned back up while the player loads waits for the next registered inversion', async (t) => {
  const app = await setup(t, {});
  app.scan();
  app.sample(179, 0);
  app.sample(179, 200);
  await app.flush();
  app.sample(0, 300);
  app.sample(0, 700);
  app.ready();
  await app.flush();
  assert.deepEqual(app.calls, ['prepare', 'pause']);
  app.sample(179, 800);
  app.sample(179, 1000);
  await app.flush();
  assert.deepEqual(app.calls, ['prepare', 'pause', 'play']);
});
