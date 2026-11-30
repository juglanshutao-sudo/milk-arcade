# 奶龙骰子擂台

Original four-dice allocation duel. Select a die and an action: attack = 3×value, defense = 2×value, heal = 2×value. Even attack dice clear all enemy shield before damage; consecutive attack values differing by one add 6 damage. One held die carries into the next four-dice hand. End turn discards unused dice, resolves the previewed enemy attack, clears player shield, and adds six enemy shield (cap 16). 115 player HP versus 150 enemy HP; win/loss and restart are complete.

All selection/allocation/end-turn inputs refuse paused or finished shell states. The game has no autonomous timer. Artwork is original user-supplied images through MilkArt.

Validation: `node tests/new-strategy.test.cjs`, covering odd/even shield behavior, sequential attacks, healing, defense, held dice, victory/death locking and reset.
