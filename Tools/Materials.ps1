param([string]$Script="materials")
. "$PSScriptRoot\Env.ps1"
& "$enginePath\Binaries\Win64\UnrealEditor-Cmd.exe" $projectFile -run=pythonscript "-script=$PWD\Tools\$Script.py" -nullrhi -unattended -nosplash -nosound -stdout -NoP4
exit $LASTEXITCODE
