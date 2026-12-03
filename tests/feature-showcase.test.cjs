const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const controller = readFileSync(path.join(__dirname, '../dist/feature-showcase.js'), 'utf8');

function fixture({ reduced = false, saveData = false, effectiveType = '4g', frameCallbacks = true, observer = true } = {}) {
  const nodes = [], observers = [], frames = [];
  function target(object = {}) {
    const events = new Map();
    return Object.assign(object, {
      addEventListener(type, callback) {
        if (!events.has(type)) events.set(type, []);
        events.get(type).push(callback);
      },
      emit(type, event = {}) { for (const cb of events.get(type) || []) cb(event); }
    });
  }
  function node(tag) {
    const attributes = new Map(), classes = new Set();
    const e = target({ tagName: tag, children: [], hidden: false, style: { setProperty() {} },
      classList: { add: (...names) => names.forEach(n => classes.add(n)), remove: n => classes.delete(n),
        contains: n => classes.has(n), toggle(n, state) { if (state) classes.add(n); else classes.delete(n); } },
      setAttribute: (name, value) => attributes.set(name, String(value)),
      getAttribute: name => attributes.get(name) ?? null, hasAttribute: name => attributes.has(name),
      append(...children) { this.children.push(...children); }, prepend(child) { this.children.unshift(child); },
      focus() {}, scrollTo() {}, getBoundingClientRect() { return { top: 100, bottom: 400, left: 0, right: 300, width: 300, height: 300 }; }
    });
    Object.defineProperty(e, 'className', { get: () => [...classes].join(' '), set(value) { classes.clear(); value.split(' ').forEach(n => classes.add(n)); } });
    if (tag === 'video') {
      Object.assign(e, { paused: true, readyState: 0, loadCalls: 0, playCalls: 0, callbacks: [],
        load() { this.loadCalls++; }, pause() { this.paused = true; },
        play() { this.paused = false; this.playCalls++; return Promise.resolve(); }
      });
      Object.defineProperty(e, 'src', { get: () => attributes.get('src'), set(value) { attributes.set('src', value); } });
      if (frameCallbacks) e.requestVideoFrameCallback = cb => e.callbacks.push(cb);
    }
    nodes.push(e);
    return e;
  }
  const root = node('div'), rail = node('div'), selectors = node('div'), previous = node('button'), next = node('button'), status = node('p');
  root.setAttribute('data-feature-carousel', '');
  const content = node('div'); content.getBoundingClientRect = () => ({ right: 390 });
  root.closest = () => content;
  root.querySelector = selector => ({ '.feature-selectors': selectors, '.feature-rail': rail, '.feature-previous': previous, '.feature-next': next, '.feature-status': status })[selector];
  Object.assign(rail, { clientWidth: 390, scrollWidth: 2400, scrollLeft: 0 });
  const motion = target({ matches: reduced }), mobile = target({ matches: true });
  const document = target({ hidden: false, documentElement: { clientWidth: 390 },
    createElement: node, createElementNS: (_, tag) => node(tag), querySelectorAll: () => [root] });
  const connection = target({ saveData, effectiveType });
  const window = target({ membershipContent: { features: Array.from({ length: 6 }, (_, i) => ({ id: `feature-${i}`, title: `Feature ${i}`, video: `${i}.mp4`, poster: `${i}.jpg` })) },
    matchMedia: query => query.includes('reduced-motion') ? motion : mobile });
  class IntersectionObserver {
    constructor(callback, options) { this.callback = callback; this.options = options; this.targets = []; observers.push(this); }
    observe(e) { this.targets.push(e); }
  }
  if (observer) window.IntersectionObserver = IntersectionObserver;
  vm.runInNewContext(controller, { window, document, navigator: { connection }, IntersectionObserver, innerWidth: 390, innerHeight: 844,
    getComputedStyle: () => ({ paddingLeft: '0' }), requestAnimationFrame: cb => frames.push(cb), setTimeout, clearTimeout });
  const videos = nodes.filter(n => n.tagName === 'video');
  const media = nodes.filter(n => n.classList.contains('feature-media'));
  media.forEach((e, index) => { e.getBoundingClientRect = () => ({ top: 100, bottom: 400, left: index * 400, right: index * 400 + 300, width: 300, height: 300 }); });
  const placeholders = nodes.filter(n => n.classList.contains('feature-placeholder'));
  return { document, motion, connection, videos, media, placeholders, next, previous, frames,
    near(value = true) { const o = observers.find(o => o.options?.rootMargin); assert.ok(o, 'preload must be separate from playback'); o.callback([{ target: root, isIntersecting: value }]); },
    visible(index, ratio = 1) { const o = observers.find(o => o.targets.includes(media[index])); o.callback([{ target: media[index], isIntersecting: ratio > 0, intersectionRatio: ratio }]); },
    flushFrames() { frames.splice(0).forEach(cb => cb()); }
  };
}

