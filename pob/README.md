# Headless Path of Building

Runs Path of Building Community (PoE2) without its window, so Exellion can compare an item against your build. `main/src/pob/PobWorker.ts` starts `worker.lua` as a child process.

## Setup (once, Windows)

```shell
node pob/setup.mjs
```

This clones PoB at the pinned version into `pob/PathOfBuilding-PoE2` and builds `pob/bin/`. PoB ships its own patched LuaJIT (it accepts `count += 1`), so stock LuaJIT cannot run PoB's code. The script copies a stock `luajit.exe` (from `PATH`, or the `LUAJIT` environment variable) and points it at PoB's own `lua51.dll`. Both folders are ignored by git.

To move to a newer PoB release, change `POB_VERSION` in `setup.mjs`, delete `pob/PathOfBuilding-PoE2`, and run the script again.

## Worker protocol

`worker.lua` runs with `pob/PathOfBuilding-PoE2/src` as its working directory. It reads one JSON request per stdin line and writes one JSON response per stdout line. PoB's own log output goes to stderr. It exits when stdin closes.

| Request | Response |
| --- | --- |
| (startup) | `{"ready":true}` or `{"ready":false,"error":"..."}` |
| `{"id":1,"cmd":"load","buildPath":"C:/.../build.xml"}` | `{"id":1,"ok":true,"ms":576,"build":{...}}` |
| `{"id":2,"cmd":"compare","itemText":"Item Class: Rings\n..."}` | `{"id":2,"ok":true,"ms":24,"item":{...},"slots":[...]}` |

Each slot has `slot`, `label`, `replacing` and a `player` list of stat changes (plus `minion` for minion builds). Each stat change has `stat`, `label`, `before`, `after`, `diff`, `better`, and `percent` where PoB shows one. Errors come back as `{"id":..,"ok":false,"error":"..."}`. The TypeScript types live in `ipc/types.ts`.

The items in `samples/` are made up for testing.
