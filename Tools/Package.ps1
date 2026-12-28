. "$PSScriptRoot\Env.ps1"
& "$enginePath\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$projectFile" -noP4 -installed -platform=Win64 -clientconfig=Development -skipbuild -skipcook -stage -pak -iostore -archive "-archivedirectory=$PWD\Package" -unattended -nodebuginfo -utf8output
exit $LASTEXITCODE
