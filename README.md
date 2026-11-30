# 奶龙游戏厅 · 千款重建版

奶龙是玩家操控的主角。游戏目录包含 1–100 号原版街机，以及 101–1000 号重建的短回合挑战。后 900 款共用操作台，各条目在 `dist/workshop/packs/` 定义自己的操作、状态变化和胜利判定。新版依据 v7 正式源码及留存的设计记录制作。

**开始游戏**　解压整个目录，打开 `dist/index.html`。在游戏厅按 `/` 搜索名称、编号或动作。通过 HTTP 托管时，把 `dist/` 作为网站根目录即可。

| 编号 | 分区 | 代表体验 |
|---|---|---|
| 1–100 | 原版街机 | 三消、横版冒险、飞行射击和方块对战 |
| 101–250 | 空间机关 | 163 移动反射面，分辨两次采样里保持不动的回波 |
| 251–400 | 自然观察 | 342 决定从哪只蟹开始换房，让空壳逐级流转 |
| 401–550 | 线索推演 | 513 调整原墨，观察扫描行里传到相邻格的残差 |
| 551–700 | 舞台工艺 | 633 给绿眼画保护片，再检查抠像后眼部和软边 |
| 701–850 | 远征竞技 | 通过对手回应、地形或回合时机选择行动 |
| 851–1000 | 生产调度 | 954 选出第一袋的秤斗，处理回填后的第二张订单 |

可在游戏厅下载 `dist/workshop/games.csv` 的完整目录。每局支持键盘数字选操作，Z 撤销，P 或 Esc 暂停。浏览器本地记录个人最佳和上次游玩的条目。

## 构建和验证

```sh
node scripts/build-festival-catalog.cjs
node scripts/build-workshop.cjs
node scripts/review-workshop.cjs
node --test tests/*.test.cjs
```

构建脚本逐款验证起始状态、分支和通关路径，然后生成索引、CSV 和回放数据。状态图检查会单列超过搜索上限的条目。需要安装 Playwright 与 Chromium 的浏览器回归入口是 `node tests/workshop-browser.cjs`。

## Games

| Route | Game | Main loop |
|---|---|---|
| /tetris/ | 奶龙方块对战 | Seven-bag falling blocks, hold/ghost/next, real legal-placement CPU, line-clearing damage and garbage attacks |
| /breakout/ | 奶龙弹球守蛋 | Paddle physics, three brick stages plus a moving boss, multiball/wide/shield drops |
| /survivor/ | 奶龙幸存者 | Movement and automatic attacks, increasing waves, XP and three-choice upgrades, final boss |
| /merge/ | 奶家族合成 | 4×4 directional merges, 2048 goal and continued play, three undos per run |
| /mines/ | 牛来别踩雷 | First-click safe minesweeper, flood reveal, flags/chording, three board sizes |
| /match/ | 奶龙消消乐 | Live CPU battle; match scores deal damage; four makes line blasts, T/L makes area bombs, five makes color-clearing magic birds |
| /thunder/ | 奶龙雷霆 | Vertical shooter, wave upgrades, three bosses and endless mode |
| /bubble/ | 奶龙泡泡对决 | Hex-grid three-match, detached groups, immediate damage, pressure rows and ammo choices |
| /jar/ | 妙脆角合成罐 | Gravity/circle collision merging, five cat states, warning line and one compression |
| /stopgo/ | 草地牛不许走 | Grid crossing with moving traffic, red-light warnings and three trips |
| /bomber/ | 奶龙炸弹迷宫 | Bomb chains, destructible crates, directional shields and enemy pathfinding |
| /stack/ | 奶龙叠叠高 | Moving platform overlap, physical width trimming and perfect-chain rewards |
| /patrol/ | 负手袋鼠查岗 | Hold-to-work/release-to-hide, real and false warnings, two risk routes |
| /pegs/ | 奶龙弹珠远征 | Turn-based peg collision damage, enemy turns, three stages and upgrade choices |
| /dice/ | 奶龙骰子擂台 | Four dice allocated to attack/shield/heal/hold, even-value shield breaking |
| /tower/ | 奶龙守路塔防 | Six waves and three routes, towers/upgrades/sales, movable hero and active skill |
| /sokoban/ | 奶龙推奶箱 | Five authored puzzles, moving cow, undo/wait/retry and solved-level progression |
| /territory/ | 奶龙圈地巡游 | Draw/close trails, region capture, enemy trail cutting and cat bonuses |
| /rhythm/ | 咕咕节拍反击 | 60-second four-lane visual chart, timing windows, chords, combo and life |
| /memory/ | 奶龙表情记忆战 | 20 cards, public-information CPU memory, turn-based pairs and immediate damage |
| /backpack/ | 奶龙背包装备战 | 4×4 placement, shop economy, adjacency synergies and five auto-battle rounds |
| /rules/ | 奶龙规则搬运工 | Four authored word-pushing puzzles that dynamically change cow/door properties |
| /ropes/ | 奶龙绳索救援 | Six constraint-physics levels, cut ropes, stars, obstacles, wind and moving targets |
| /adventure/ | 奶龙横版大冒险 | Side-scrolling platform combat, double jump, projectile reflection, dodge roll, milk-power burst, checkpoints and three-choice upgrades |

