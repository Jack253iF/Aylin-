# Instalación/actualización única en Windows 10/11 x64.
# Ejecutar en PowerShell desde la raíz del repositorio. No requiere administrador.
param([string]$InstallDir, [string]$DataHome, [switch]$NoShortcuts, [switch]$ConVozQwen)
$ErrorActionPreference = 'Stop'
if ($InstallDir -and ![IO.Path]::IsPathRooted($InstallDir)) { throw 'InstallDir debe ser una ruta absoluta.' }
if ($DataHome -and ![IO.Path]::IsPathRooted($DataHome)) { throw 'DataHome debe ser una ruta absoluta.' }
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
$oldCI = $env:CI
$oldNodeOptions = $env:NODE_OPTIONS
Push-Location $source
try {
  $env:CI = 'true'
  $version = (& pnpm --version | Select-Object -Last 1)
  if ($version -ne '11.24.0') { throw "Se requiere pnpm 11.24.0. Detectado $version. Ejecuta npm install -g pnpm@11.24.0." }
  $profileDir = [Environment]::GetFolderPath('UserProfile')
  if ($profileDir -and $profileDir -ne $env:USERPROFILE) {
    Write-Warning 'Perfil personalizado detectado. Turbo requiere el perfil original. Usa -DataHome para los datos de Aylin.'
  }
  $env:SHERPAW_BUNDLE_MODELS = 'true'
  $env:NODE_OPTIONS = '--max-old-space-size=6144'
  $env:SENTRY_AUTH_TOKEN = ''
  $env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
  Write-Host 'Preparando dependencias y paquetes con pnpm 11.24.0. Los enlaces iniciales de dist se verifican al terminar.'
  & pnpm install --frozen-lockfile
  if ($LASTEXITCODE -ne 0) { throw 'Fallo de pnpm install o build:packages. Si Turbo indica Global config path not found, usa el USERPROFILE original.' }
  foreach ($pkg in @('packages/cap-vite','packages/server-runtime','services/computer-use-mcp')) {
    if (!(Test-Path "$pkg/dist/bin/run.mjs")) {
      Write-Host "Preparando binario de $pkg"
      & pnpm --dir $pkg run build
      if ($LASTEXITCODE -ne 0 -or !(Test-Path "$pkg/dist/bin/run.mjs")) { throw "No se genero $pkg/dist/bin/run.mjs" }
    }
  }
  & pnpm -F '@proj-airi/stage-tamagotchi' run build
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo compilar Aylin.' }
  & pnpm -F '@proj-airi/stage-tamagotchi' exec electron-builder --win --x64 --dir --publish never
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo empaquetar Aylin.exe.' }
} finally { Pop-Location; $env:CI = $oldCI; $env:NODE_OPTIONS = $oldNodeOptions }

