# 奶龙背包装备战

Original 4×4 equipment-management auto-battler. Click equipment then a free grid cell to place its top-left corner; controls rotate, stash or sell a selected item. Shop purchases enter the unplaced stash; unplaced equipment contributes nothing. Placement checks bounds and other equipped rectangles. Three offers per shop, paid reroll, half-price sale, starting sword/shield/milk and 10 gold.

Orthogonal adjacency grants weapon +4 damage next to a shield, weapon +20% attack speed per adjacent banana, milk +3 healing next to a shield, and egg +12 HP next to milk. Diagonal contact does not count. Battle uses equipment-specific clocks, fixed shield reduction, capped healing, and a 90-active-second timeout. Win five rounds, with full HP and fresh offers between rounds. Defeat and restart reset the run.

Every shop/equipment/advance-round action is gated on shell running/unpaused and appropriate phase. Auto combat also halts on pause. Images use MilkArt; no shared file modifications.

Validation: `node tests/new-strategy.test.cjs`, including placements/rotation, actual linkage changes, purchase/sale accounting, a five-round winning build, battle editing lock and defeat/reset. This simulation verifies transitions, not balance for every possible build.
