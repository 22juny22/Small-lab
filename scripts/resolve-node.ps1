function Resolve-SmallLabNode([string]$ProjectRoot) {
    $candidates=@()
    if($env:SMALL_LAB_NODE){$candidates += $env:SMALL_LAB_NODE}
    $candidates += (Join-Path $ProjectRoot 'runtime\node.exe')
    $command=Get-Command node -ErrorAction SilentlyContinue
    if($command){$candidates += $command.Source}
    $runtimeFile=Join-Path $ProjectRoot '.small-lab-runs\node-runtime.json'
    if(Test-Path -LiteralPath $runtimeFile){try{$candidates += (Get-Content -LiteralPath $runtimeFile -Raw | ConvertFrom-Json).node}catch{}}
    foreach($candidate in $candidates){if($candidate -and (Test-Path -LiteralPath $candidate)){return $candidate}}
    $packages=Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue
    foreach($package in $packages){$candidate=Join-Path $package.InstallLocation 'dependencies\node\bin\node.exe';if(Test-Path -LiteralPath $candidate){return $candidate}}
    throw 'Node.js 실행 파일을 찾지 못했습니다. Small Lab 실행 환경을 확인해 주세요.'
}
function Show-SmallLabLaunchError([string]$ProjectRoot,[string]$Message){
    $directory=Join-Path $ProjectRoot '.small-lab-runs\launch';New-Item -ItemType Directory -Force -Path $directory | Out-Null
    Add-Content -LiteralPath (Join-Path $directory 'errors.log') -Value ((Get-Date -Format o)+' '+$Message)
    Add-Type -AssemblyName System.Windows.Forms
    [Windows.Forms.MessageBox]::Show($Message,'Small Lab 실행 오류') | Out-Null
}
