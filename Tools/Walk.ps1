param([string]$Tag="Walk",[switch]$TestGeometry)
. "$PSScriptRoot\Env.ps1"
$exe = "$PWD\Package\Windows\Aetheria\Binaries\Win64\Aetheria.exe"
$geometryOption = "-PackagedWorld"
if ($TestGeometry) {
    Copy-Item Content/World/Coast.bin Package/Windows/Aetheria/Saved/RouteTest.bin
    $geometryOption="-TestGeometry"
}
$test = Start-Process -FilePath $exe -ArgumentList @("-WalkTest",$geometryOption,"-nullrhi","-benchmark","-fps=30","-nosound","-unattended","-nosplash","-abslog=$PWD\Reports\$Tag.log") -WindowStyle Hidden -PassThru -Wait
Select-String -Path "Reports/$Tag.log" -Pattern 'Walk finished|Walk blocked|Walk step' | Select-Object -Last 3
if (!(Select-String -Path "Reports/$Tag.log" -Pattern 'Walk finished' -Quiet)) { exit 1 }
exit $test.ExitCode
