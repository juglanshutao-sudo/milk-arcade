// A short, optional drill using the campaign's actual input, projectiles and parry window.
window.AdventurePractice = (() => {
  const playerX = 330;
  const throwerX = 840;
  let active = false;
  let nextBallIn = 0;
  let currentBall = null;
  let thrower = null;
  let successes = 0;
  let previousMessage = '';

  function report(message) {
    if (message === previousMessage) return;
    previousMessage = message;
    const status = $('practiceStatus');
    if (status) status.textContent = message;
  }

  function setThrower() {
    const height = enemySpecs.penguin.h;
    thrower = makeEnemy('penguin', throwerX, FLOOR - height, throwerX, throwerX);
    // The drill controls the interval. Its projectiles still run through updateShots().
    thrower.clock = Infinity;
    enemies = [thrower];
  }

  function retry() {
    if (!active) return;
    start();
    assisted = true;
    flag = false;
    Object.assign(p, { x: playerX, y: FLOOR - p.h, heat: 0, face: 1, ground: true });
    solids = [solids[0]];
    coins = [];
    chilis = [];
    walls = [];
    benches = [];
    events.add('first');
    zoneT = 0;
    voice.time = 0;
    currentBall = null;
    nextBallIn = .9;
    successes = 0;
    setThrower();
    report('面对咕咕嘎嘎，等弹丸贴近，再点一下攻击（J）。');
  }

  function enter() {
    active = true;
    $('practicePanel')?.classList.remove('hidden');
    $('stage').classList.add('practicing');
    retry();
  }

  function leave() {
    if (!active) return;
    active = false;
    currentBall = null;
    thrower = null;
    previousMessage = '';
    $('practicePanel')?.classList.add('hidden');
    $('stage').classList.remove('practicing');
  }

  function throwBall() {
    // A reflected shot can defeat the thrower. Restore it for the next attempt.
    if (thrower.hp <= 0) setThrower();
    thrower.bubble = '接招！';
    thrower.bubbleT = .6;
    const speed = successes === 0 ? 190 : 260;
    fire(throwerX, FLOOR - 45, -speed, 0, '嘎！');
    currentBall = shots[shots.length - 1];
    report(successes ? `已精反 ${successes} 次，再接一球。` : '弹丸从右边来。贴近奶龙时，点按攻击。');
  }

  function step(dt) {
    // Use the same simulation for touch and keyboard, including pause and hitstop.
    if (!active || state !== 'play') return;
    const ball = currentBall;
    update(dt);
    p.x = clamp(p.x, 65, throwerX - 155);
    p.hp = p.maxHp;
    if (ball?.reflected) {
      if (ball.precise) {
        successes++;
        report(`精准反弹成功 ${successes} 次！可开始正式闯关，也可继续练习。`);
      } else {
        report('普通反弹。松开攻击，等弹丸更近一点再点。');
      }
      currentBall = null;
      nextBallIn = 2.95;
      return;
    }
    if (ball && (!shots.includes(ball) || ball.x + ball.w < p.x - 55)) {
      ball.life = 0;
      currentBall = null;
      nextBallIn = 1.55;
      report('错过了。面向右边，等下一球贴近时点按攻击。');
      return;
    }
    if (ball) {
      if (preciseProjectileInReach(ball)) report('现在！点按攻击');
      return;
    }
    nextBallIn -= dt;
    if (nextBallIn <= 0) throwBall();
  }

  $('practiceBtn')?.addEventListener('click', enter);
  $('practiceStartBtn')?.addEventListener('click', () => { leave(); start(); });
  $('practiceHomeBtn')?.addEventListener('click', () => { leave(); home(); $('practiceBtn')?.focus(); });
  return { get active() { return active; }, enter, leave, retry, step };
})();
