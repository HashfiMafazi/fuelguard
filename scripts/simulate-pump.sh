#!/usr/bin/env bash
# Simulate a smart fuel dispenser streaming live telemetry.
# Pushes a random flow/level reading to the backend once per second.
# Usage:  ./scripts/simulate-pump.sh  [PUMP_ID]
set -euo pipefail

PUMP_ID="${1:-P-07}"
API="${API_URL:-http://localhost:3000}"
API_KEY="${API_KEY:-super-secret-pump-key-123}"

echo "Streaming telemetry for pump ${PUMP_ID} -> ${API}  (Ctrl+C to stop)"
while true; do
  flow="$(( RANDOM % 6 + 8 )).$(( RANDOM % 10 ))"   # 8.0 – 13.9 L/min
  level=$(( RANDOM % 30 + 60 ))                      # 60 – 89 %
  curl -s -X POST "${API}/telemetry" \
    -H "Content-Type: application/json" \
    -H "x-api-key: ${API_KEY}" \
    -d "{\"pumpId\": \"${PUMP_ID}\", \"flow\": ${flow}, \"level\": ${level}}" > /dev/null
  echo "pushed  pump=${PUMP_ID}  flow=${flow}  level=${level}"
  sleep 1
done
