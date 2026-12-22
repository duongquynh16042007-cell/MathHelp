# Use the same non-destructive verification path as Linux and CI.
param(
    [string]$SourcePgUrl = $env:SOURCE_PG_URL,
    [string]$RestoreTestPgUrl = $env:RESTORE_TEST_PG_URL,
    [string]$BackupDir = ".\backups",
    [int]$RetentionDays = 14
)
$ErrorActionPreference = "Stop"
$pythonExe = Join-Path $PSScriptRoot '..\.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $pythonExe)) { $pythonExe = 'python' }
$old = @($env:SOURCE_PG_URL, $env:RESTORE_TEST_PG_URL, $env:BACKUP_DIR, $env:RETENTION_DAYS)
try {
    $env:SOURCE_PG_URL = $SourcePgUrl
    $env:RESTORE_TEST_PG_URL = $RestoreTestPgUrl
    $env:BACKUP_DIR = $BackupDir
    $env:RETENTION_DAYS = "$RetentionDays"
    & $pythonExe (Join-Path $PSScriptRoot 'backup_restore_pg.py')
    if ($LASTEXITCODE -ne 0) { throw "PostgreSQL backup or restore verification failed." }
} finally {
    $env:SOURCE_PG_URL, $env:RESTORE_TEST_PG_URL, $env:BACKUP_DIR, $env:RETENTION_DAYS = $old
}
