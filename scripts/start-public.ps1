# Bật XSS Lab + link public cố định (Tailscale Funnel), rồi in link ra màn hình.
#
#   powershell -ExecutionPolicy Bypass -File scripts\start-public.ps1           # bật
#   powershell -ExecutionPolicy Bypass -File scripts\start-public.ps1 -Build    # build lại image sau khi sửa code
#
# Link dạng https://<tên-node>.<tailnet>.ts.net:8443, KHÔNG đổi. Dùng CHUNG node Tailscale với
# sqli-labs (không đổi tên node); XSS Lab ra cổng Funnel 8443, sqli-labs giữ 443, chạy song song được.
# Funnel lưu cấu hình trong dịch vụ Tailscale (tự chạy cùng Windows), nên khởi động lại máy là link tự sống lại.
param([switch]$Build)
$ErrorActionPreference = "Stop"
$dir = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $dir ".env"
$ts = "C:\Program Files\Tailscale\tailscale.exe"

if (-not (Test-Path $envFile)) {
  "Chưa có file .env. Chạy: copy .env.example .env  rồi điền các bí mật (xem README.md)."
  exit 1
}
if (-not (Test-Path $ts)) {
  "Chưa cài Tailscale. Cài: winget install --id Tailscale.Tailscale -e   rồi chạy lại script."
  exit 1
}

function Get-EnvValue([string]$name, [string]$default) {
  $line = Get-Content $envFile -Encoding UTF8 | Where-Object { $_ -match "^$name=" } | Select-Object -First 1
  if ($line) {
    $v = $line.Substring($name.Length + 1).Trim()
    if ($v) { return $v }
  }
  return $default
}

function Set-EnvValue([string]$name, [string]$value) {
  $found = $false
  $lines = @(Get-Content $envFile -Encoding UTF8 | ForEach-Object {
    if ($_ -match "^$name=") { $found = $true; "$name=$value" } else { $_ }
  })
  if (-not $found) { $lines += "$name=$value" }
  [IO.File]::WriteAllLines($envFile, $lines) # UTF-8 không BOM, docker compose đọc được
}

function Wait-Http([string]$url, [int]$seconds) {
  for ($i = 0; $i -lt $seconds; $i++) {
    try {
      $r = Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 5
      if ($r.StatusCode -eq 200) { return $true }
    } catch {}
    Start-Sleep -Seconds 1
  }
  return $false
}

$port = Get-EnvValue "HUB_PORT" "3000"

# 0. Sau khi bật máy, Docker Desktop có thể chưa chạy: bật nó và đợi engine sẵn sàng.
docker info *> $null
if ($LASTEXITCODE -ne 0) {
  $dd = @("$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe", "C:\Program Files\Docker\Docker\Docker Desktop.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $dd) { "Docker Desktop chưa chạy và không tìm thấy để bật. Mở Docker Desktop rồi chạy lại."; exit 1 }
  "Đang bật Docker Desktop..."
  Start-Process $dd
  for ($i = 0; $i -lt 90; $i++) { Start-Sleep -Seconds 2; docker info *> $null; if ($LASTEXITCODE -eq 0) { break } }
  if ($LASTEXITCODE -ne 0) { "Docker Desktop chưa sẵn sàng sau 3 phút. Xem cửa sổ Docker Desktop."; exit 1 }
}

# 1. Tailscale phải đang đăng nhập. Sau khi bật máy nó có thể kẹt ở "starting" (NoState): khởi động lại dịch vụ.
$status = & $ts status --json | ConvertFrom-Json
for ($i = 0; $i -lt 10 -and $status.BackendState -eq "NoState"; $i++) {
  Start-Sleep -Seconds 2
  $status = & $ts status --json | ConvertFrom-Json
}
if ($status.BackendState -eq "NoState") {
  "Tailscale kẹt lúc khởi động, đang khởi động lại dịch vụ..."
  try { Restart-Service Tailscale -Force -ErrorAction Stop } catch {
    "Không khởi động lại được (cần quyền admin). Chạy PowerShell 'Run as administrator': Restart-Service Tailscale"
    exit 1
  }
  for ($i = 0; $i -lt 30 -and $status.BackendState -ne "Running"; $i++) {
    Start-Sleep -Seconds 2
    $status = & $ts status --json | ConvertFrom-Json
  }
}
if ($status.BackendState -ne "Running") {
  "Tailscale chưa đăng nhập (trạng thái: $($status.BackendState)). Chạy:"
  "    & `"$ts`" up"
  "rồi mở link nó in ra để đăng nhập, xong chạy lại script."
  "(KHÔNG đặt --hostname: XSS Lab dùng chung node với sqli-labs, giữ nguyên tên để không hỏng link kia.)"
  exit 1
}
# Dùng chung một node Tailscale với sqli-labs: KHÔNG đổi tên node. XSS Lab ra cổng Funnel 8443
# để sqli-labs vẫn giữ cổng 443. Link dạng https://<tên-node>.<tailnet>.ts.net:8443
$FUNNEL_PORT = 8443
$url = "https://" + $status.Self.DNSName.TrimEnd(".") + ":$FUNNEL_PORT"

# 2. Docker stack.
Push-Location $dir
try {
  if ($Build) { docker compose up -d --build } else { docker compose up -d }
  if ($LASTEXITCODE -ne 0) { "docker compose up lỗi. Docker Desktop đã bật chưa?"; exit 1 }
} finally { Pop-Location }

# 3. Better Auth cần đúng địa chỉ public (cookie Secure, kiểm tra Origin).
if ((Get-EnvValue "PUBLIC_URL" "") -ne $url) {
  Set-EnvValue "PUBLIC_URL" $url
  Push-Location $dir
  try { docker compose up -d hub | Out-Null } finally { Pop-Location }
}
if (-not (Wait-Http "http://127.0.0.1:$port/api/health" 120)) {
  "Hub chưa chạy ở 127.0.0.1:$port. Xem: docker compose logs hub"
  exit 1
}

# 4. Funnel: cổng 8443 công khai -> hub (443 để dành cho sqli-labs). Trỏ thẳng 127.0.0.1.
& $ts funnel --bg --https=$FUNNEL_PORT "http://127.0.0.1:$port" | Out-Null
if ($LASTEXITCODE -ne 0) {
  "Bật Funnel lỗi. Chạy tay để xem: & `"$ts`" funnel --bg --https=$FUNNEL_PORT http://127.0.0.1:$port"
  "(Lần đầu Tailscale in một link để bật Funnel cho tài khoản, mở link đó rồi chạy lại script.)"
  exit 1
}

""
"Link public : $url   (cố định; chung node với sqli-labs, khác cổng)"
"Trên máy    : http://127.0.0.1:$port   (đăng nhập qua link public; link máy chỉ để xem nhanh)"
if (-not (Wait-Http "$url/api/health" 30)) {
  ""
  "Link chưa phản hồi. Lần đầu bật Funnel cần ~1 phút để cấp chứng chỉ HTTPS, đợi chút rồi mở lại."
}
