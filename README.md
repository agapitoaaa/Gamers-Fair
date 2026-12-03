# Gamers Fair

A collection of games. Each game is a self-contained module under `games/`, with its own app settings, build and tests.

| Game | What it is | Status |
| --- | --- | --- |
| [Cosmoria](games/cosmoria) | Collect, breed and battle slime creatures in 3 vs 3 card battles. Desktop app. | Milestone 1 of 5 |

## Layout

```
games/<name>/   one folder per game, fully self-contained
shared/         small helpers that more than one game uses
```

The root `package.json` is an npm workspace, so `npm install` at the root installs every game, and `npm test` runs every game's tests.
