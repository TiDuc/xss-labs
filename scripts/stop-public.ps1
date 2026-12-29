# Tắt link public của XSS Lab. Lab vẫn chạy ở máy (http://localhost:<HUB_PORT>).
#   powershell -ExecutionPolicy Bypass -File scripts\stop-public.ps1          # tắt Funnel, đưa PUBLIC_URL về localhost
#   powershell -ExecutionPolicy Bypass -File scripts\stop-public.ps1 -All     # tắt luôn cả Docker stack
# Bật lại bằng start-public.ps1: link vẫn là link cũ (không đổi).
param([switch]$All)
$dir = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $dir ".env"
$ts = "C:\Program Files\Tailscale\tailscale.exe"

# CHỈ tắt cổng 8443 (cổng XSS Lab). KHÔNG đụng 443 — đó là của sqli-labs, phải để nguyên.
if (Test-Path $ts) {
  & $ts funnel --https=8443 off | Out-Null
  "Đã tắt link public của XSS Lab (Tailscale Funnel cổng 8443). sqli-labs (443) không bị ảnh hưởng."
}

if (Test-Path $envFile) {
  $port = "3000"
  $line = Get-Content $envFile -Encoding UTF8 | Where-Object { $_ -match "^HUB_PORT=" } | Select-Object -First 1
  if ($line -and $line.Substring(9).Trim()) { $port = $line.Substring(9).Trim() }
  $lines = @(Get-Content $envFile -Encoding UTF8 | ForEach-Object {
    if ($_ -match "^PUBLIC_URL=") { "PUBLIC_URL=http://localhost:$port" } else { $_ }
  })
  [IO.File]::WriteAllLines($envFile, $lines)
  Push-Location $dir
  try {
    if ($All) { docker compose down } else { docker compose up -d hub | Out-Null }
  } finally { Pop-Location }
  if ($All) { "Đã tắt toàn bộ lab." } else { "Lab vẫn chạy ở http://localhost:$port" }
}
