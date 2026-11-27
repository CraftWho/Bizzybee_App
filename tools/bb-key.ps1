# Nov 26 2026 (Craft): save your BizzyBee API key on this PC, for tools/bb-api.mjs.
# The key is typed here by you (hidden while you paste). It is saved in a file that only your Windows login can
# open, outside the project, so it can never be committed. It is never shown again and never put in a chat.
#   Save:    double-click tools\bb-key.cmd
#   Remove:  tools\bb-key.cmd remove
param([string]$Action = 'save')
$dir = Join-Path $env:APPDATA 'BizzyBee'
$file = Join-Path $dir 'api-key.dat'
if ($Action -eq 'remove') {
    if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file -Confirm:$false; Write-Host 'The saved key was removed from this PC.' }
    else { Write-Host 'No key was saved on this PC.' }
    exit 0
}
Write-Host 'Make a key on your phone: BizzyBee > Settings > Account & cloud > API. Pick "write".'
$secure = Read-Host 'Paste the key here and press Enter (it stays hidden)' -AsSecureString
$plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
if ($plain.Trim() -notmatch '^bbk_[A-Za-z0-9_-]{32}$') { Write-Host 'That does not look like a BizzyBee key (it starts with bbk_). Nothing was saved.'; exit 1 }
New-Item -ItemType Directory -Force -Path $dir | Out-Null
(ConvertTo-SecureString $plain.Trim() -AsPlainText -Force) | ConvertFrom-SecureString | Set-Content -Encoding ascii -LiteralPath $file
$plain = $null
Write-Host 'Saved. Only your Windows login can open it. You can close this window.'
