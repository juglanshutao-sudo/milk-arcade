'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { harness } = require('./adventure.test.cjs');

function arena() {
  const h = harness();
  h.run('start(); enemies=[]; p.heat=0;');
  h.step(2);
  return h;
}

function fireAtHero(h, offset=25) {
  h.run(`fire(p.x+p.w+${offset}, p.y+20, -260, 0, '嘎！')`);
}

test('fresh attack at close range gives the precision bonus; one press can earn it only once', () => {
  const h = arena();
  fireAtHero(h);
  fireAtHero(h);
  assert.ok(h.run('preciseProjectileInReach(shots[0])'));
  h.key('KeyJ');
  h.step(1);
  assert.equal(h.run('deflects'), 2);
  assert.equal(h.run('shots.filter(shot => shot.precise).length'), 1);
  assert.equal(h.run('p.heat'), 55); // Two ordinary deflections, one precision bonus.
  assert.equal(h.run('score'), 50);
  assert.equal(h.run('p.counterKind'), 'parry');
  assert.ok(h.run('p.counterTime>1.9'));
  h.step(2);
  assert.equal(h.run('p.heat'), 55);
});

test('held attack, late swing, long reach, receding projectiles and ground waves keep ordinary reflection', () => {
  for (const scenario of ['held', 'late', 'far', 'away', 'wave']) {
    const h = arena();
    if (scenario === 'held' || scenario === 'late') {
      h.key('KeyJ');
      h.step(scenario === 'held' ? 41 : 19);
    }
    fireAtHero(h, scenario === 'far' ? 67 : 25);
    if (scenario === 'away') h.run('shots[0].vx=260');
    if (scenario === 'wave') h.run("shots[0].kind='wave'");
    if (!['held', 'late'].includes(scenario)) h.key('KeyJ');
    h.step();
    assert.equal(h.run('deflects'), 1, scenario);
    assert.equal(h.run('shots[0].precise'), false, scenario);
    assert.equal(h.run('p.counterTime'), 0, scenario);
    assert.equal(h.run('p.heat'), 20, scenario);
  }
});

test('the next fresh melee hit pierces a frontal shield once; a miss keeps the opportunity', () => {
  const h = arena();
  fireAtHero(h);
  h.key('KeyJ'); h.step(); h.key('KeyJ', false);
  h.run('shots=[]');
  h.step(42);
  h.key('KeyJ'); h.step(); h.key('KeyJ', false);
  assert.ok(h.run('p.counterTime>0'));
  h.step(41);
  h.run("enemies=[makeEnemy('dog',225,555,170,260)]; enemies[0].face=-1");
  h.key('KeyJ'); h.step(); h.key('KeyJ', false);
  assert.equal(h.run('enemies[0].hp'), 1);
  assert.equal(h.run('p.counterTime'), 0);
  h.step(48);
  h.run("Object.assign(enemies[0], {x:225,face:-1,stun:0})");
  h.key('KeyJ'); h.step();
  assert.equal(h.run('enemies[0].hp'), 1);
});

test('roll rewards only a close incoming active charge and only during the opening frames', () => {
  for (const [condition, expected] of [['incoming',true],['stationary',false],['outgoing',false],['late',false]]) {
    const h = arena();
    if (condition === 'late') { h.key('KeyK'); h.step(20); h.key('KeyK',false); }
    h.run(`const attacker=makeEnemy('kangaroo',p.x+p.w+1,528,-100,1000);
      enemies=[attacker]; attacker.face=${condition==='outgoing'?1:-1};
      attacker.dash=${condition==='stationary'?0:.3}; attacker.clock=5`);
    if (condition !== 'late') h.key('KeyK');
    h.step(3);
    assert.equal(h.run("p.counterKind==='dodge'"), expected, condition);
    assert.equal(h.run('p.hp'), 5, condition);
  }
});

test('a boss charge grants one opening, another roll through the same charge cannot renew it', () => {
  const h=arena();
  h.run(`Object.assign(p,{x:4335,y:534,roll:.31,dodgeWindow:.14});
    Object.assign(boss,{x:4370,y:474,active:true,state:'dash',vx:-520,timer:2});
    updateBoss(1/120)`);
  assert.equal(h.run('p.counterKind'), 'dodge');
  h.run('p.counterTime=.9;p.atkId++;updateBoss(1/120)');
  assert.equal(h.run('p.counterTime'), .9);
  h.run("p.roll=0;p.atk=.23;p.atkId++;updateBoss(1/120)");
  assert.equal(h.run('boss.hp'), h.run('boss.max')-3);
  assert.equal(h.run('p.counterTime'), 0);
});

test('counter timer freezes on pause, expires in play and resets at a checkpoint restart', () => {
  const h=arena();
  fireAtHero(h); h.key('KeyJ');h.step();h.key('KeyJ',false);
  h.run('pause()');
  const before=h.run('p.counterTime'); h.step(300);
  assert.equal(h.run('p.counterTime'),before);
  h.run('pause()');h.step(250);
  assert.equal(h.run('p.counterTime'),0);
  fireAtHero(h); h.key('KeyJ');h.step();
  assert.ok(h.run('p.counterTime>0'));
  h.run('respawn(true)');
  assert.equal(h.run('p.counterTime'),0);
});

test('a short attack tap during hit stop still reaches the next simulated combat frame', () => {
  const h=arena();
  fireAtHero(h);h.run('hitstop=.03');
  h.key('KeyJ');h.key('KeyJ',false);
  h.step(6);
  assert.equal(h.run('p.counterKind'),'parry');
  assert.equal(h.run('deflects'),1);
});
