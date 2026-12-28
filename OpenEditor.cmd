@echo off
cd /d "%~dp0"
set "UE_SDKS_ROOT=%~dp0Local\SDK"
start "" "C:\Users\basim\Epic Games\UE_5.9\Engine\Binaries\Win64\UnrealEditor.exe" "%~dp0Aetheria.uproject" -d3d11
