export const windowsAclFunctions = String.raw`
$current = [Security.Principal.WindowsIdentity]::GetCurrent().User
$system = [Security.Principal.SecurityIdentifier]::new('S-1-5-18')
$administrators = [Security.Principal.SecurityIdentifier]::new('S-1-5-32-544')
$fullControl = [Security.AccessControl.FileSystemRights]::FullControl
$allow = [Security.AccessControl.AccessControlType]::Allow
$none = [Security.AccessControl.PropagationFlags]::None

function Add-PrivateRule($security, $identity, $inheritance) {
  $rule = [Security.AccessControl.FileSystemAccessRule]::new(
    $identity,
    $fullControl,
    $inheritance,
    $none,
    $allow
  )
  [void]$security.AddAccessRule($rule)
}

function Test-PrivateAcl($target, $directory) {
  $sections = [Security.AccessControl.AccessControlSections]::Access -bor
    [Security.AccessControl.AccessControlSections]::Owner
  $acl = if ($directory) {
    [IO.Directory]::GetAccessControl($target, $sections)
  } else {
    [IO.File]::GetAccessControl($target, $sections)
  }
  $owner = $acl.GetOwner([Security.Principal.SecurityIdentifier])
  # A file created by an elevated account is owned by the Administrators group, not the
  # user. That grants no access: the access rules still name only the user and SYSTEM,
  # and an administrator could take ownership regardless. Directories stay strict.
  $ownerMatches = $owner.Value -eq $current.Value -or
    (-not $directory -and $owner.Value -eq $administrators.Value)
  $inheritanceProtected = $acl.AreAccessRulesProtected
  $rules = $acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier])
  $expectedInheritance = if ($directory) {
    [Security.AccessControl.InheritanceFlags]::ContainerInherit -bor
      [Security.AccessControl.InheritanceFlags]::ObjectInherit
  } else {
    [Security.AccessControl.InheritanceFlags]::None
  }
  $seenCurrent = $false
  $seenSystem = $false
  $unexpected = 0

  foreach ($rule in $rules) {
    $identityExpected = $rule.IdentityReference.Value -eq $current.Value -or
      $rule.IdentityReference.Value -eq $system.Value
    $rightsExpected = $rule.FileSystemRights -eq $fullControl
    $inheritanceExpected = -not $directory -or
      ($rule.InheritanceFlags -eq $expectedInheritance -and
        $rule.PropagationFlags -eq $none)
    $ruleExpected = $identityExpected -and
      $rule.AccessControlType -eq $allow -and
      $rightsExpected -and
      $inheritanceExpected

    if (-not $ruleExpected) {
      $unexpected += 1
      continue
    }

    if ($rule.IdentityReference.Value -eq $current.Value) { $seenCurrent = $true }
    if ($rule.IdentityReference.Value -eq $system.Value) { $seenSystem = $true }
  }

  $missing = 0
  if (-not $seenCurrent) { $missing += 1 }
  if (-not $seenSystem) { $missing += 1 }
  $ok = $ownerMatches -and $unexpected -eq 0 -and $missing -eq 0 -and
    (-not $directory -or $inheritanceProtected)

  return [ordered]@{
    ok = [bool]$ok
    ownerMatches = [bool]$ownerMatches
    inheritanceProtected = [bool]$inheritanceProtected
    unexpectedAceCount = [int]$unexpected
    missingRuleCount = [int]$missing
  }
}
`;

const actionPrelude = String.raw`
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 2

$target = [Environment]::GetEnvironmentVariable('FRICTION_WINDOWS_ACL_TARGET', 'Process')
$action = [Environment]::GetEnvironmentVariable('FRICTION_WINDOWS_ACL_ACTION', 'Process')

if ([String]::IsNullOrWhiteSpace($target) -or [String]::IsNullOrWhiteSpace($action)) {
  throw 'missing-input'
}
`;

const actionBody = String.raw`
if ($action -eq 'secure-directory') {
  if (-not [IO.Directory]::Exists($target)) {
    throw 'wrong-kind'
  }

  $security = [Security.AccessControl.DirectorySecurity]::new()
  $security.SetOwner($current)
  $security.SetAccessRuleProtection($true, $false)
  $inheritance = [Security.AccessControl.InheritanceFlags]::ContainerInherit -bor
    [Security.AccessControl.InheritanceFlags]::ObjectInherit
  Add-PrivateRule $security $current $inheritance
  Add-PrivateRule $security $system $inheritance
  [IO.Directory]::SetAccessControl($target, $security)
  $action = 'verify-directory'
}

if ($action -eq 'secure-file') {
  if (-not [IO.File]::Exists($target)) {
    throw 'wrong-kind'
  }

  $security = [Security.AccessControl.FileSecurity]::new()
  $security.SetOwner($current)
  $security.SetAccessRuleProtection($true, $false)
  Add-PrivateRule $security $current ([Security.AccessControl.InheritanceFlags]::None)
  Add-PrivateRule $security $system ([Security.AccessControl.InheritanceFlags]::None)
  [IO.File]::SetAccessControl($target, $security)
  $action = 'verify-file'
}

$directory = $action -eq 'verify-directory'
$file = $action -eq 'verify-file'

if (-not $directory -and -not $file) {
  throw 'invalid-action'
}

if ($directory -and -not [IO.Directory]::Exists($target)) {
  throw 'wrong-kind'
}

if ($file -and -not [IO.File]::Exists($target)) {
  throw 'wrong-kind'
}

(Test-PrivateAcl $target $directory) | ConvertTo-Json -Compress
`;

export const windowsAclScript =
  `${actionPrelude}${windowsAclFunctions}${actionBody}`;