The sole player character is 奶龙. 奶蛋 appears in puzzles and the separate breakout game. Survivor has no egg objective: only the player has health, and moves freely across the arena. 牛来 and 肥嘟嘟 are opponents. Family-chart members also appear as puzzle tiles. These are genre-inspired new implementations; no third-party game source or level layouts are bundled.

## Assets

`assets/family.png`, `assets/feidudu.png`, and `assets/niulai.jpg` are unchanged copies of the user-provided images. `assets.js` draws bounded regions with canvas or nested SVG viewports. The user corrected the identity on 2026-11-08: `hero` is the newly supplied big-green-eyed 奶龙, while the old chart figure is retained separately as `frog` / 奶蛙. Every playable protagonist uses shared MilkArt.hero. Original sprites are low-resolution and retain the source appearance. No paid API is used during play. Shared image loading has a drawn fallback.

## Running and checks

Static hosting serves `dist/`. The source includes no package dependencies or build step. Node tests live in `tests/`; run each `.test.cjs` with Node. Tests verify mechanics and state transitions; they do not establish human difficulty balance. Browser QA covers rendered pages, primary controls, and responsive layout. Personal bests/preferences use localStorage when available; gameplay does not require storage access.

The Site remains public. All 24 games have return navigation to the game hall. Known legacy URLs in the last-game record migrate to local routes. Browser storage on the old origins remains there; cross-origin high scores are not automatically copied.

## Consolidation update

Match specials persist on the board until activated. Horizontal four produces a row bomb and vertical four a column bomb; T/L intersections produce a 3×3 blast; straight five or longer produces a magic bird. Both boards use the same engine. Matching a special or hitting it with another blast activates it. Swapping a magic bird with an ordinary tile clears that tile type; special combinations have dedicated effects. UI includes a visible rule legend, special glyphs and accessible tile names.

Survivor removes the central egg/nest and all guarding text. Milk bottles restore health; orbiting star shots replace egg visuals. Free movement, automatic shooting, XP upgrades and the final boss remain.

Tests cover each game’s mechanics, the new match shapes/combos, survivor removal and route/asset integration. Browser QA checks navigation and changed game screens. Original low-resolution character art is retained from user uploads.

Release verification: 120 assertions pass across 10 Node test files (`node --test tests/*.test.cjs`). Independent match review exercised 2,400 legal swaps and 144 shuffles without accounting or state failures. Browser checks exercised internal hub links, match return arrow, score-to-HP damage, survivor start/pause and automatic shooting, thunder start/pause, and 390px iframe layouts for all three changed games. Viewport QA does not certify physical-device input.


## 2026-11-08 — meme cast & UI refresh

