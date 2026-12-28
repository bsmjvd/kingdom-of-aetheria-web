param([int]$Tier=5,[string]$Tag="Baseline")
. "$PSScriptRoot\Env.ps1"
$dest = "$PWD\Reports\$Tag"
New-Item -ItemType Directory -Path $dest -Force | Out-Null
$exe = "$PWD\Package\Windows\Aetheria\Binaries\Win64\Aetheria.exe"
$started = Get-Date
$bench = Start-Process -FilePath $exe -ArgumentList @("-AetherBench","-Quality=$Tier","-windowed","-ForceRes","-ResX=1920","-ResY=1080","-NoVSync","-unattended","-nosplash","-NoScreenMessages","-abslog=$dest\Run.log") -WindowStyle Hidden -PassThru
$monitor = Start-Process -FilePath nvidia-smi.exe -ArgumentList @('--query-gpu=timestamp,memory.used,utilization.gpu,temperature.gpu','--format=csv,nounits','-lms','500') -WindowStyle Hidden -PassThru -RedirectStandardOutput "$dest\GPU.csv"
try {
    $bench.WaitForExit()
} finally {
    if (!$monitor.HasExited) { Stop-Process -Id $monitor.Id }
}
$save = "$PWD\Package\Windows\Aetheria\Saved"
if ($bench.ExitCode -ne 0) { exit $bench.ExitCode }
foreach ($scene in 'Beach','Forest','Falls','Gate','GreatHall','Crown','Reef','Storm','Blizzard','Night','Traversal') {
    foreach ($result in "$save\$scene.csv","$save\Screenshots\$scene.png") {
        if (!(Test-Path $result) -or (Get-Item $result).LastWriteTime -lt $started) {
            throw "Missing fresh benchmark output for $scene"
        }
        Copy-Item -LiteralPath $result -Destination $dest
    }
}
Write-Output $bench.ExitCode
exit $bench.ExitCode
