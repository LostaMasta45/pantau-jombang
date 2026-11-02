param([switch]$DiagnosticTls)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if ($DiagnosticTls) {
  Write-Warning 'Local diagnostic preview: the CCTV source certificate expired on 22 October 2026. TLS exception is development-only. Do not expose this server to a network.'
  $env:CCTV_LOCAL_DIAGNOSTIC_TLS = '1'
} else {
  $env:CCTV_LOCAL_DIAGNOSTIC_TLS = '0'
}
node node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port 3012
