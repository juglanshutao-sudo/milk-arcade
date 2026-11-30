# 奶龙幸存者

Buildless game at `survivor/index.html`. Shared unchanged user images are rendered via `../assets.js`. 奶龙 is the sole player; 肥嘟嘟 and 草地牛 are hostile. The arena is flat and freely traversable, with no base, nest, protected NPC, or secondary objective health. The former center decoration and protection narrative have been removed.

Move with WASD/arrows or drag within the arena. Automatic milk projectiles aim at the nearest enemy. Shift/Space or the action button dashes with short invulnerability. XP crystals open three distinct upgrade choices; all simulation stops while choosing, reading help, paused or backgrounded. Ten upgrade types alter damage, rate, count, piercing, chain lightning, orbiting milk stars, health, mobility, collection and critical hits.

Healing supplies use the new dogMilk meme as circular pickups and recover 24 player health. The orbit upgrade draws spinning four-point milk stars and deals contact damage; it has no protected-character role. Orbiting stars remain canvas-native shapes. The actual Nailong cutout is the sole player; charging enemies use grassCow circular portraits, and ranged enemies alternate feidudu and penguin visuals without changing their AI. A five-state crisp meme portrait reflects player health in the side HUD.

Waves escalate every thirty active seconds. 草地牛 boss appears at 150 seconds. Victory requires surviving at least 180 seconds AND defeating the boss; if the boss is still alive, the fight continues without new normal spawns. Player health reaching zero is defeat. Restart removes every run-scoped upgrade, entity and timer.

Physics uses a clamped 50ms simulation step. Enemy, projectile, hostile bullet, pickup and visual-effect arrays are bounded. Contact and projectile hits respect player invulnerability; a penetrating shot cannot damage the same enemy twice.

Validation: `node tests/survivor.test.cjs` from the repository root. Checks cover damage, paused states, upgrade selection/caps, projectile accounting, rewards, dash, boss/time victory conditions, reset, a bounded long simulation, browser UI initialization with a nonconfigurable window.location global, unobstructed movement across the arena center, player-focused targeting, supply healing, star-orbit combat, and rendered UI/scene without the removed protection theme. The long simulation grants test-only invulnerability and supplies a final boss hit after 190 seconds to verify ending transitions; it does not establish human difficulty balance. Human balance and mobile touch feel should be playtested.


## Expedition UI refresh

The 720×720 free-roam field now uses a layered dark-green ground gradient, subdued vegetation, directional light and framed arena edges. All decorations remain nonblocking. Character photographs appear in circular combat tokens; the transparent Nailong hero remains a full figure. Readable orange charge lanes, bright red hostile bullets, gold player shots and a red damage-edge cue preserve combat contrast.

The cream outer UI groups health/time/pause into the arena header, XP into a separate progress strip, movement guidance with the dash action, and mission progress, stats, upgrades, hostiles and supply information in the side HUD. New portrait keys are grassCow, penguin, dogMilk and crisp100/crisp80/crisp40/crisp0/crispCry. Mobile hides excess menu badges and rearranges side information below the arena. None of these changes adds a protected NPC or modifies collision/upgrade/scoring rules.
