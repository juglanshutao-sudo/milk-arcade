# 奶龙方块对战

Buildless falling-block duel. `engine.js` is a pure testable engine. `game.js` owns battle timing and rendering. Uses the shared original uploaded character art via `../assets.js`.

- Sole player: 奶龙. Selectable CPU opponent: 牛来 / 肥嘟嘟 (same rules, distinct artwork).
- 10 × 20 board; deterministic same-seed seven-bag at round start; next four, ghost, one hold per piece.
- Original modest wall/floor kick search (not a claim to implement official SRS). Gravity, 420 ms ground lock delay, at most eight movement lock resets.
- AI enumerates reachable horizontal/rotation paths, evaluates the resulting landing/clear using height, holes and bumpiness, then executes that same legal input path. Three levels change delay (3.1 / 2.1 / 1.3 seconds) and heuristic noise; AI never manufactures line clears or attacks.
- One/two/three/four lines cause 30/70/120/180 HP damage. Consecutive line-clearing locks add 15 extra damage each. A lock with no lines breaks the combo.
- Two/three/four lines queue one/two/three garbage rows; each received batch inserts at most four rows on the recipient's next lock, discarding excess. Garbage has one open cell per row. All timing stops on pause/help and when backgrounded.
- 900 HP, topout or HP knockout ends the battle; at 180 active seconds, greater HP wins, equal HP draws.
- Keyboard: arrows / A,D,S; up/X/W rotate clockwise; Z counter-clockwise; C hold; Space hard drop; P/Escape pause. Pointer buttons support held horizontal movement and soft drop. Mobile has the same controls.

Validation: `node tests/tetris.test.cjs`, `node tests/tetris-game.test.cjs` from the repository root. AI tests verify 100 actual placements against collision and occupied-cell accounting. Human difficulty balance remains a playtest question.

## Visual refresh

The shared `hero` artwork now uses the newly supplied green-eyed 奶龙 rather than the old 奶蛙. Opponent selection adds 草地牛 and 骑士小猫 alongside 牛来 and 肥嘟嘟; all use the identical AI and battle rules. The seven shapes now carry 奶豆、奶蛋、奶龙、草地牛、香蕉猫、骑士小猫、负手袋鼠 imagery. A 妙脆角猫 reaction card changes with player HP. Lavender/blue arena panels, character cards, health HUD and mobile buttons were restyled; mechanics remain unchanged.
