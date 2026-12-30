# Builds sim.exe next to this script. Needs Visual Studio's C++ tools; pass the path to Launch-VsDevShell.ps1 if yours is elsewhere.
param([string]$DevShell = 'F:\VisualStudio\18\Professional\Common7\Tools\Launch-VsDevShell.ps1')
& $DevShell -Arch amd64 -SkipAutomaticLocation | Out-Null
Set-Location $PSScriptRoot
cl /nologo /O2 /std:c++20 /EHsc sim.cpp
