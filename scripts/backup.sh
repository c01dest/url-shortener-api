#!/usr/bin/env bash
set -euo pipefail

CONTAINER_NAME="${DB_CONTAINER:-shortener_postgres}"
DB_USER="${POSTGRES_USER:-shortener_user}"
DB_NAME="${POSTGRES_DB:-url_shortener}"
BACKUP_DIR="./backups"

mkdir -p "$BACKUP_DIR"

TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
BACKUP_FILE="${BACKUP_DIR}/backup_${DB_NAME}_${TIMESTAMP}.sql.gz"

echo "[$(date -Iseconds)] Запуск резервного копирования базы '${DB_NAME}' из контейнера '${CONTAINER_NAME}'..."

docker exec -t "$CONTAINER_NAME" pg_dump -U "$DB_USER" -d "$DB_NAME" | gzip > "$BACKUP_FILE"

echo "[$(date -Iseconds)] Дамп успешно сохранен: ${BACKUP_FILE}"
