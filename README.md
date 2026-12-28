# Kingdom of Aetheria

Run Launch.cmd, or open Package/Windows/Aetheria.exe. Keep the surrounding package folders together. The first view looks inland from the dune. The footpath starts to your right, behind the beach palms. Follow the stairs to the east court and take the western opening of the tall central keep for the spiral climb. The hall door is on the inland side of the courtyard. The sea prison is behind the left-hand waterfall. The reef is offshore to the left.

## Controls

| Input | Action |
|---|---|
| WASD and mouse | Move and look |
| Left Shift | Sprint or fly faster |
| Space and left Ctrl | Jump and crouch, ascend and descend while swimming or flying |
| E | Open the hall door, call dusk at the throne, or rest by a bed |
| F and V | Toggle flight and third-person view |
| G and T | Weather and clock |
| P | Toggle photo flight and freeze the simulation. Scroll to zoom, press Enter to save a screenshot. |
| F3 and F11 | Frame statistics and fullscreen |
| Escape | Settings, return to beach or exit |
| Arrow keys and Enter | Select and adjust menu values |

## Building locally

OpenEditor.cmd launches Unreal Editor 5.9 with this project and the local build environment. It uses the default local MCP endpoint on port 8000 configured in T3 Code. The UE 5.9 project uses native code. Play in the editor starts the world generator in the Entry level. The editable geometry source is Tools/forge.py. The Blender scene is an editable export of the geometry. Edits in Blender require separate export and integration.

The existing compiler and project-local SDK are configured by Tools/Env.ps1. From a PowerShell session in this folder run the following to regenerate and package.

```powershell
python Tools/forge.py
python Tools/sound.py
& .\Local\blender-4.5.9-windows-x64\blender.exe -b -t 2 --python-exit-code 1 -P Tools/blend.py
& .\Tools\Build.ps1
& .\Tools\Materials.ps1
& .\Tools\Cook.ps1
& .\Tools\Game.ps1
& .\Tools\Package.ps1
```

The texture sources and imported assets are included. To reconstruct missing textures, run python Tools/textures.py and then Tools/Materials.ps1 -Script import_surfaces before generating the materials. The SDK preparation scripts use the installed Visual Studio package catalog and the Microsoft NuGet distribution.

Tools/Walk.ps1 runs the fixed-step walking test against the packaged game. Tools/Measure.ps1 -Tag Repeat runs the packaged benchmark. Run python Tools/report.py Repeat to summarize the frame samples in Reports/Repeat.

