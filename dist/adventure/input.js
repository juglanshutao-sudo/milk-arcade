// Native menu controls keep their normal Enter and Space behavior.
const playKeys = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyK', 'KeyL',
  'KeyZ', 'KeyX', 'KeyC', 'KeyE', 'ShiftLeft', 'ShiftRight'
]);
const upgradeKeys = ['power', 'guard', 'haste'];
const pads = Array.from(document.querySelectorAll('[data-key]'));
const heldPointers = new Map();
const heldKeyboard = new Set();

function takeover() {
  if (!auto) return;
  auto = false;
  $('demoBar').classList.add('hidden');
  toast('已接管奶龙');
  C.focus();
}

function startRun(demo = false) {
  window.AdventurePractice?.leave();
  clearInputs();
  start(demo);
  syncHud();
}

function showTitle() {
  window.AdventurePractice?.leave();
  clearInputs();
  home();
  syncHud();
  $('startBtn').focus();
}

function retryRun() {
  if (state === 'pause') pause();
  clearInputs();
  if (window.AdventurePractice?.active) {
    window.AdventurePractice.retry();
  } else {
    takeover();
    respawn(true);
  }
  C.focus();
  syncHud();
}

function clearInputs() {
  heldKeyboard.clear();
  heldPointers.clear();
  keys.clear();
  pressed.clear();
  pads.forEach(button => button.classList.remove('pressed'));
}

function togglePause() {
  if (state !== 'play' && state !== 'pause') return;
  clearInputs();
  pause();
  syncHud();
}

function activeDialog() {
  if (state === 'upgrade' || state === 'pause' || state === 'win') return $(state);
  return null;
}

function cycleDialogFocus(event) {
  const buttons = activeDialog()?.querySelectorAll('button:not(:disabled), a[href]');
  if (!buttons?.length) return;
  const first = buttons[0], last = buttons[buttons.length - 1];
  if (!activeDialog().contains(document.activeElement) ||
      (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

function keyCode(event) {
  return event.code === 'ShiftRight' ? 'ShiftLeft' : event.code;
}

addEventListener('keydown', event => {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  const nativeControl = event.target?.closest?.('button, a, input, select, summary, textarea, [contenteditable="true"]');
  if (event.code === 'Tab') { cycleDialogFocus(event); return; }
  if (state === 'upgrade' && !event.repeat) {
    const index = ['Digit1', 'Digit2', 'Digit3'].indexOf(event.code);
    if (index >= 0) {
      event.preventDefault();
      chooseUpgrade(upgradeKeys[index]);
      return;
    }
  }
  if (nativeControl && (event.code === 'Enter' || event.code === 'Space' ||
      nativeControl.matches('input, select, textarea, [contenteditable="true"]'))) return;
  if (event.code === 'Escape' || event.code === 'KeyP') {
    if (state === 'play' || state === 'pause') {
      event.preventDefault();
      if (!event.repeat) togglePause();
    }
    return;
  }
  if (event.code === 'KeyM' && !event.repeat) { toggleSound(); return; }
  if (state === 'menu' && !event.repeat && (event.code === 'Space' || event.code === 'Enter')) {
    event.preventDefault();
    startRun();
    return;
  }
  if (state !== 'play') return;
  if (event.code === 'KeyR' && !event.repeat) { retryRun(); return; }
  if (!playKeys.has(event.code)) return;
  event.preventDefault();
  const code = keyCode(event);
  if (event.repeat || heldKeyboard.has(code)) return;
  takeover();
  heldKeyboard.add(code);
  pressed.add(code);
  keys.add(code);
});
addEventListener('keyup', event => {
  const code = keyCode(event);
  heldKeyboard.delete(code);
  if (![...heldPointers.values()].includes(code)) keys.delete(code);
});

function pauseOnLeave() {
  clearInputs();
  if (state === 'play') togglePause();
}
addEventListener('blur', pauseOnLeave);
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseOnLeave(); });

$('startBtn').onclick = () => startRun();
$('demoBtn').onclick = () => startRun(true);
$('demoBar').onclick = takeover;
$('pauseBtn').onclick = togglePause;
$('resumeBtn').onclick = togglePause;
$('homeBtn').onclick = showTitle;
$('winHome').onclick = showTitle;
$('againBtn').onclick = () => startRun();
$('restartBtn').onclick = retryRun;

function toggleSound() {
  muted = !muted;
  $('soundBtn').textContent = '音效：' + (muted ? '关' : '开');
  $('soundBtn').setAttribute('aria-pressed', String(!muted));
  if (master) master.gain.value = muted ? 0 : .19;
  else if (!muted) audioInit();
}
$('soundBtn').onclick = toggleSound;
$('fullBtn').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $('stage').requestFullscreen();
  } catch { toast('当前浏览器不支持全屏'); }
};
for (const button of document.querySelectorAll('[data-upgrade]')) {
  button.onclick = () => chooseUpgrade(button.dataset.upgrade);
}

