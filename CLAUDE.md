# Exellion

A Path of Exile 2 overlay: price checks from poe.ninja, upgrade checks against the player's own Path of Building build, price tags pinned on hovered items, loot logging and a map run dashboard. One-time fork of Exiled Exchange 2 (see README for origin and license). The user builds it vibe-coding style and tests every change in game; a friend runs the released build.

## Layout

- `renderer/`: Vue 3 overlay (`index.html`) and dashboard (`dashboard.html`).
- `main/`: Electron main process: hotkeys, overlay window, local event server, PoB worker, run history store.
- `pob/`: headless Path of Building worker and its setup script. Read `pob/README.md` before touching it.
- `ipc/types.ts`: every message between main and renderer.
- `docs/proposal.html`: design and milestone history, also published as an artifact.

Commands to run, check and build live in `DEVELOPING.md`.

## Rules of the game

GGG allows overlays that only read and display. Every feature keeps to this:

- One game action per key press: a hotkey may send exactly one Ctrl+C to the game, nothing more.
- Read the clipboard and `Client.txt`, nothing else from the game: no screen reading, no memory reading, no automatic hovering.
- Prices come from poe.ninja's documented API, about once an hour, with the Exellion User-Agent.

## Gotchas

- Dev settings and run history live in `%APPDATA%\exellion\apt-data\` (`config.dev.json`, `map-runs.ndjson`). Dev and production share the history file.
- In dev, saving a `main/src` file restarts Electron; touching `renderer/index.html` reloads the overlay, which re-sends host config (hotkeys, paths) to main.
- `npm run build` in `main` overwrites `main/dist/main.js`, the file dev runs; the dev script rebuilds it on start.
- The working tree uses CRLF line endings (git autocrlf). Scripted text replacements must normalise `\r\n` first; run Prettier on every touched file.
- `renderer/src/web/Config.ts` sits in an import cycle with the widget registry. Constants it needs go in dependency-free modules such as `item-targets.ts`; the dashboard reads config through `Host.getConfig()` instead of importing `Config.ts`.
- poe.ninja league ids must match `/poe2/api/economy/leagues`; Standard lacks most categories. Category site paths in `ninja-prices.ts` were checked against the live site; recheck any new one the same way.
- The local event socket accepts any local client, so main validates everything it receives (build paths must be local `.xml` files, runs must match the `MapRun` shape).
- Waystones and loot never appear in `Client.txt`; `keepAddedDetails` stops a history re-import from wiping them.
- `specs/web/client-log.test.ts` fails on the untouched upstream code too; every other test passes.

## Workflow

1. Work from a GitHub issue (`gh issue list --repo MartijnV-Dijk/exellion`), one issue per branch named `feature/<issue#>`.
2. Write Vitest tests alongside the change: one test file per component (Testing Library on happy-dom) in `renderer/specs`, main-process tests in `main/specs`.
3. Before committing, run the checks in `DEVELOPING.md` for every half you touched, all green except the known client log test.
4. Push the branch, open a PR ending in `Closes #<issue#>`, and tell the user what to try in game. Merge after the user confirms it works.

## Releasing

Every release auto-updates the friend's installed copy, so release only builds the user has played with. Release only when the user asks, through `scripts/release.mjs` as described in `DEVELOPING.md`.
