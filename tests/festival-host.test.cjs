'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dist = process.env.SITE_DIST || path.join(__dirname, '..', 'dist');
const file = name => fs.readFileSync(path.join(dist, 'festival', name), 'utf8');
const html = file('index.html');
const runner = file('runner.js');

class EventTargetStub {
  constructor() { this.listeners = new Map(); }
  addEventListener(type, callback) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(callback);
  }
  fire(type, props = {}) {
    const e = {type, target: this, detail: 0, defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; }, ...props};
    for (const callback of this.listeners.get(type) || []) callback(e);
    this['on' + type]?.(e);
    return e;
  }
}

class ElementStub extends EventTargetStub {
  constructor(tag, doc) {
    super();
    this.tagName = tag.toUpperCase();
    this.ownerDocument = doc;
    this.style = {setProperty(key, value) { this[key] = value; }};
    this.dataset = {};
    this.children = [];
    this.attributes = {};
    this.className = '';
    const words = () => this.className.split(/\s+/).filter(Boolean);
    this.classList = {
      add: token => {if (!words().includes(token)) this.className = [...words(), token].join(' ');},
      remove: token => {this.className = words().filter(v => v !== token).join(' ');},
      contains: token => words().includes(token)
    };
    this.hidden = false;
    this.disabled = false;
    this.inert = false;
    this.textContent = '';
  }
  append(...nodes) { for (const n of nodes) { n.parentNode = this; this.children.push(n); } }
  replaceChildren(...nodes) { this.children.forEach(n => {n.parentNode = null;}); this.children = []; this.append(...nodes); }
  contains(node) { for (let p = node; p; p = p.parentNode) if (p === this) return true; return false; }
  closest(query) {
    const button = this.tagName === 'BUTTON' && (query === 'button' || query === 'button:not(.hold)' && !this.classList.contains('hold'));
    return button ? this : this.parentNode?.closest(query) || null;
  }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  focus() { this.ownerDocument.activeElement = this; }
  setPointerCapture(pointerId) { this.captured = pointerId; }
  click() { if (!this.disabled) this.fire('click'); }
}

