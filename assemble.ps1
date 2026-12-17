# assemble.ps1: build the self-contained index.html in this folder from src/index.html.
#
#   pwsh -File assemble.ps1
#
# Adapted from TooToo's assemble.ps1. It does three things:
#   1. stamps <meta name="gubgub-built" content="YYYY-MM-DD HH:MM"> (Pacific), and adds a banner comment
#   2. inlines each stylesheet that points into src/
#   3. inlines each <script src="…"> that points into src/
# CDN tags (http:, https:, //) are left alone.

$ErrorActionPreference = 'Stop'

$src = Join-Path $PSScriptRoot 'src'
$html = [IO.File]::ReadAllText( ( Join-Path $src 'index.html' ) )

# 1. The build stamp: exactly one.
$stamp = '<meta name="gubgub-built" content="[^"]*">'
if ( ( [regex]::Matches( $html, $stamp ) ).Count -ne 1 ) { throw 'src/index.html needs exactly one gubgub-built meta' }
$built = [TimeZoneInfo]::ConvertTimeBySystemTimeZoneId( ( Get-Date ), 'Pacific Standard Time' ).ToString( 'yyyy-MM-dd HH:mm' )
$html = $html -replace $stamp, "<meta name=`"gubgub-built`" content=`"$built`">"

$doctype = '<!doctype html>'
if ( -not $html.StartsWith( $doctype ) ) { throw "src/index.html must start with $doctype" }
$banner = "<!-- GubGub, built $built. Generated from src/ by assemble.ps1, so edit src/, not this file. -->"
$html = $doctype + "`n" + $banner + $html.Substring( $doctype.Length )

# Read one src/ file to inline. A literal closing tag in it would end the inline block early.
$readSourceFile = {
  param( [string] $path, [string] $closingTag )
  $file = Join-Path $src $path
  if ( -not ( Test-Path $file ) ) { throw "src/index.html refers to a missing file: src/$path" }
  $text = [IO.File]::ReadAllText( $file )
  if ( $text -match "(?i)$closingTag" ) { throw "src/$path contains '$closingTag'. Split the string, e.g. '<' + '/script>'" }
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

[IO.File]::WriteAllText( ( Join-Path $PSScriptRoot 'index.html' ), $html, [Text.UTF8Encoding]::new( $false ) )
Write-Host "assemble: wrote index.html ($( ( $html -split "`n" ).Count ) lines)"
