$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$dir = Join-Path $root 'docs/readme'
$logo = Join-Path $root 'public/images/branding/ALISTO logo.png'
function ImageUri($path, $mime) {
    return 'data:' + $mime + ';base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($path))
}
if (-not (Test-Path $logo)) { throw "Original logo not found: $logo" }
$logoUri = ImageUri $logo 'image/png'
$header = [IO.File]::ReadAllText((Join-Path $dir 'farm-header.template.svg')).Replace('__LOGO__', $logoUri)
[IO.File]::WriteAllText((Join-Path $dir 'farm-header.svg'), $header)
foreach ($n in 1,2) {
    $photo = Join-Path $dir "dev-$n.jpg"
    if (-not (Test-Path $photo)) { Write-Host "DEV $n photo not present; retaining placeholder."; continue }
    $card = [IO.File]::ReadAllText((Join-Path $dir "dev-$n.template.svg")).Replace('__PHOTO__', (ImageUri $photo 'image/jpeg')).Replace('__LOGO__', $logoUri)
    [IO.File]::WriteAllText((Join-Path $dir "dev-$n.svg"), $card)
}
Write-Host 'README assets generated.'
