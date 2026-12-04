# Cosmoria

Collect, breed and battle Cosmi, slime creatures born from fallen star-seeds. Cosmoria is a turn-based 3 vs 3 card battler: each Cosmi's body parts are its cards, and nesting two Cosmi passes parts (and cards) to the child through Shown and Hidden genes.

- Design doc: Cosmoria GDD v0.1 (Claude Doc, shared in the project)
- Build plan: Cosmoria first playable build plan (Claude Doc)

## Install and stay up to date

Install once, and the game updates itself after that:

1. Download from the [cosmoria-latest release](https://github.com/agapitoaaa/Gamers-Fair/releases/tag/cosmoria-latest): **Cosmoria-Setup.exe** for Windows, or **Cosmoria.AppImage** for Linux (mark it executable).
2. Windows shows "Windows protected your PC" because the app is not code-signed (signing costs money). Click **More info**, then **Run anyway**. The installer needs no admin rights and adds a Start menu shortcut.
3. Each time a new version merges to `main` with a higher version number, GitHub publishes it. The game checks on start and every 4 hours, downloads it in the background, and offers **Restart now**. If you pick **Later**, it installs when you close the game.

To try a pull request before it merges, open the PR's **Cosmoria** check run and download **Cosmoria-windows** or **Cosmoria-linux** under **Artifacts**. Installing a PR build is fine: the next release replaces it.

Releasing a new version: bump `version` in this folder's `package.json` in the PR. Merges without a version bump don't publish anything.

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

## How to play

1. **Shop.** A new Warden gets 300 Dew. On the **Shop** tab, buy 3 star-seeds (100 Dew each) of any classes you like. Each seed hatches a Cosmi of that class with random parts, so every hatch is different. You can name it as it hatches.
2. **My Cosmi.** Your first 3 Cosmi join your team automatically. Drag a Cosmi onto the front, middle or back row to place it (it swaps with whoever stood there), or drag a team member down to your collection to take it out. The row buttons do the same. Attacks hit the front row first, then the middle, then the back; back-row cards go the other way. Tap a Cosmi or **View cards** to see its stats (including max HP) and full cards outside battle.
3. **Battle.** Pick a Rookie or Veteran opponent and a difficulty, then press **Start battle**. A new random team of three different classes is rolled for every battle (Rematch keeps the same one). Rookie teams are hatched like your own seeds; Veteran teams have every part in class and pay 20% more Dew. On **Easy** the opponent plays random cards. On **Normal** and **Hard** it plans a round ahead: it tries many plans against guesses of your move (it never peeks at your hand), so it finishes weak Cosmi, shields when a big hit is coming and saves energy for strong cards. Each Cosmi's body parts are its cards. Click a card to plan it, or drag it onto the Cosmi that owns it. Each card costs energy (the gold number), and each Cosmi can play up to 4 cards a round. Some cards give energy back. Shields last the rest of the round and all of the next round, then fade; new shield adds on top and restarts that timer.
4. Press **End turn** (or Enter). Cards play out fastest Cosmi first. Every card has its own attack: maw cards bite, tail cards whip, horn and back cards gore or fire class attacks (fireballs, water jets, lightning, wind blades, thorns, boulders, sunbeams, moon crescents). Press **Skip replay** (or Space) to jump to the end of the round.
5. Knock out all 3 enemy Cosmi to win. Dew per win: Easy 30, Normal 50, Hard 80 (a draw pays half, a loss pays a little). From round 10, overtime drains everyone so battles always end.

6. **Nest.** On the **Nest** tab, pick two Cosmi as parents and pay Dew to hatch a child. Each of the child's parts is rolled from the six genes both parents carry in that slot (Shown 35% each, Hidden I 10%, Hidden II 5%), so it can show parts neither parent shows. Its body is one parent's class. A Cosmi can nest 6 times, and the cost rises each time (100, 150, 250, 400, 650, 1,000 Dew; a pair pays the average). Parents can't nest with their own children, and siblings can't nest together. The Seedpod hatches right away in this build.
7. **Gene Lens.** Hidden genes show as "?" until you use a Gene Lens on that Cosmi. You start with one, and the Shop sells more for 60 Dew. The nest screen shows the odds of every part the child could get.

Your Dew, Cosmi and team are saved on your computer. Hover a status icon to see what it does. The **Log** button shows every hit in text. The **Battle lab** and **Nest lab** tabs are the milestone 1 rules lab.

## Balance tools

```
npm run sim -- --classes normal   win rate of each class across 500 battles of random hatched teams
npm run sim -- --balance          win rates between the fixed teams
```

Class win rates sit between about 46% and 56% after the milestone 3 tuning pass (with 500 battles, a few points either way is noise).

## Status

Milestone 4 of 5: the nest screen (breeding with Gene Lens odds), on top of smart opponents, the seed shop and card attack animations. Next: polish and the itch.io release (milestone 5).
