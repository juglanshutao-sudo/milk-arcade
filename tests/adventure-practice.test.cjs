'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function drill() {
  const nodes = new Map();
  const writes = [];
  function node(id) {
    if (!nodes.has(id)) {
      const classes = new Set(), listeners = new Map();
      nodes.set(id, {
        checked: false, textContent: '', classList: {
          add: name => classes.add(name), remove: name => classes.delete(name),
          toggle: (name, on) => on ? classes.add(name) : classes.delete(name),
          contains: name => classes.has(name)
        },
        addEventListener: (name, fn) => listeners.set(name, fn),
        click: () => listeners.get('click')(), focus() {}, getContext() { return {}; }
      });
    }
    return nodes.get(id);
  }
  const context = vm.createContext({
    document: { getElementById: node }, localStorage: { getItem: () => null, setItem: (...v) => writes.push(v) },
    MilkArt: { names: { penguin: '咕咕嘎嘎' } }, setTimeout() {}, clearTimeout() {}
  });
  context.window = context;
  const run = code => vm.runInContext(code, context);
  for (const file of ['game.js', 'practice.js']) run(fs.readFileSync(path.join(__dirname, '../dist/adventure', file), 'utf8'));
  node('practiceBtn').click();
  function tickUntil(predicate, message) {
    assert(run(`(() => { for (let i=0; i<1800; i++) { AdventurePractice.step(1/120); if (${predicate}) return true; } return false; })()`), message);
  }
  return { node, run, writes, tickUntil };
}

test('practice uses actual projectile timing, distinguishes early reflects, and retries misses', () => {
  const { node, tickUntil, run } = drill();
  tickUntil('shots.length && shots[0].x < p.x + 119', 'early ball must enter ordinary attack range');
  run("pressed.add('KeyJ'); AdventurePractice.step(1/120)");
  assert.match(node('practiceStatus').textContent, /普通反弹/);
  tickUntil('shots.some(s=>!s.reflected && preciseProjectileInReach(s))', 'another ball must reach the precision window');
  run("pressed.add('KeyJ'); AdventurePractice.step(1/120)");
  assert.match(node('practiceStatus').textContent, /精准反弹成功 1 次/);
  assert.equal(run('p.counterKind'), 'parry');
  tickUntil("$('practiceStatus').textContent.startsWith('错过了')", 'misses must retry without ending the drill');
  assert.equal(run('p.hp'), run('p.maxHp'));
  assert.equal(run('deaths'), 0);
});

test('pause freezes drill, exit returns to title, formal game resets the practice roster and assists', () => {
  const { node, run, writes } = drill();
  assert.equal(run('AdventurePractice.active && assisted'), true);
  run('pause()');
  run('for(let i=0;i<360;i++) AdventurePractice.step(1/120)');
  assert.equal(run('elapsed'), 0);
  assert.equal(run('shots.length'), 0);
  run('pause(); AdventurePractice.retry()');
  assert.equal(run('enemies.length'), 1);
  run('keys.add("KeyD");for(let i=0;i<1800;i++) AdventurePractice.step(1/120)');
  assert.equal(run('checkpoint'), 0);
  assert.equal(run('boss.active'), false);
  node('practiceHomeBtn').click();
  assert.equal(run('state'), 'menu');
  assert.equal(run('AdventurePractice.active'), false);
  node('practiceBtn').click();
  node('practiceStartBtn').click();
  assert.equal(run('state'), 'play');
  assert.equal(run('assisted || AdventurePractice.active'), false);
  assert.equal(run('enemies.length'), 8);
  assert.equal(run('elapsed'), 0);
  assert.deepEqual(writes, []);
});
