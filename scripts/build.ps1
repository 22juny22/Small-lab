$ErrorActionPreference = 'Stop'
# Usage: scripts\build.ps1 [-Test] [-Installer] [-Version 0.2.0]
$projectRoot = Split-Path -Parent $PSScriptRoot
$version = '0.0.0-dev'
for ($i = 0; $i -lt $args.Count; $i++) { if ($args[$i] -eq '-Version' -and $i + 1 -lt $args.Count) { $version = $args[$i + 1] } }
$dist = Join-Path $projectRoot 'dist'
$compilerPath = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compilerPath)) { throw '.NET Framework 4 compiler not found.' }
New-Item -ItemType Directory -Path $dist -Force | Out-Null
$sources = Get-ChildItem -LiteralPath (Join-Path $projectRoot 'app') -Filter '*.cs' | ForEach-Object { $_.FullName }
& $compilerPath /nologo /codepage:65001 /target:winexe ("/out:" + (Join-Path $dist 'SmallLab.exe')) /reference:System.Drawing.dll /reference:System.Windows.Forms.dll /reference:System.Web.Extensions.dll $sources
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }

# Paper Mapper engine shipped next to the EXE (run with Node.js).
$mapperOut = Join-Path $dist 'mapper'
New-Item -ItemType Directory -Path $mapperOut -Force | Out-Null
Copy-Item -Path (Join-Path $projectRoot 'skills\small-lab-paper-mapper\scripts\*.mjs') -Destination $mapperOut -Force

# Backend used by the execution windows (Node.js): skills, shared modules, config and launch scripts.
foreach ($folder in 'skills','shared','config','scripts') {
    $target = Join-Path $dist $folder
    if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
    Copy-Item -LiteralPath (Join-Path $projectRoot $folder) -Destination $target -Recurse -Force
}
Get-ChildItem -LiteralPath $dist -Recurse -Directory -Filter '__pycache__' | Remove-Item -Recurse -Force

if ($args -contains '-Test') {
    $run = Start-Process -FilePath (Join-Path $dist 'SmallLab.exe') -ArgumentList '--self-test' -WindowStyle Hidden -Wait -PassThru
    Get-Content -LiteralPath (Join-Path $dist 'self-test.txt')
    if ($run.ExitCode -ne 0) { throw 'Self-test failed. See dist/self-test.txt.' }
}

if ($args -contains '-Installer') {
    $makensis = (Get-Command makensis.exe -ErrorAction SilentlyContinue).Source
    if (-not $makensis) { foreach ($p in @("${env:ProgramFiles(x86)}\NSIS\makensis.exe", "$env:ProgramFiles\NSIS\makensis.exe")) { if (Test-Path -LiteralPath $p) { $makensis = $p } } }
    if (-not $makensis) { throw 'NSIS (makensis.exe) not found. Install NSIS 3.' }
    $out = Join-Path $dist ("SmallLab-Setup-$version.exe")
    & $makensis /V2 /INPUTCHARSET UTF8 "/DVERSION=$version" "/DSRC=$dist" "/DOUTFILE=$out" (Join-Path $projectRoot 'installer\SmallLab.nsi')
    if ($LASTEXITCODE -ne 0) { throw 'Installer build failed.' }
    Write-Output "Installer: $out"
}
