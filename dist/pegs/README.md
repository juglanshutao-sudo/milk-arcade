# 奶龙弹珠远征

Original turn-based peg physics combat. Click/tap the lower field to aim, then use 发射奶球. Physics uses gravity, normal reflection, three substeps, one activation per peg per turn, bottom exits and a ten-active-second timeout. Ordinary pegs add base damage; gold doubles, green heals 6. Resolve queued damage minus the enemy's per-turn shield, then the living enemy counterattacks. Every third counterattack adds 8. Three bosses and two intervening three-choice upgrades: power, extra ball, or maximum-life/heal/armor. Win after boss three; zero HP loses.

Controls and upgrades refuse input unless the shared shell is running and unpaused; physics follows the same check. Restart resets all run state. Artwork uses shared MilkArt only.

Validation: `node tests/new-strategy.test.cjs` from checkout root. Actual default-like shot (470,460) resolves after 156 × .04-second updates, hitting 11 pegs and dealing 36 damage. Human tuning remains provisional.
