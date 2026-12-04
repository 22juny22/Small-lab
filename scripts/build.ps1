$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$compilerPath = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compilerPath)) { throw '.NET Framework 4 compiler not found.' }
New-Item -ItemType Directory -Path (Join-Path $projectRoot 'dist') -Force | Out-Null
& $compilerPath /nologo /target:winexe ("/out:" + (Join-Path $projectRoot 'dist\SmallLab.exe')) /reference:System.Drawing.dll /reference:System.Windows.Forms.dll /reference:System.Web.Extensions.dll (Join-Path $projectRoot 'app\SmallLab.cs')
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
if ($args -contains '-Test') {
    $run = Start-Process -FilePath (Join-Path $projectRoot 'dist\SmallLab.exe') -ArgumentList '--self-test' -WindowStyle Hidden -Wait -PassThru
    if ($run.ExitCode -ne 0) { throw 'Self-test failed. See dist/self-test.txt.' }
    Get-Content -LiteralPath (Join-Path $projectRoot 'dist\self-test.txt')
}
