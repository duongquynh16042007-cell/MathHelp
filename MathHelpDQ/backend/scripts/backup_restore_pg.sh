#!/usr/bin/env bash
# Use the backend Python environment with psycopg and compatible pg_dump/pg_restore binaries.
set -euo pipefail
umask 077
exec "${PYTHON:-python3}" "$(dirname "$0")/backup_restore_pg.py"
