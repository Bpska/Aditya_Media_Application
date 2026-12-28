#!/bin/sh
# Automated PostgreSQL backup with retention (#18).
# Cron (daily 02:30):  30 2 * * * /opt/Aditya_Media_Application/scripts/backup-db.sh >> /var/log/am-backup.log 2>&1
set -eu
cd "$(dirname "$0")/.."
BACKUP_DIR="${BACKUP_DIR:-/opt/backups/aditya_media}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
STAMP="$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"
OUT="$BACKUP_DIR/aditya_media_$STAMP.sql.gz"

docker exec aditya_postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --clean --if-exists' | gzip -9 > "$OUT"
[ -s "$OUT" ] || { echo "Backup empty, aborting"; rm -f "$OUT"; exit 1; }
gzip -t "$OUT"
find "$BACKUP_DIR" -name 'aditya_media_*.sql.gz' -mtime +"$RETENTION_DAYS" -delete
echo "[$(date -Is)] Backup OK: $OUT ($(du -h "$OUT" | cut -f1))"

# Optional off-site copy: set BACKUP_S3_URI (needs aws cli) 
if [ -n "${BACKUP_S3_URI:-}" ] && command -v aws >/dev/null 2>&1; then
  aws s3 cp "$OUT" "$BACKUP_S3_URI/" --only-show-errors && echo "Uploaded to $BACKUP_S3_URI"
fi
