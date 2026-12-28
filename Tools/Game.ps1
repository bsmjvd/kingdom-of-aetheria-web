. "$PSScriptRoot\Env.ps1"
& "$enginePath\Build\BatchFiles\Build.bat" Aetheria Win64 Development "-Project=$projectFile" -WaitMutex -MaxParallelActions=2 -NoUBA
exit $LASTEXITCODE