function host({search = '?game=sample', realCatalog = false, storageFails = false} = {}) {
  const doc = new EventTargetStub();
  const nodes = new Map();
  doc.createElement = tag => new ElementStub(tag, doc);
  doc.getElementById = id => nodes.get(id);
  doc.head = doc.createElement('head');
  doc.hidden = false;
  for (const match of html.matchAll(/<([a-z][\w-]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)) {
    const [, tag, attrs, id] = match;
    const node = doc.createElement(tag);
    node.id = id;
    node.hidden = /\bhidden\b/.test(attrs);
    nodes.set(id, node);
  }
  const location = {search, replaced: null, reloads: 0,
    replace(value) {this.replaced = value;}, reload() {this.reloads++;}};
  const window = new EventTargetStub(), storage = new Map(), rafs = new Map();
  let ts = 100, frameId = 0;
  const ctx = vm.createContext({
    window, document: doc, location, URLSearchParams,
    MilkArt: {names: {dog: '刀盾狗'}, svg: value => '<svg>' + value + '</svg>', draw() {}},
    KeyboardEvent: class {constructor(type, props) {this.type = type; Object.assign(this, props);}},
    performance: {now: () => ts},
    requestAnimationFrame: fn => {rafs.set(++frameId, fn); return frameId;},
    cancelAnimationFrame: id => {rafs.delete(id);},
    localStorage: {setItem(k, v) {if (storageFails) throw Error('storage blocked'); storage.set(k, v);}}
  });
  // Scripts inside the browser access properties on either window or globalThis.
  Object.defineProperty(ctx, 'registerGame', {get: () => window.registerGame});
  if (realCatalog) {
    vm.runInContext(file('catalog.js'), ctx, {filename: 'catalog.js'});
    if (!ctx.MilkFestivalCatalog) ctx.MilkFestivalCatalog = window.MilkFestivalCatalog;
  } else {
    ctx.MilkFestivalCatalog = ['sample', 'other'].map((id, i) => ({
      id, no: 25 + i, name: id === 'sample' ? '测试挑战' : '另一挑战',
      family: 'logic', familyName: '逻辑', foe: 'dog', rule: '达成目标', controls: '点按'
    }));
  }
  vm.runInContext(runner, ctx, {filename: 'runner.js'});
  const get = id => {assert(nodes.has(id), 'missing ' + id); return nodes.get(id);};
  function loadPack(create) {
    const script = doc.head.children[0];
    assert(script, 'runner must enqueue a game pack');
    if (create) window.registerGame({id: 'sample', create});
    else vm.runInContext(file(script.src), ctx, {filename: script.src});
    script.onload();
  }
  function frame(ms) {
    ts += ms;
    const pending = [...rafs.entries()];
    for (const [rafId, callback] of pending) {
      if (!rafs.delete(rafId)) continue;
      callback(ts);
    }
  }
  function key(code, type = 'keydown', props = {}) {
    return window.fire(type, {target: doc.activeElement || get('board'), code, key: code === 'Space' ? ' ' : code, ...props});
  }
  return {get, doc, window, location, storage, rafs, frame, key, loadPack};
}

test('unknown routes show the recovery page, and the bare route returns to the game directory', () => {
  const bad = host({search: '?game=missing'});
  assert.equal(bad.get('missing').hidden, false);
  assert.equal(bad.get('main').hidden, true);
  assert.equal(bad.doc.head.children.length, 0);
  const empty = host({search: ''});
  assert.match(empty.location.replaced, /\.\.\/.*#games$/);
});

test('start is gated on pack registration, route metadata is shown, and load errors can retry', () => {
  const h = host(), button = h.get('primary'), script = h.doc.head.children[0];
  assert.equal(h.get('title').textContent, '测试挑战');
  assert.equal(h.get('number').textContent, '025 / 100');
  assert.equal(h.get('next').href, '?game=other');
  assert.equal(button.disabled, true);
  assert.equal(script.src, 'pack-logic.js');
  h.window.registerGame({id: 'other', create() {throw Error('wrong game');}});
  script.onload();
  assert.match(h.get('coverTitle').textContent, /暂时没有载入/);
  button.click();
  assert.equal(h.location.reloads, 1);
  h.loadPack(() => {});
  assert.equal(button.disabled, false);
});

test('pause freezes scheduled time and frames, then resumes from the remaining active time', () => {
  const h = host();
  let fires = 0, singles = 0, frames = 0, api;
  h.loadPack(a => {
    api = a;
    a.every(40, () => fires++);
    a.after(90, () => singles++);
    const cancel = a.after(25, () => assert.fail('cancelled timer fired'));
    cancel();
    a.frame(() => frames++);
  });
  h.get('primary').click();
  assert.equal(h.get('cover').hidden, true);
  assert.match(h.storage.get('milkArcadeLast'), /festival\/\?game=sample/);
  h.frame(30);
  assert.deepEqual([fires, singles, frames], [0, 0, 1]);
  h.key('ArrowRight');
  assert(api.keys.has('ArrowRight'));
  h.get('pause').click();
  assert.equal(h.get('board').inert, true);
  assert.equal(h.get('actions').inert, true);
  assert.equal(h.rafs.size, 0);
  assert.equal(api.keys.size, 0);
  h.frame(60000);
  h.key('KeyX');
  assert.deepEqual([fires, singles, frames, api.keys.size], [0, 0, 1, 0]);
  h.get('primary').click();
  h.frame(10);
  assert.deepEqual([fires, singles, frames], [1, 0, 2]);
  h.frame(40); h.frame(10); h.frame(20);
  assert.deepEqual([fires, singles, frames], [2, 1, 5]);
});

test('paused restart discards old timers, hooks, board handles and results', () => {
  const h = host({storageFails: true}), runs = [];
  h.loadPack(a => {
    const state = {api: a, invoked: 0, timer: 0};
    runs.push(state);
    state.btn = a.button('活动', () => state.invoked++);
    state.grid = a.grid(1, ['格'], () => state.invoked++).children[0];
    a.onKey(() => state.invoked++);
    a.after(20, () => state.timer++);
    a.status('对局 ' + runs.length);
  });
  h.get('primary').click();
  const first = runs[0];
  first.grid.click(); first.btn.click(); h.key('KeyR');
  assert.equal(first.invoked, 3);
  h.key('Escape');
  assert.equal(h.get('secondary').hidden, false);
  h.get('secondary').click();
  assert.equal(runs.length, 2);
  const second = runs[1];
  assert.equal(h.get('actions').children.length, 1);
  assert.equal(h.get('board').children[0].children.length, 1);
  first.btn.click(); first.grid.click(); first.api.status('过期状态'); first.api.finish(true, '过期结果');
  assert.equal(h.get('status').textContent, '对局 2');
  assert.equal(h.get('cover').hidden, true);
  h.key('KeyJ'); h.frame(20);
  assert.deepEqual([first.invoked, first.timer, second.invoked, second.timer], [3, 0, 1, 1]);
});

test('finish cancels animation and timers, releases keys, and ignores repeated results', () => {
  const h = host();
  let api, ticks = 0, keys = 0;
  h.loadPack(a => {
    api = a;
    a.onKey(() => keys++);
    a.after(20, () => a.finish(true, '成功抵达'));
    a.after(20, () => ticks++);
    a.frame(() => ticks++);
  });
  h.get('primary').click();
  h.key('Space'); h.frame(20);
  assert.equal(h.get('coverText').textContent, '成功抵达');
  assert.match(h.get('coverTitle').textContent, /成功/);
  assert.equal(h.get('pause').hidden, true);
  assert.equal(h.rafs.size, 0); assert.equal(api.keys.size, 0);
  api.finish(false, '重复结果'); h.key('Space'); h.window.fire('blur'); h.frame(10000);
  assert.equal(h.get('coverText').textContent, '成功抵达');
  assert.deepEqual([ticks, keys], [0, 1]);
  h.get('primary').click();
  api.finish(null, '比分相同');
  assert.match(h.get('coverTitle').textContent, /平局/);
});

test('keyboard filtering, visibility and pointer holds release cleanly', () => {
  const h = host(), seen = [];
  let api, hold, btn;
  h.loadPack(a => {
    api = a;
    a.onKey(e => seen.push(e.code));
    hold = a.hold('左移', 'ArrowLeft');
    btn = a.button('按钮', () => {});
  });
  h.get('primary').click();
  assert.equal(h.key('Space', 'keydown', {target: btn}).defaultPrevented, false);
  assert.equal(h.key('ArrowDown', 'keydown', {target: h.doc.createElement('input')}).defaultPrevented, false);
  h.key('KeyP', 'keydown', {ctrlKey: true});
  assert.deepEqual(seen, []);
  assert.equal(h.key('ArrowDown').defaultPrevented, true);
  assert(api.keys.has('ArrowDown'));
  h.key('ArrowDown','keyup'); assert.equal(api.keys.size, 0);
  hold.fire('pointerdown', {pointerId: 7});
  assert(hold.classList.contains('held'));
  assert(api.keys.has('ArrowLeft'));
  hold.fire('pointercancel', {pointerId: 7});
  assert.equal(api.keys.size, 0);
  hold.fire('pointerdown', {pointerId: 9});
  h.doc.hidden = true; h.doc.fire('visibilitychange');
  assert.equal(h.get('cover').hidden, false);
  assert.equal(api.keys.size, 0);
  assert.equal(hold.classList.contains('held'), false);
  h.doc.hidden = false; h.doc.fire('visibilitychange');
  assert.equal(h.get('cover').hidden, false);
  h.get('primary').click();
  h.window.fire('blur');
  assert.match(h.get('coverTitle').textContent, /暂停/);
});

test('Space activates a focused hold control by its assigned direction', () => {
  const h = host(), seen = [];
  let hold, api;
  h.loadPack(a => {api = a; a.onKey(e => seen.push(e.code)); hold = a.hold('左移', 'ArrowLeft');});
  h.get('primary').click(); hold.focus();
  const e = h.key('Space');
  assert.equal(e.defaultPrevented, false, 'allow native keyboard activation on focused buttons');
  hold.click();  // Native Space activation on keyup generates a detail=0 click.
  assert.deepEqual(seen, ['ArrowLeft']);
  assert(api.keys.has('ArrowLeft'));
  h.frame(120);
  assert.equal(api.keys.size, 0);
});

test('built catalog and pack play a complete water-jug game through the real host controls', () => {
  const h = host({search: '?game=waterjug', realCatalog: true});
  h.loadPack(); h.get('primary').click();
  for (const label of ['装满大杯','大杯 → 小杯','倒空小杯','大杯 → 小杯','装满大杯','大杯 → 小杯']) {
    const control = h.get('actions').children.find(el => el.textContent === label);
    assert(control, label);
    control.click();
  }
  assert.match(h.get('coverTitle').textContent, /成功/);
  assert.match(h.get('coverText').textContent, /4 升/);
});
