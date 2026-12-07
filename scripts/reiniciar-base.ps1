# Reinicia la base reportes_institucionales con los datos de demostración
# (migraciones + seeders) y elimina las evidencias subidas.
# Uso: powershell -ExecutionPolicy Bypass -File scripts\reiniciar-base.ps1
$ErrorActionPreference = 'Stop'
$backend = Join-Path $PSScriptRoot '..\backend'
Push-Location $backend
try {
    php spark migrate:refresh --all -f
    if ($LASTEXITCODE -ne 0) { throw 'Falló migrate:refresh' }
    php spark db:seed DatabaseSeeder
    if ($LASTEXITCODE -ne 0) { throw 'Falló db:seed' }
    $evidencias = Join-Path $backend 'writable\uploads\evidencias'
    if (Test-Path $evidencias) { Remove-Item -Recurse -Force $evidencias }
    Write-Host 'Base reiniciada con los datos de demostracion.' -ForegroundColor Green
}
finally {
    Pop-Location
}
