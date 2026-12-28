param([string]$Tag="Tour")
. "$PSScriptRoot\Env.ps1"
$dest = "$PWD\Reports\$Tag"
New-Item -ItemType Directory -Path $dest -Force | Out-Null
$exe = "$PWD\Package\Windows\Aetheria\Binaries\Win64\Aetheria.exe"
$test = Start-Process -FilePath $exe -ArgumentList @("-AetherBench","-QuickTour","-windowed","-ForceRes","-ResX=1920","-ResY=1080","-NoVSync","-unattended","-nosplash","-NoScreenMessages","-abslog=$dest\Run.log") -WindowStyle Hidden -PassThru -Wait
Copy-Item "$PWD\Package\Windows\Aetheria\Saved\Screenshots\*.png" -Destination $dest
exit $test.ExitCode