$built = Join-Path $source 'apps\stage-tamagotchi\dist\win-unpacked'
if (-not (Test-Path (Join-Path $built 'Aylin.exe'))) { throw 'No se encontro Aylin.exe en la salida de compilacion.' }
$install = if ($InstallDir) { [IO.Path]::GetFullPath($InstallDir) } else { Join-Path $env:LOCALAPPDATA 'Programs\Aylin' }
if ($install.TrimEnd('\') -eq ([IO.Path]::GetPathRoot($install)).TrimEnd('\')) { throw 'Elige una carpeta exclusiva para Aylin.' }
New-Item -ItemType Directory -Force -Path $install | Out-Null
Copy-Item -Path (Join-Path $built '*') -Destination $install -Recurse -Force
$exe = Join-Path $install 'Aylin.exe'
if ($DataHome) {
  $homePath = [IO.Path]::GetFullPath($DataHome)
  New-Item -ItemType Directory -Force -Path $homePath | Out-Null
  [IO.File]::WriteAllText((Join-Path $install 'aylin-home.txt'), $homePath, (New-Object System.Text.UTF8Encoding($false)))
}
$bank = Join-Path $install 'Dialogos-Aylin.txt'
# Solo actualizar el banco original intacto de 0.9.0.
if ((-not (Test-Path -LiteralPath $bank)) -or
    ((Get-FileHash -LiteralPath $bank -Algorithm SHA256).Hash -eq '4a1c7c85051f6d9e1b44ce56d0cf169e44d04b3a2a39fb79f521598b51575b62')) { Copy-Item -LiteralPath (Join-Path $root 'Dialogos-Aylin.txt') -Destination $bank }
$moduleDir = Join-Path $install 'companion'
New-Item -ItemType Directory -Force -Path $moduleDir | Out-Null
$backup = Join-Path $moduleDir ('respaldo-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
foreach ($file in @('bridge.mjs','discord-text.mjs','social-memory.mjs','policy.mjs','package.json','package-lock.json','voice.py','qwen_worker.py','controls.ps1','install.py')) {
  $old = Join-Path $moduleDir $file
  if ((Test-Path -LiteralPath $old) -and ((Get-FileHash -LiteralPath $old).Hash -ne (Get-FileHash -LiteralPath (Join-Path $root "companion\$file")).Hash)) {
    New-Item -ItemType Directory -Force -Path $backup | Out-Null
    Copy-Item -LiteralPath $old -Destination $backup
  }
  Copy-Item -LiteralPath (Join-Path $root "companion\$file") -Destination $moduleDir -Force
}
Push-Location $moduleDir
try {
  & npm.cmd ci --ignore-scripts --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { throw 'No se instalaron los componentes de Discord.' }
  if (-not (Test-Path '.\env\Scripts\python.exe')) {
    if (Get-Command py.exe -ErrorAction SilentlyContinue) { & py.exe -3.11 -m venv env }
    if (-not (Test-Path '.\env\Scripts\python.exe') -and (Get-Command python.exe -ErrorAction SilentlyContinue)) { & python.exe -m venv env }
    if (-not (Test-Path '.\env\Scripts\python.exe')) { throw 'Instala Python 3.11 x64 y vuelve a ejecutar el instalador.' }
  }
  & .\env\Scripts\python.exe -m pip install 'piper-tts==1.3.0' 'faster-whisper==1.2.1' 'huggingface-hub>=0.27,<1'
  if ($LASTEXITCODE -ne 0) { throw 'Error al instalar voz local. Usa Python 3.11 x64.' }
  & .\env\Scripts\python.exe -m pip install 'kokoro-onnx==0.4.9'
  if ($LASTEXITCODE -ne 0) { Write-Warning 'Kokoro no disponible. Selecciona Piper.' }
  & .\env\Scripts\python.exe install.py
  if ($LASTEXITCODE -ne 0) { throw 'No se pudieron descargar las voces y el reconocimiento local.' }
  & .\env\Scripts\python.exe -c "import faster_whisper, piper, numpy; from pathlib import Path; assert Path('asr/model.bin').is_file(), 'Whisper incompleto'"
  if ($LASTEXITCODE) { throw 'No se pudo validar el reconocimiento local de voz.' }
  if ($ConVozQwen) {
    & .\env\Scripts\python.exe -m venv qwen-env
    if ($LASTEXITCODE) { throw 'No se pudo crear el entorno para Qwen.' }
    $qp = '.\qwen-env\Scripts\python.exe'
    & $qp -m pip install torch==2.7.1 torchaudio==2.7.1 --index-url https://download.pytorch.org/whl/cu126
    if ($LASTEXITCODE) { throw 'Error al instalar PyTorch CUDA.' }
    & $qp -m pip install qwen-tts==0.1.1 soundfile
    if ($LASTEXITCODE) { throw 'Error al instalar Qwen3-TTS.' }
    & $qp -c "from huggingface_hub import snapshot_download; snapshot_download('Qwen/Qwen3-TTS-12Hz-0.6B-Base',local_dir='qwen-base')"
    if ($LASTEXITCODE) { throw 'No se descargó la voz Qwen.' }
    & $qp -c "import torch, soundfile, qwen_tts; assert torch.cuda.is_available(), 'CUDA no disponible'"
    if ($LASTEXITCODE) { throw 'Revisa el controlador NVIDIA o las dependencias de Qwen.' }
  }
} finally { Pop-Location }
if ($NoShortcuts) { Write-Host "Listo. Ejecutable en $exe"; return }
$wsh = New-Object -ComObject WScript.Shell
foreach ($link in @((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Aylin.lnk'), (Join-Path ([Environment]::GetFolderPath('Programs')) 'Aylin.lnk'))) {
  $shortcut = $wsh.CreateShortcut($link)
  $shortcut.TargetPath = $exe
  $shortcut.WorkingDirectory = $install
  $shortcut.IconLocation = "$exe,0"
  $shortcut.Save()
}
Write-Host 'Listo: abre Aylin desde Inicio o desde el acceso directo del escritorio. Ya puedes cerrar PowerShell.' -ForegroundColor Green
