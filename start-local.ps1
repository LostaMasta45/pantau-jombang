$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
node node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port 3012
