# 奶龙弹球 · 守护奶蛋

The four-stage brick-breaker retains its existing movement, ball physics, three lives, drops, boss hazards and stage progression. The visual refresh does not modify `engine.js`.

## Visual refresh

- A seafoam and cream arcade cabinet frames the playfield, with stage number, live state, remaining blocks, score and lives in separate readable groups.
- The arena uses layered daylight, drifting cloud bands, water lines, side islands, inset rails and a raised safe-zone platform. Each stage retains a distinct palette.
- The sidebars group the hero, route, active powerups, final opponent and record. Mobile exposes compact powerup cards below grouped movement and launch controls.
- The new shared `hero` represents 奶龙. Banana cat appears as a spectator, knight cat represents the shield pickup and active floor barrier, grass cow and penguin appear on ordinary enemy bricks, and 肥嘟嘟 remains the final boss. Photographic images are clipped to circular frames in the canvas and sidebars.
- Active powerup cards highlight their remaining duration, the launch control distinguishes ready from flying, and lost lives briefly illuminate the cabinet rim.

Validation: `node tests/breakout.test.cjs` (11 checks) and `node --check dist/breakout/game.js`. Browser visual QA is performed by the parent agent after shared images are updated.
