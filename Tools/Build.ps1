. "$PSScriptRoot\Env.ps1"
& "$enginePath\Build\BatchFiles\Build.bat" AetheriaEditor Win64 Development "-Project=$projectFile" -WaitMutex -NoHotReloadFromIDE -MaxParallelActions=2 -NoUBA
exit $LASTEXITCODE
