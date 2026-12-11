$ErrorActionPreference = 'Stop'

$trackedFiles = & git ls-files --cached --others --exclude-standard
if ($LASTEXITCODE -ne 0) {
  throw 'Could not enumerate source-controlled files.'
}

$secretAssignment = '(?im)^\s*SUPABASE_SERVICE_ROLE_KEY\s*=\s*(?!\s*(?:#|$))\S+'
$secretPrefix = '(?i)sb_secret_[A-Za-z0-9_-]{16,}'
$legacyJwt = '(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+'
$foundPaths = @()

foreach ($file in $trackedFiles) {
  if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
    continue
  }

  $content = Get-Content -LiteralPath $file -Raw -ErrorAction Stop
  if ($content -match $secretAssignment -or $content -match $secretPrefix) {
    $foundPaths += $file
    continue
  }

  foreach ($candidate in [regex]::Matches($content, $legacyJwt)) {
    $payload = $candidate.Value.Split('.')[1].Replace('-', '+').Replace('_', '/')
    switch ($payload.Length % 4) {
      2 { $payload += '==' }
      3 { $payload += '=' }
    }

    try {
      $json = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($payload))
      $claims = $json | ConvertFrom-Json -ErrorAction Stop
      if ($claims.role -eq 'service_role') {
        $foundPaths += $file
        break
      }
    } catch {
      continue
    }
  }
}

if ($foundPaths.Count -gt 0) {
  throw ('Potential service-role credentials found in tracked paths: ' + (($foundPaths | Select-Object -Unique) -join ', '))
}

Write-Output 'No service-role credentials found in source-controlled files.'
