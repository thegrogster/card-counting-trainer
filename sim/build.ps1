# Builds sim.exe, systems.exe (compares counting systems) prog.exe (win/loss betting patterns) and plans.exe (complete plans) next to this script. Needs Visual Studio's C++ tools; pass the path to Launch-VsDevShell.ps1 if yours is elsewhere.
param([string]$DevShell = 'F:\VisualStudio\18\Professional\Common7\Tools\Launch-VsDevShell.ps1')
& $DevShell -Arch amd64 -SkipAutomaticLocation | Out-Null
Set-Location $PSScriptRoot
foreach ($f in "sim","systems","prog","plans") { cl /nologo /O2 /std:c++20 /EHsc "$f.cpp" }
