# Cosmoria

Collect, breed and battle Cosmi, slime creatures born from fallen star-seeds. Cosmoria is a turn-based 3 vs 3 card battler: each Cosmi's body parts are its cards, and nesting two Cosmi passes parts (and cards) to the child through Shown and Hidden genes.

- Design doc: Cosmoria GDD v0.1 (Claude Doc, shared in the project)
- Build plan: Cosmoria first playable build plan (Claude Doc)

## Play the latest build

Every pull request and every push to `main` builds the desktop app on GitHub:

1. Open the **Actions** tab, then the latest **Cosmoria** run.
2. Under **Artifacts**, download **Cosmoria-windows** (a single `.exe`, no install needed) or **Cosmoria-linux** (an `.AppImage`).
3. Windows shows "Windows protected your PC" because the app is not code-signed (signing costs money). Click **More info**, then **Run anyway**.

## Run from source

Needs [Node.js](https://nodejs.org) 22 or newer. From the repo root:

```
npm install
npm run cosmoria          # opens the desktop app
npm test -w cosmoria      # battle and breeding tests
npm run cosmoria:sim      # prints a full AI vs AI battle log
npm run sim -w cosmoria -- --balance   # win rates for every pair of teams
```

Press F11 in the app for full screen.

## Folder layout

```
electron/   desktop app shell (window, full screen, the safe bridge to the computer)
src/data/   classes, parts and cards, starter Cosmi and teams (edit numbers here to rebalance)
src/engine/ battle rules, breeding, AI, seeded random numbers (no screen code)
src/ui/     screens
tests/      rule tests, run with node --test
tools/      command-line simulator
```

The engine has no screen code on purpose, so the same rules can run on a server for PvP later.

## Status

Milestone 1 of 5: rules, breeding and data, shown in an in-app "rules lab". Battle screen, smarter AI, collection and nest screens follow.
