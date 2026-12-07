# soccer-game

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/logs-id/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/logs-id/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Senja Cup — 5v5 soccer under the dusk floodlights. Senja FC (orange) vs Teluk United (teal) in a 90-minute friendly at the cove ground: pass, shoot, sprint, tackle, and take the friendly before full time.

## Run it

```sh
# serve game/ with any static server, then open game/index.html
# or hand it in:
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=20mk1hsy&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

A 5v5 top-down soccer match under the dusk floodlights: Senja FC (orange)
host Teluk United (teal) in a 90-minute friendly at the cove ground. You
play the orange side — the white ring marks the player you control, and
control passes to the team-mate nearest the ball.

## Rules

- A match is two 45-minute halves; the ends swap at half time (first half
  Senja attack the right goal).
- Win the ball by staying glued to the carrier — a tackle steals it.
- Goals restart from the centre with the conceding team kicking off.
- Full time shows the final score, the scorers and a restart button.

## Controls

- Mouse: click KICK OFF / PLAY AGAIN
- Keyboard: WASD or arrows run · SPACE pass · X shoot · SHIFT sprint
  (drains the stamina bar) · M mute · R restart (on the full-time screen)

## Teams

- **Senja FC** — Agus (GK), Raka, Dimas, Bimo, Sinta
- **Teluk Utd** — Rani (GK), Tono, Laras, Fajar, Mira

## Run it

Serve `game/` with any static server and open `game/index.html`, or just
open the file directly — the game needs no network and no build step.
