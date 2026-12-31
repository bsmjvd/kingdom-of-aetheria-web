# Kingdom of Aetheria · The Sun Gate

**Live demo:** https://bsmjvd.github.io/kingdom-of-aetheria-web/

A short first-person walk in Three.js and WebGL 2. Follow the shoreline to the right, climb the lantern-lined steps and pass between the open doors. The title **The Sun Gate** marks your arrival. You can turn around and walk back or use **Home** to return to the original view.

![The Sun Gate above the beach at spawn](reports/spawn.png)

## Run

Open a terminal in this directory. Node 24 and npm 11 were used for development. On Windows PowerShell, use the commands below to avoid any local restrictions on the npm PowerShell shim.

```powershell
npm.cmd ci
npm.cmd run dev
```

When the dependencies are already present, skip the first command. Open the address printed by Vite, normally [localhost:5173](http://localhost:5173/). Use a desktop browser with hardware acceleration and WebGL 2. All game resources load from the local project.

## Controls

| Input | Action |
| --- | --- |
| W A S D | Walk or strafe |
| Click once, then move the mouse | Look around with the pointer captured |
| Esc | Release the pointer |
| Drag on the scene or use arrow keys | Look without pointer capture |
| Hold Shift | Sprint |
| R or the weather button | Toggle between clear skies and rain |
| Home or the circular arrow | Return to the beach |
| F or the corner icon | Toggle fullscreen |

## Reproduce the checks

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

The Node tests create the full seeded scene. They drive the player, check foot contact and clearance against rendered triangles, and exercise collisions from both sides of the gate. The production build is in `dist/`. Serve it over HTTP.

See the [profiling report](reports/PROFILE.md) for results, the benchmark links and the steps to run both weather modes. The [original spawn screenshot](reports/spawn.png) was captured in the game at 1920 × 1080.

## Scope

This slice ends on the gate terrace. The upper castle and the far cliffs form the skyline. Only the shore, staircase and gate approach have gameplay collision. The player can wade a little into the bay. The route uses a fixed seed, 94661, with a 204 m square landscape and 160 subdivisions per side. The desktop controller uses metres and a fixed 120 Hz simulation step.

The project is self-contained and has no connection to Unreal Engine. [Source and asset notices](NOTICES.md) include licenses and sky regeneration details.