- Seven games retain their mechanics and gain distinct, coordinated UI, clearer battle state and responsive controls.
- Player artwork is the correct 奶龙, consistently across menus, canvases and portraits. Original 奶蛙 remains a separate puzzle character.
- Added user-supplied 负手袋鼠、香蕉猫、草地牛、骑士小猫、野生狗奶 and all five 妙脆角猫 images. 咕咕嘎嘎 and 刀盾狗 reuse existing reference-game assets; 牛来 remains distinct from 草地牛.
- Home now has a selectable 12-character directory and five-state cat viewer. `ideas/` originally contained 16 concepts; the subsequent expansion below implements every one and turns this page into the new-release shelf, retaining official/developer inspiration links.
- Original images remain unchanged in `dist/assets/cast`; canvas/SVG viewports provide display crops.
- `dist/assets/cast/nailong-cutout.png` is the built-in image generation background-extraction result, based on `nailong-original.png`. Prompt: Remove only the white background; preserve the exact big green eyes, smiling open mouth, waving hand, yellow round body, cream belly, claws, pose, shading and proportions; full body, true alpha transparency, no accessories or floor shadow.
- Automated validation: 128 assertions in 10 test files via `node --test tests/*.test.cjs`. Browser QA includes seven desktop entry/game states, a 300-point/30-HP match attack, block hard drop, survivor start, breakout launch, merge move, mine safe opening, plus narrow viewport checks.

- Falling-block damage now updates both HP DOM labels and bars in the clear-event call itself, with opponent-side hit flashes and damage numbers. Extra regression checks cover both directions, same-event lethal draws, and hard-drop scoring without a line clear.


## 2026-11-08 — all sixteen proposals implemented

The arcade now contains **23 playable games**, with all 16 new games linked from the searchable hall and the new-release shelf. Each addition has its own engine and interface in the route listed above. `dist/arcade/common.js` / `common.css` provide shared navigation, instructions, start/results, local best score, opt-in generated sound effects, restart and pause. Hidden-tab and Escape pause are supported; individual engines stop time/input while paused. All character images remain the shared user-provided assets. No runtime third-party APIs or external packages are required.

New rules are deliberately bounded to short playable sessions: five Sokoban puzzles, four rule puzzles, six rope puzzles, six tower waves, three peg battles and five backpack battles. The source includes solvability/complete-run tests for these mechanics, plus actual collision and damage checks.

Validation: **232 rule/integration checks across 17 Node test files pass** via `node --test tests/*.test.cjs`. Browser QA opened and started all 16 new pages at a 390px iframe width (375px content viewport with scrollbar), with no horizontal overflow. Reviewed the actual boards, controls and start overlays. Click checks cover dice attack/armor damage, tower construction spending and wave start, a Sokoban goal move and level completion, hall search/filtering, and entry/navigation paths. These are browser and engine checks, not a claim of physical-device testing or final long-term balance.


## 2026-11-09 — 奶龙横版大冒险

The user's supplied side-scrolling prototype is adapted into the 24th arcade game at `adventure/`. 奶龙 is the sole player character; all other character artwork in this game represents hostile units. Three named areas lead through 奶油原野, 梗怪哨站 and 草地牛山谷, with two checkpoints, eight enemy types and a 草地牛 boss.

Controls: A/D or arrow keys to move, Space for a double jump, J to attack or reflect a projectile, K to roll with a short invulnerability window, L for a milk-power burst, R to retry from a checkpoint and Escape to pause. Mobile movement and four ability buttons are presented beneath the 1280×720 canvas rather than covering it. The portrait title menu uses normal document flow. Sound begins muted, automatic demo and optional no-damage challenge remain available.

`liveStatus` exposes area, time, life and boss state to the DOM. Checkpoint `upgrade` presents one choice among attack +1, maximum health +1 with a full heal, or attack cooldown −18%. The entry preserves the source split and load order: shared assets, game mechanics, rendering, then input. Header, pause, results and footer provide return links to the game hall. The 16-game release shelf remains separate from this new addition.
