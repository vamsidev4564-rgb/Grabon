$ErrorActionPreference = 'Stop'
$settingsFile = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\apps\api\.env'))

if (-not (Test-Path -LiteralPath $settingsFile -PathType Leaf)) {
    throw 'The local API settings file does not exist.'
}

$contents = [System.IO.File]::ReadAllText($settingsFile)
$setting = [regex]::Match($contents, '(?m)^MONGODB_URI=([^\r\n]*)')
if (-not $setting.Success -or -not $setting.Groups[1].Value.Contains('<db_password>')) {
    throw 'The local URI does not contain the Atlas password placeholder. No changes made.'
}

Write-Host 'Enter the password you created for the SmartDeals Atlas database user.'
$securePassword = Read-Host 'Atlas database password' -AsSecureString
$passwordPointer = [IntPtr]::Zero
try {
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    if ([string]::IsNullOrWhiteSpace($password)) {
        throw 'No password entered. No changes made.'
    }
    $encodedPassword = [Uri]::EscapeDataString($password)
    $newSetting = 'MONGODB_URI=' + $setting.Groups[1].Value.Replace('<db_password>', $encodedPassword)
    $updated = $contents.Substring(0, $setting.Index) + $newSetting + $contents.Substring($setting.Index + $setting.Length)
    [System.IO.File]::WriteAllText($settingsFile, $updated, [System.Text.UTF8Encoding]::new($false))
    Write-Host 'Saved locally. You can close this window and return to the chat.'
} finally {
    if ($passwordPointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    }
    $password = $null
    $encodedPassword = $null
    $newSetting = $null
    $updated = $null
    if ($securePassword) { $securePassword.Dispose() }
}
