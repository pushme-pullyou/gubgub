# assemble.ps1: build one self-contained GubGub from src/index.html.
#
#   pwsh -File assemble.ps1              # app/index.html: the latest build, stamped 'dev'
#   pwsh -File assemble.ps1 -Release r2  # releases/r2/index.html, and releases/latest.json
#
# Adapted from TooToo's assemble.ps1. It does three things:
#   1. stamps the release and the build time (Pacific), and adds a banner comment
#   2. inlines each stylesheet that points into src/
#   3. inlines each <script src="…"> that points into src/
# CDN tags (http:, https:, //) are left alone.
# The index.html in the top folder is a TooToo that shows this repo's files. This script doesn't touch it.

param( [string] $Release = 'dev' )

$ErrorActionPreference = 'Stop'

if ( $Release -notmatch '^(dev|r[1-9]\d*)$' ) { throw "Release must be 'dev' or rN, e.g. r2 (got '$Release')" }
$place = if ( $Release -eq 'dev' ) { 'app' } else { "releases/$Release" }
$folder = Join-Path $PSScriptRoot $place
if ( $Release -ne 'dev' -and ( Test-Path $folder ) ) { throw "$Release exists already. A release is never changed: use the next number" }

$src = Join-Path $PSScriptRoot 'src'
$html = [IO.File]::ReadAllText( ( Join-Path $src 'index.html' ) )

# 1. The stamps: exactly one of each.
$built = [TimeZoneInfo]::ConvertTimeBySystemTimeZoneId( ( Get-Date ), 'Pacific Standard Time' ).ToString( 'yyyy-MM-dd HH:mm' )
foreach ( $stamp in @( @{ Name = 'gubgub-release'; Value = $Release }, @{ Name = 'gubgub-built'; Value = $built } ) ) {
  $tag = "<meta name=`"$( $stamp.Name )`" content=`"[^`"]*`">"
  if ( ( [regex]::Matches( $html, $tag ) ).Count -ne 1 ) { throw "src/index.html needs exactly one $( $stamp.Name ) meta" }
  $html = $html -replace $tag, "<meta name=`"$( $stamp.Name )`" content=`"$( $stamp.Value )`">"
}

$doctype = '<!doctype html>'
if ( -not $html.StartsWith( $doctype ) ) { throw "src/index.html must start with $doctype" }
$banner = "<!-- GubGub $Release, built $built. Generated from https://github.com/pushme-pullyou/gubgub. Edit only the settings block below: updates replace everything else. -->"
$html = $doctype + "`n" + $banner + $html.Substring( $doctype.Length )

# Read one src/ file to inline, refusing text that would break the page or an update.
$readSourceFile = {
  param( [string] $path, [string] $closingTag )
  $file = Join-Path $src $path
  if ( -not ( Test-Path $file ) ) { throw "src/index.html refers to a missing file: src/$path" }
  $text = [IO.File]::ReadAllText( $file )
  # A literal closing tag would end the inline block early.
  if ( $text -match "(?i)$closingTag" ) { throw "src/$path contains '$closingTag'. Split the string, e.g. '<' + '/script>'" }
  # A literal marker would give the page two settings blocks.
  if ( $text -match 'GUBGUB-CONFIG-(START|END)' ) { throw "src/$path contains a settings marker. Build the string from parts, e.g. 'GUBGUB-CONFIG-' + 'START'" }
  return $text.TrimEnd()
}

$isLocal = { param( [string] $url ) $url -notmatch '^(https?:)?//' }

# 2. Stylesheets, before scripts: a tag written inside an inlined script is never touched.
$html = $html -replace '<link rel="stylesheet" href="([^"]+)">', {
  $path = $_.Groups[ 1 ].Value
  if ( -not ( & $isLocal $path ) ) { return $_.Value }
  "<style>/* src/$path */`n" + ( & $readSourceFile $path '</style' ) + "`n</style>"
}

# 3. Scripts.
$html = $html -replace '<script src="([^"]+)"></script>', {
  $path = $_.Groups[ 1 ].Value
  if ( -not ( & $isLocal $path ) ) { return $_.Value }
  "<script>/* src/$path */`n" + ( & $readSourceFile $path '</script' ) + "`n</script>"
}

$utf8 = [Text.UTF8Encoding]::new( $false )
New-Item -ItemType Directory -Force $folder | Out-Null
[IO.File]::WriteAllText( ( Join-Path $folder 'index.html' ), $html, $utf8 )
Write-Host "assemble: wrote $place/index.html ($( ( $html -split "`n" ).Count ) lines, $Release)"

# A release also moves the marker that every copy's update check reads.
if ( $Release -ne 'dev' ) {
  $latest = [ordered] @{
    release = $Release
    date    = $built.Substring( 0, 10 )
    url     = "https://pushme-pullyou.github.io/gubgub/releases/$Release/index.html"
    notes   = 'https://github.com/pushme-pullyou/gubgub#changelog'
  }
  [IO.File]::WriteAllText( ( Join-Path $PSScriptRoot 'releases/latest.json' ), ( $latest | ConvertTo-Json ) + "`n", $utf8 )
  Write-Host 'assemble: wrote releases/latest.json'
}
