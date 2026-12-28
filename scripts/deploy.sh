#!/bin/sh
# Automated deploy with health-gated rollback (#15).
# Usage: ./scripts/deploy.sh
# Tags currently running images as :previous, builds new, migrates, waits for health,
# and rolls back to :previous images automatically if the backend never becomes healthy.
set -u
cd "$(dirname "$0")/.."
SERVICES="backend admin website"
PROJECT="$(basename "$PWD" | tr 'A-Z' 'a-z')"

echo "==> Backing up database"
./scripts/backup-db.sh || echo "WARN: backup failed, continuing"

echo "==> Tagging current images as :previous"
for s in $SERVICES; do
  docker image inspect "${PROJECT}-$s:latest" >/dev/null 2>&1 && docker tag "${PROJECT}-$s:latest" "${PROJECT}-$s:previous"
done

rollback() {
  echo "!! Deploy failed: rolling back to previous images"
  for s in $SERVICES; do
    docker image inspect "${PROJECT}-$s:previous" >/dev/null 2>&1 && docker tag "${PROJECT}-$s:previous" "${PROJECT}-$s:latest"
  done
  docker compose up -d --no-build $SERVICES
  exit 1
}

docker compose up -d postgres redis || rollback
docker compose --profile migration run --rm migrate || rollback
docker compose build $SERVICES || rollback
docker compose up -d $SERVICES

echo "==> Waiting for backend health (up to 120s)"
i=0
while [ $i -lt 24 ]; do
  if docker exec aditya_backend wget -qO- http://127.0.0.1:5100/api/v1/health/ready >/dev/null 2>&1; then
    echo "==> Healthy. Deploy complete."
    docker compose ps
    exit 0
  fi
  i=$((i+1)); sleep 5
done
rollback
