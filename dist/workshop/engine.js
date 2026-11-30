/* Shared move semantics for the browser, verification and reproducible replays. */
(function (scope) {
  'use strict';
  function moves(game, state) {
    const list = typeof game.actions === 'function' ? game.actions(state) : game.actions;
    const before = JSON.stringify(state);
    return list.map(([name, apply], index) => {
      const result = apply(JSON.parse(before));
      const next = Array.isArray(result) && JSON.stringify(result) !== before ? result : null;
      return {name, index, next};
    });
  }
  function show(game, state) {
    return game.view ? Array.from(game.view(state), String)
      : game.labels.map((label, i) => label + '　' + (Array.isArray(state[i]) ? state[i].join(' · ') : String(state[i] ?? '—')));
  }
  const engine = {moves, show};
  if (typeof module === 'object' && module.exports) module.exports = engine;
  else scope.MilkWorkshop = engine;
})(globalThis);
