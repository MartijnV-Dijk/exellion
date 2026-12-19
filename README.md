# Exellion

A Path of Exile 2 overlay. Hover an item, press one key, and see what it is worth and whether it is an upgrade for your character, based on your own Path of Building build.

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

## Install (Windows)

1. Download `Exellion-Setup-<version>.exe` from the [latest release](https://github.com/MartijnV-Dijk/exellion/releases/latest).
2. The installer is not code-signed, so Windows shows "Windows protected your PC". Click "More info", then "Run anyway".
3. Run Path of Exile 2 in windowed or borderless fullscreen. When Exellion is running, press Shift+Space in game to open the overlay, then the cog for Settings.
4. In Settings, General: check the league, turn on "Allow reading of Client.txt file" (and set the path to the game's `logs\Client.txt` if the game is not on drive C), and set "Path of Building build file" to a `.xml` build from your Path of Building (PoE2) Builds folder.

| Hotkey | What it does |
| --- | --- |
| Ctrl+D | Price check and upgrade check of the hovered item |
| Alt+D | Pin a price tag on the hovered item (can be a mouse side button) |
| Ctrl+Shift+D | Add the hovered item to the current map run's loot |
| Shift+Space | Open the overlay |

The map run dashboard opens from the tray icon: right-click it and choose "Open Dashboard".

## Origin

Exellion started as a one-time fork of [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) at commit `a025aeb` (17 December 2026), which is itself a fork of [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade). Both are MIT licensed, and their copyright notice is kept in [LICENSE](./LICENSE). Exellion does not track or contribute back to either project.

The upgrade check runs [Path of Building Community (PoE2)](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) headless, see [pob/README.md](./pob/README.md).

## Development

See [DEVELOPING.md](./DEVELOPING.md). The design proposal lives in [docs/proposal.html](./docs/proposal.html).

## Acknowledgments

- [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2)
- [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade)
- [Path of Building Community](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2)
- [libuiohook](https://github.com/kwhat/libuiohook)
- [RePoE](https://github.com/brather1ng/RePoE)
- [poeprices.info](https://www.poeprices.info/)
- [poe.ninja](https://poe.ninja/)
