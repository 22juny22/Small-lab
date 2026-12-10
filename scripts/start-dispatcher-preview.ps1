param([string]$Root = (Split-Path -Parent $PSScriptRoot), [int]$Port = 4317)
$ErrorActionPreference='Stop'
$Root=(Resolve-Path -LiteralPath $Root).Path
. (Join-Path $PSScriptRoot 'resolve-node.ps1')
try {
$nodePath=Resolve-SmallLabNode $Root
$url='http://127.0.0.1:'+$Port
$ready=$false
try{$response=Invoke-RestMethod -Uri ($url+'/api/status') -TimeoutSec 2;if($response.registry.registry_id -eq 'small-lab-office-v1'){$ready=$true}}catch{}
if(-not $ready){
    $logPath=Join-Path $Root '.small-lab-runs\preview';New-Item -ItemType Directory -Force -Path $logPath | Out-Null
    $serverPath=Join-Path $Root 'skills\small-lab-task-dispatcher\preview\server.mjs'
    $launchArgs=@(('"'+$serverPath+'"'),'--root',('"'+$Root+'"'),'--port',$Port)
    Start-Process -FilePath $nodePath -ArgumentList $launchArgs -WorkingDirectory $Root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logPath 'server.log') -RedirectStandardError (Join-Path $logPath 'server-error.log') | Out-Null
    for($attempt=0;$attempt -lt 20;$attempt++){
        Start-Sleep -Milliseconds 250
        try{$response=Invoke-RestMethod -Uri ($url+'/api/status') -TimeoutSec 1;if($response.registry){$ready=$true;break}}catch{}
    }
}
if(-not $ready){Add-Type -AssemblyName System.Windows.Forms;[Windows.Forms.MessageBox]::Show('Preview 서버를 시작하지 못했습니다. .small-lab-runs\preview\server-error.log를 확인하세요.','Small Lab');exit 1}
Start-Process $url

} catch { Show-SmallLabLaunchError $Root $_.Exception.Message; exit 1 }
