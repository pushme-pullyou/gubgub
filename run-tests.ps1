# run-tests.ps1: assemble, run the suite in headless Chrome on src/ and on the build,
# then report line counts against the size budget (SPEC.md §7), and whether src/shared/ still matches TooToo.
#
#   pwsh -File run-tests.ps1               src/, then app/index.html
#   pwsh -File run-tests.ps1 -Release r2   that release, without building anything
#
# Exits non-zero when any test fails or a run prints no "PASS n / FAIL n" line.

param( [string] $Release = '' )

$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
if ( -not ( Test-Path $chrome ) ) { throw "Chrome not found at $chrome" }

if ( -not $Release ) { & ( Join-Path $root 'assemble.ps1' ) }

$testsUrl = ( [Uri] ( Join-Path $root 'tests\index.html' ) ).AbsoluteUri
$failed = $false

Write-Host ''
$runs = if ( $Release ) { @( @{ Name = $Release; Query = "?build=releases/$Release" } ) } else { @( @{ Name = 'src'; Query = '' }, @{ Name = 'build'; Query = '?build=app' } ) }
foreach ( $run in $runs ) {
  $out = Join-Path $env:TEMP "gubgub-tests-$( $run.Name ).html"
  Remove-Item $out -ErrorAction SilentlyContinue
  # Chrome's own log noise goes to stderr, so it is kept out of the report.
  # A test that never settles keeps the page busy, so Chrome is stopped after 60 s of real time.
  $process = Start-Process $chrome -NoNewWindow -PassThru -RedirectStandardOutput $out -RedirectStandardError "$out.log" -ArgumentList `
    '--headless=new', '--disable-gpu', "--user-data-dir=`"$env:TEMP\gubgub-headless`"", '--window-size=1200,800', `
    '--allow-file-access-from-files', '--virtual-time-budget=10000', '--dump-dom', "$testsUrl$( $run.Query )"
  if ( -not $process.WaitForExit( 60000 ) ) { $process.Kill( $true ); Write-Host "$( $run.Name ): stopped after 60 s" }

  $result = Select-String -Path $out -Pattern 'PASS \d+ / FAIL \d+' | Select-Object -First 1
  if ( -not $result ) {
    # Tests are listed as they finish, so the last one shows where the run stalled.
    $last = [regex]::Matches( ( Get-Content $out -Raw ), '<li class="\w+">(.*?)</li>' ) | Select-Object -Last 1
    $after = if ( $last ) { "stalled after: $( $last.Groups[ 1 ].Value )" } else { 'no tests finished' }
    Write-Host ( '{0,-8} no PASS / FAIL line, {1} (see {2})' -f $run.Name, $after, $out )
    $failed = $true
    continue
  }
  $line = $result.Matches[ 0 ].Value
  Write-Host ( '{0,-8} {1}' -f $run.Name, $line )
  if ( $line -notmatch 'FAIL 0$' ) { $failed = $true }

  # Show the names of failing tests.
  $html = Get-Content $out -Raw
  foreach ( $match in [regex]::Matches( $html, '<li class="fail">(.*?)</li>' ) ) {
    Write-Host "         $( $match.Groups[ 1 ].Value )"
  }
}

# Line counts: per file at most about 300; GubGub's own JS + CSS (not shared/) at most about 1,600.
Write-Host ''
Write-Host 'Line counts (src/):'
$total = 0
$srcFolder = Join-Path $root 'src'
foreach ( $file in Get-ChildItem $srcFolder -Recurse -File | Sort-Object FullName ) {
  $lines = @( Get-Content $file.FullName ).Count
  $relative = [IO.Path]::GetRelativePath( $srcFolder, $file.FullName ) -replace '\\', '/'
  $flag = if ( $lines -gt 300 ) { '  over 300' } else { '' }
  Write-Host ( '  {0,5}  {1}{2}' -f $lines, $relative, $flag )
  if ( $file.Extension -in '.js', '.css' -and $relative -notlike 'shared/*' ) { $total += $lines }
}
$flag = if ( $total -gt 1600 ) { '  OVER BUDGET' } else { '' }
Write-Host ( '  GubGub''s own JS + CSS: {0} / 1600{1}' -f $total, $flag )

# src/shared/ is copied from TooToo by hand, so say when the two differ. Only a warning: TooToo may be ahead on purpose.
Write-Host ''
$shared = Join-Path $srcFolder 'shared'
$tootoo = Join-Path $root '../pushme-pullyou-tootoo/src'
if ( -not ( Test-Path $tootoo ) ) {
  Write-Host 'Shared files: not compared, because there is no pushme-pullyou-tootoo folder beside this one'
} else {
  # Line endings don't count as a difference.
  $read = { param( [string] $path ) [IO.File]::ReadAllText( $path ).Replace( "`r`n", "`n" ) }
  $copies = Get-ChildItem $shared -Recurse -File | Where-Object Name -ne 'README.md'
  $different = foreach ( $copy in $copies ) {
    $relative = [IO.Path]::GetRelativePath( $shared, $copy.FullName ) -replace '\\', '/'
    $original = Join-Path $tootoo $relative
    if ( -not ( Test-Path $original ) ) { "$relative (gone from TooToo)" }
    elseif ( ( & $read $copy.FullName ) -cne ( & $read $original ) ) { $relative }
  }
  if ( $different ) {
    Write-Host "Shared files: $( @( $different ).Count ) of $( $copies.Count ) differ from TooToo's src/ (see src/shared/README.md)"
    $different | ForEach-Object { Write-Host "  DIFFERENT  $_" }
  } else { Write-Host "Shared files: all $( $copies.Count ) match TooToo's src/" }
}

exit $( if ( $failed ) { 1 } else { 0 } )
