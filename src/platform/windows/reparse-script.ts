export const windowsInspectionFunctions = String.raw`
function Get-PathInspection($component) {
  try {
    $item = Get-Item -LiteralPath $component -Force
    $attributes = [IO.FileAttributes]$item.Attributes
    $reparse = ($attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0
    $kind = if ($item.PSIsContainer) {
      'directory'
    } elseif (($attributes -band [IO.FileAttributes]::Directory) -eq 0) {
      'file'
    } else {
      'other'
    }
    return [ordered]@{
      exists = $true
      kind = $kind
      reparsePoint = [bool]$reparse
    }
  } catch {
    if ($_.CategoryInfo.Category -ne [Management.Automation.ErrorCategory]::ObjectNotFound) {
      throw
    }

    return [ordered]@{
      exists = $false
      kind = 'missing'
      reparsePoint = $false
    }
  }
}

function Read-PathList($name) {
  $json = [Environment]::GetEnvironmentVariable($name, 'Process')

  if ([String]::IsNullOrWhiteSpace($json)) {
    throw 'missing-input'
  }

  $paths = @()
  foreach ($entry in ($json | ConvertFrom-Json)) {
    $paths += [string]$entry
  }

  return ,$paths
}
`;

const prelude = String.raw`
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 2
`;

const body = String.raw`
$results = @()

foreach ($component in (Read-PathList 'FRICTION_WINDOWS_PATH_COMPONENTS')) {
  $results += Get-PathInspection $component
}

[ordered]@{ items = @($results) } | ConvertTo-Json -Compress -Depth 3
`;

export const windowsReparseScript =
  `${prelude}${windowsInspectionFunctions}${body}`;