test('approaching the section warms only the first two videos without playing', () => {
  const f = fixture();
  assert.ok(f.videos.every(v => !v.hasAttribute('src')));
  f.near();
  assert.deepEqual(f.videos.map(v => v.hasAttribute('src')), [true, true, false, false, false, false]);
  assert.equal(f.videos[0].preload, 'auto');
  assert.ok(f.videos.every(v => v.playCalls === 0));
  f.near();
  assert.equal(f.videos[0].loadCalls, 1, 'warming must not reset a loaded source');
});

test('native poster and video share one surface with no animated image overlay', () => {
  const f = fixture(); f.near(); f.visible(0);
  assert.ok(f.media.every(media => media.children.every(child => child.tagName !== 'img')));
  assert.equal(f.videos[0].poster, '0.jpg');
  f.videos[0].readyState = 4; f.videos[0].emit('playing');
  assert.equal(f.placeholders[0].hidden, true);
  assert.equal(f.videos[0].callbacks.length, 0, 'startup must not wait on a second image/compositor handoff');
});

test('leaving and returning resumes the native video without replacing its source or poster', () => {
  const f = fixture(); f.near(); f.visible(0); f.videos[0].emit('playing');
  f.visible(0, 0);
  assert.equal(f.videos[0].paused, true);
  f.visible(0); f.videos[0].emit('playing');
  assert.equal(f.videos[0].paused, false);
  assert.equal(f.videos[0].poster, '0.jpg');
  assert.equal(f.videos[0].loadCalls, 1);
});

test('browsers without compositor callbacks use the same native playback path', () => {
  const f = fixture({ frameCallbacks: false }); f.visible(0); f.videos[0].readyState = 2;
  f.videos[0].emit('playing');
  assert.equal(f.videos[0].paused, false);
  assert.equal(f.frames.length, 0);
  assert.equal(f.placeholders[0].hidden, true);
});

test('warming a neighbor never changes which visible videos play', () => {
  const f = fixture(); f.near(); f.visible(4); f.visible(5);
  assert.equal(f.videos[4].paused, false);
  assert.equal(f.videos[5].paused, false);
  f.visible(5, 0);
  assert.equal(f.videos[4].paused, false);
  assert.equal(f.videos[5].paused, true);
  f.visible(5);
  assert.equal(f.videos[5].paused, false);
});

test('data saving and slow links skip speculative loading but can play visible media', () => {
  for (const options of [{ saveData: true }, { effectiveType: '2g' }]) {
    const f = fixture(options); f.near();
    assert.ok(f.videos.every(v => !v.hasAttribute('src')));
    f.visible(0);
    assert.equal(f.videos[0].paused, false);
    assert.equal(f.videos[1].hasAttribute('src'), false);
  }
});

test('hidden tabs and reduced motion skip preload and playback', () => {
  const f = fixture(); f.document.hidden = true; f.near(); f.visible(0);
  assert.ok(f.videos.every(v => !v.hasAttribute('src')));
  f.document.hidden = false; f.motion.matches = true; f.document.emit('visibilitychange');
  assert.ok(f.videos.every(v => !v.hasAttribute('src')));
  f.motion.matches = false; f.motion.emit('change');
  assert.equal(f.videos[0].paused, false);
});

test('fallback without IntersectionObserver still warms nearby media', () => {
  const f = fixture({ observer: false }); f.flushFrames();
  assert.equal(f.videos[0].hasAttribute('src'), true);
  assert.equal(f.videos[1].hasAttribute('src'), true);
  assert.ok(f.videos.slice(2).every(v => !v.hasAttribute('src')));
});

test('moving forward warms the next card and returning reuses the same decoded video', () => {
  const f = fixture(); f.near();
  f.next.emit('click');
  assert.deepEqual(f.videos.map(v => v.hasAttribute('src')), [true, true, true, false, false, false]);
  f.previous.emit('click');
  assert.equal(f.videos[0].loadCalls, 1);
  assert.equal(f.videos[1].loadCalls, 1);
});

test('media errors restore the cover and a readable fallback', () => {
  const f = fixture(); f.visible(0); f.videos[0].emit('playing');
  f.videos[0].emit('error');
  assert.equal(f.placeholders[0].hidden, false);
  assert.equal(f.media[0].children.at(-1), f.placeholders[0], 'error message must paint above the poster');
});

test('a rejected autoplay request never uncovers the video', async () => {
  const f = fixture();
  f.videos[0].play = () => Promise.reject(new Error('Autoplay denied'));
  f.visible(0);
  await Promise.resolve(); await Promise.resolve();
  assert.equal(f.placeholders[0].hidden, false);
});
