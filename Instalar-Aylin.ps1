# Instalación/actualización única en Windows 10/11 x64.
# Ejecutar en PowerShell desde la raíz del repositorio. No requiere administrador.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$source = Join-Path $root 'desktop'
if (-not (Test-Path $source)) { throw 'Falta la carpeta desktop. Descarga el repositorio completo.' }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Instala Node.js 24 LTS antes de continuar.' }
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) { throw 'Instala pnpm 11 (npm install -g pnpm@11.24.0).' }
if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) { throw 'Instala Ollama para Windows y descarga un modelo. https://ollama.com/download/windows' }
if (Get-Process -Name Aylin -ErrorAction SilentlyContinue) { throw 'Cierra Aylin desde su icono de bandeja y vuelve a ejecutar el instalador.' }

# Keep user configuration, but prevent Ollama from dispatching inference to its own cloud.
$ollamaDir = Join-Path $HOME '.ollama'
New-Item -ItemType Directory -Force -Path $ollamaDir | Out-Null
$settingsFile = Join-Path $ollamaDir 'server.json'
$settings = [pscustomobject]@{}
if (Test-Path $settingsFile) {
  $settings = Get-Content -Raw -LiteralPath $settingsFile | ConvertFrom-Json
  if ($null -eq $settings -or $settings -isnot [pscustomobject]) { throw 'El archivo server.json de Ollama no contiene un objeto JSON. No se ha modificado.' }
}
$changed = $settings.disable_ollama_cloud -ne $true
if ($changed) {
  $settings | Add-Member -NotePropertyName disable_ollama_cloud -NotePropertyValue $true -Force
  if (Test-Path $settingsFile) { Copy-Item -LiteralPath $settingsFile -Destination "$settingsFile.aylin-backup" -Force }
  [System.IO.File]::WriteAllText($settingsFile, ($settings | ConvertTo-Json -Depth 50), (New-Object System.Text.UTF8Encoding($false)))
  if (Get-Process -Name 'ollama*' -ErrorAction SilentlyContinue) {
    Write-Host 'IMPORTANTE: Sal de Ollama desde la bandeja y vuelve a abrirlo desde Inicio antes de usar Aylin. Se ha desactivado su nube.' -ForegroundColor Yellow
  }
}

# Install and compile only during setup. Never use these commands to launch the app.
Push-Location $source
try {
  $env:SHERPAW_BUNDLE_MODELS = 'true'
  $env:NODE_OPTIONS = '--max-old-space-size=6144'
  $env:SENTRY_AUTH_TOKEN = ''
  $env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
  & pnpm install --frozen-lockfile
  if ($LASTEXITCODE -ne 0) { throw 'No se pudieron instalar las dependencias.' }
  & pnpm -F '@proj-airi/stage-tamagotchi' run build
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo compilar Aylin.' }
  & pnpm -F '@proj-airi/stage-tamagotchi' exec electron-builder --win --x64 --dir --publish never
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo empaquetar Aylin.exe.' }
} finally { Pop-Location }

$built = Join-Path $source 'apps\stage-tamagotchi\dist\win-unpacked'
if (-not (Test-Path (Join-Path $built 'Aylin.exe'))) { throw 'No se encontro Aylin.exe en la salida de compilacion.' }
$install = Join-Path $env:LOCALAPPDATA 'Programs\Aylin'
New-Item -ItemType Directory -Force -Path $install | Out-Null
Copy-Item -Path (Join-Path $built '*') -Destination $install -Recurse -Force
$exe = Join-Path $install 'Aylin.exe'
$wsh = New-Object -ComObject WScript.Shell
foreach ($link in @((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Aylin.lnk'), (Join-Path ([Environment]::GetFolderPath('Programs')) 'Aylin.lnk'))) {
  $shortcut = $wsh.CreateShortcut($link)
  $shortcut.TargetPath = $exe
  $shortcut.WorkingDirectory = $install
  $shortcut.IconLocation = "$exe,0"
  $shortcut.Save()
}
Write-Host 'Listo: abre Aylin desde Inicio o desde el acceso directo del escritorio. Ya puedes cerrar PowerShell.' -ForegroundColor Green
