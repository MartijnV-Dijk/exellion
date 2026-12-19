# How this works

Exellion has three parts:

1. `renderer`: the Vue UI shown inside the Electron overlay window.
2. `main`: the Electron app. Handles keyboard shortcuts, the overlay window, and talks to the game and to Path of Building.
3. `pob`: a headless Path of Building worker that `main` starts as a child process for the upgrade check. See [pob/README.md](./pob/README.md).

`renderer` and `main` need each other to run. `pob` is only needed for the upgrade check.

# How to develop

Once, prepare the Path of Building runtime (Windows only for now, needs `git` and a stock LuaJIT):

```shell
node pob/setup.mjs
```

Then:

```shell
cd renderer
npm install
npm run dev

# In a second shell
cd main
npm install
npm run dev
```

In the overlay, open Settings, General, and set "Path of Building build file" to a `.xml` build from your Path of Building (PoE2) Builds folder.

To try the upgrade check without the overlay:

```shell
cd main
npm run pob-compare -- "<path to build>.xml" ../pob/samples/ring-strong.txt
```

## Checks

```shell
cd main
npm run check-types
npm run lint

cd ../renderer
npm run check-types
npm run lint
npx vitest run
```

## Formatting

```shell
cd renderer
npm run format
```

# How to build

```shell
node pob/setup.mjs

cd renderer
npm install
npm run build

cd ../main
npm install
npm run build
npm run package
```

The packaged app includes the PoB worker, PoB's Lua sources and the patched LuaJIT from `pob/` (see `extraResources` in `main/electron-builder.yml`).
