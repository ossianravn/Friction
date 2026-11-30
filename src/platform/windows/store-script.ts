import { windowsAclFunctions } from "./acl-script.js";
import { windowsInspectionFunctions } from "./reparse-script.js";

const prelude = String.raw`
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 2
`;

// One launch answers everything a command needs to know about the private store:
// ancestors are plain directories, and each store directory is either missing or a
// plain directory whose ACL is private. Files are covered by the directory ACL they
// inherit; the optional audit lists the ones whose own ACL has since been broadened.
const body = String.raw`
$ancestors = @()
foreach ($component in (Read-PathList 'FRICTION_WINDOWS_PATH_COMPONENTS')) {
  $ancestors += Get-PathInspection $component
}

$directories = @()
foreach ($directory in (Read-PathList 'FRICTION_WINDOWS_STORE_DIRECTORIES')) {
  $inspection = Get-PathInspection $directory
  $private = $false

  if ($inspection['kind'] -eq 'directory' -and -not $inspection['reparsePoint']) {
    $private = [bool](Test-PrivateAcl $directory $true)['ok']
  }

  $inspection['private'] = $private
  $directories += $inspection
}

$audit = $null
$auditTarget = [Environment]::GetEnvironmentVariable('FRICTION_WINDOWS_AUDIT_DIRECTORY', 'Process')

if (-not [String]::IsNullOrWhiteSpace($auditTarget) -and [IO.Directory]::Exists($auditTarget)) {
  $fileCount = 0
  $unsafeCount = 0

  foreach ($entry in [IO.Directory]::EnumerateFileSystemEntries($auditTarget)) {
    $fileCount += 1
    $attributes = [IO.File]::GetAttributes($entry)
    $plainFile = ($attributes -band [IO.FileAttributes]::ReparsePoint) -eq 0 -and
      ($attributes -band [IO.FileAttributes]::Directory) -eq 0

    if (-not $plainFile -or -not (Test-PrivateAcl $entry $false)['ok']) {
      $unsafeCount += 1
    }
  }

  $audit = [ordered]@{ fileCount = [int]$fileCount; unsafeCount = [int]$unsafeCount }
}

[ordered]@{
  ancestors = @($ancestors)
  directories = @($directories)
  audit = $audit
} | ConvertTo-Json -Compress -Depth 3
`;

export const windowsStoreScript =
  `${prelude}${windowsInspectionFunctions}${windowsAclFunctions}${body}`;
