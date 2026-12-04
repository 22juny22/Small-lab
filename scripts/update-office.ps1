param(
    [string]$StatePath = (Join-Path $env:LOCALAPPDATA 'SmallLab\office-state.json'),
    [Parameter(Mandatory=$true)][string]$Id,
    [ValidateSet('idle','working','waiting','blocked','done')][string]$Status,
    [string]$Task,
    [ValidateSet('desk','meeting','approval','handoff')][string]$Location
)
$ErrorActionPreference = 'Stop'
$state = Get-Content -LiteralPath $StatePath -Raw -Encoding UTF8 | ConvertFrom-Json
if ($state.Version -ne 1 -or $state.Members.Count -ne 25) { throw 'Unsupported office state.' }
$member = @($state.Members | Where-Object { $_.Id -eq $Id })
if ($member.Count -ne 1) { throw 'Unknown or duplicate member ID.' }
if (-not $member[0].Active) { throw 'This seat is vacant. Assign a worker in the office first.' }
if ($PSBoundParameters.ContainsKey('Status')) { $member[0].Status = $Status }
if ($PSBoundParameters.ContainsKey('Task')) { $member[0].Task = $Task }
if ($PSBoundParameters.ContainsKey('Location')) { $member[0].Location = $Location }
$json = $state | ConvertTo-Json -Depth 8
$stateAbsolute = (Resolve-Path -LiteralPath $StatePath).Path
$temporary = $stateAbsolute + '.' + [guid]::NewGuid().ToString('N') + '.tmp'
try {
    [IO.File]::WriteAllText($temporary, $json, (New-Object Text.UTF8Encoding($false)))
    [IO.File]::Replace($temporary, $stateAbsolute, $stateAbsolute + '.bak')
} finally {
    if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary }
}
Write-Output ('Updated ' + $Id + ': ' + $member[0].Status)
