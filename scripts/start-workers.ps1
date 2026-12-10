param([ValidateSet('scheduler','recorder','architect','korean','translator','reviewer','references','collaboration','papers')][string]$Worker='scheduler',[int]$Port=4318)
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot 'resolve-node.ps1')
try {
$nodePath=Resolve-SmallLabNode $projectRoot
$url='http://127.0.0.1:'+$Port
$ready=$false
try{$s=Invoke-RestMethod -Uri ($url+'/api/state') -TimeoutSec 2;if($s.state -and $s.csrf){$ready=$true}}catch{}
if(-not $ready){
 $logs=Join-Path $projectRoot '.small-lab-runs\workers\logs';New-Item -ItemType Directory -Force -Path $logs | Out-Null
 $script=Join-Path $projectRoot 'shared\workers\ui\server.mjs'
 Start-Process -FilePath $nodePath -ArgumentList @(('"'+$script+'"'),'--port',$Port) -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logs 'panel.log') -RedirectStandardError (Join-Path $logs 'panel-error.log') | Out-Null
 for($i=0;$i -lt 20;$i++){Start-Sleep -Milliseconds 250;try{$s=Invoke-RestMethod -Uri ($url+'/api/state') -TimeoutSec 1;if($s.state){$ready=$true;break}}catch{}}
}
if(-not $ready){throw 'Worker panel did not start; inspect the worker logs.'}
if($Worker -eq 'papers'){ Start-Process ($url+'/papers'); exit }
if($Worker -eq 'collaboration'){ Start-Process ($url+'/collaboration'); exit }
if($Worker -in @('scheduler','recorder')) { Start-Process ($url+'/#'+$Worker) } else { Start-Process ($url+'/writing#'+$Worker) }

} catch { Show-SmallLabLaunchError $projectRoot $_.Exception.Message; exit 1 }
