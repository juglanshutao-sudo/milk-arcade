# 奶家族合成

Buildless 2048-style puzzle with the user-supplied family images and 奶龙 as the sole host/protagonist. All game logic is original implementation in `engine.js`, rendering in `game.js`, no remote dependencies.

Controls: arrows/WASD, swipe the board, or on-screen directional buttons. A valid move spawns a 2 (90%) or 4 (10%); invalid moves spawn nothing. Each original tile can merge only once per move. Merge output is added to score. Win at 2048 and choose to continue; lose only when no direction is playable. Three undo uses per run restore the previous grid, score and turn count; a maximum of three recent valid-move snapshots are retained. Undo does not reduce the personal-best record. Local storage failure is nonfatal. The game is turn based, with no running timer or computer action while menus are open.

Eleven character levels use the current cast mapping listed below. Levels above 2048 remain playable as 传奇奶龙. Tile numbers, backgrounds and labels identify every level.

Tests: `node tests/merge.test.cjs` from repository root. Nine checks, including four-way transforms, merge-once, spawn/mass accounting, invalid moves, win/continue, loss, capped undo/restart and 30 seeded complete games. Browser QA is performed by the parent task.


## UI / cast refresh

Peach-and-lilac tactile board, stronger score hierarchy, live next-character preview, and an eleven-step horizontally scrollable collection strip. The protagonist/host uses the updated 奶龙 image. Tile mapping: 2 奶蛋, 4 香蕉猫, 8 奶豆, 16 野生狗奶, 32 骑士小猫, 64 负手袋鼠, 128 草地牛, 256 奶蛙, 512 妙脆角猫, 1024 咕咕嘎嘎, 2048 王者奶龙. All values, merge rules and undo limits are unchanged. Original imagery is displayed exclusively through shared MilkArt SVG viewports.