for (const button of pads) {
  const code = button.dataset.key;
  button.addEventListener('pointerdown', event => {
    if (state !== 'play') return;
    event.preventDefault();
    takeover();
    try { button.setPointerCapture(event.pointerId); } catch {}
    heldPointers.set(event.pointerId, code);
    if (!keys.has(code)) pressed.add(code);
    keys.add(code);
    button.classList.add('pressed');
  });
  const release = event => {
    heldPointers.delete(event.pointerId);
    if (![...heldPointers.values()].includes(code)) {
      if (!heldKeyboard.has(code)) keys.delete(code);
      button.classList.remove('pressed');
    }
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, release);
}

const FIXED = 1 / 120;
let lastFrame = 0, accumulator = 0, lastHud = -1, paintedState;
addEventListener('resize', () => { paintedState = undefined; });
function frame(now) {
  if (!lastFrame) lastFrame = now;
  const delta = Math.min(.075, (now - lastFrame) / 1000);
  accumulator = state === 'play' ? accumulator + delta : 0;
  lastFrame = now;
  while (accumulator >= FIXED) {
    if (window.AdventurePractice?.active) window.AdventurePractice.step(FIXED);
    else update(FIXED);
    accumulator -= FIXED;
  }
  // A printed title and paused overlays do not need a continuously repainted world.
  if (!document.hidden && state !== 'menu' && (state === 'play' || paintedState !== state)) render();
  paintedState = state;
  if (t - lastHud > .2 || lastState !== state) {
    lastHud = t;
    syncHud();
  }
  requestAnimationFrame(frame);
}

const stateNames = { menu: '等待出发', upgrade: '选择强化', pause: '已暂停', win: '已通关', play: '闯关中' };
const regionNames = ['奶油原野', '梗怪哨站', '草地牛山谷'];
let lastState, announced = '';
function syncHud() {
  const status = $('liveStatus');
  const runState = window.AdventurePractice?.active && state === 'play' ? '反击练习' : stateNames[state];
  const summary = state === 'menu' ? '等待出发' : runState + ' · 奶龙生命 ' + p.hp + '/' + p.maxHp + ' · ' + regionNames[zone];
  const message = state === 'menu' || window.AdventurePractice?.active ? summary : summary + ' · ' + formatTime(elapsed) + ' · 击退 ' + kills +
    ' · 星星 ' + coins.filter(coin => coin.got).length + '/' + coins.length +
    (boss.active ? ' · 草地牛 ' + boss.hp + '/' + boss.max : '');
  if (status && status.textContent !== message) {
    status.textContent = message;
    status.dataset.state = state;
  }
  if (summary !== announced) {
    const announcer = $('adventureAnnounce');
    if (announcer) announcer.textContent = summary;
    announced = summary;
  }
  if (lastState !== state) {
    if (state !== 'play') clearInputs();
    if (state === 'win') $('againBtn').focus();
    if (state === 'pause') $('resumeBtn').focus();
    $('pauseBtn').disabled = state !== 'pause' && state !== 'play';
    lastState = state;
  }
}

reset();
syncHud();
requestAnimationFrame(frame);
// A read-only state snapshot makes it possible to test the actual game.
window.gameSnapshot=()=>({state,auto,x:p.x,y:p.y,hp:p.hp,maxHp:p.maxHp,damage:p.damage,attackScale:p.attackScale,heat:p.heat,hot:p.hot,ground:p.ground,roll:p.roll,crouch:p.crouch,jumps:p.jumps,checkpoint,buffs:buffs.slice(),assisted,deaths,flag,flagBroken,score,kills,deflects,hotUses,time:elapsed,boss:{hp:boss.hp,active:boss.active,state:boss.state,x:boss.x},walls:walls.map(w=>w.hp),errors:[]});
