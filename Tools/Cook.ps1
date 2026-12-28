. "$PSScriptRoot\Env.ps1"
& "$enginePath\Binaries\Win64\UnrealEditor-Cmd.exe" $projectFile -run=Cook -TargetPlatform=Windows -Map=/Engine/Maps/Entry "-CookDir=$PWD\Content\Aetheria" -unattended -nop4 -stdout -NoSound -NoShaderWorkerDebugInfo -iterate
exit $LASTEXITCODE
