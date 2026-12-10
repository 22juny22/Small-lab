param([string]$StatePath)
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
if(-not $StatePath){$localState=Join-Path $projectRoot '.small-lab-runs\office\office-state.json';$StatePath=if(Test-Path -LiteralPath $localState){$localState}else{Join-Path $env:LOCALAPPDATA 'SmallLab\office-state.json'}}
$stateAbsolute=(Resolve-Path -LiteralPath $StatePath).Path
$original=[IO.File]::ReadAllText($stateAbsolute,[Text.Encoding]::UTF8)
$state=$original | ConvertFrom-Json
if($state.Version -ne 1 -or $state.Members.Count -ne 25){throw 'Unsupported office state.'}
$targets=@{ 'operations-2'=@{Role='Scheduler';Name='Scheduler'}; 'experiment-0'=@{Role='Recorder';Name='Research Recorder'} }
foreach($memberId in $targets.Keys){
 $members=@($state.Members | Where-Object Id -EQ $memberId)
 if($members.Count -ne 1 -or $members[0].Role -ne $targets[$memberId].Role){throw ('Worker seat mismatch: '+$memberId)}
 $member=$members[0]
 if(-not $member.Active){$member.Active=$true;$member.Name=$targets[$memberId].Name;$member.Status='idle';$member.Location='desk'}
 if([string]::IsNullOrEmpty($member.Folder)){$member.Folder=$projectRoot}
}
$temporary=$stateAbsolute+'.'+[Guid]::NewGuid().ToString('N')+'.tmp'
$backup=$stateAbsolute+'.before-worker-seating.'+[DateTime]::Now.ToString('yyyyMMdd-HHmmssfff')+'.bak'
try{
 if([IO.File]::ReadAllText($stateAbsolute,[Text.Encoding]::UTF8) -ne $original){throw 'Office state changed; reload before updating.'}
 [IO.File]::WriteAllText($temporary,($state|ConvertTo-Json -Depth 10),[Text.UTF8Encoding]::new($false))
 [IO.File]::Replace($temporary,$stateAbsolute,$backup)
 $saved=Get-Content -LiteralPath $stateAbsolute -Raw -Encoding utf8 | ConvertFrom-Json
 foreach($m in $saved.Members){if(-not $targets.ContainsKey($m.Id)){$prior=($original|ConvertFrom-Json).Members|Where-Object Id -EQ $m.Id;if(($m|ConvertTo-Json -Compress) -ne ($prior|ConvertTo-Json -Compress)){throw ('Unexpected other member change: '+$m.Id)}}}
 $saved.Members | Where-Object {$targets.ContainsKey($_.Id)} | Select-Object Id,Name,Role,Active,Status,Location
}finally{if(Test-Path -LiteralPath $temporary){Remove-Item -LiteralPath $temporary}}
