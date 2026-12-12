#!/usr/bin/env bash
set -euo pipefail

TARGET_URL="${HEALTHCHECK_URL:-http://localhost/health}"
LOG_DIR="./logs"
LOG_FILE="${LOG_DIR}/healthcheck.log"

mkdir -p "$LOG_DIR"

TIMESTAMP=$(date +"%Y-%m-%d %H:%M:%S")
HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$TARGET_URL" || echo "000")

if [ "$HTTP_STATUS" -eq 200 ]; then
  echo "[$TIMESTAMP] OK: сервис доступен ($TARGET_URL), HTTP $HTTP_STATUS" | tee -a "$LOG_FILE"
  exit 0
else
  echo "[$TIMESTAMP] ERROR: сервис недоступен ($TARGET_URL), HTTP $HTTP_STATUS" | tee -a "$LOG_FILE"
  exit 1
fi
