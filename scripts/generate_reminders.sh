#!/usr/bin/env bash
# EX8: Automate Event Reminder Generation with a Shell Script
# Reads upcoming club events from data/portal-state.json (or public/data/portal-snapshot.json)
# and generates timestamped reminder dispatches in logs/.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA_FILE="$ROOT_DIR/data/portal-state.json"
FALLBACK_FILE="$ROOT_DIR/public/data/portal-snapshot.json"
LOG_DIR="$ROOT_DIR/logs"
TODAY="$(date +%Y-%m-%d)"
OUTPUT_LOG="$LOG_DIR/reminders_${TODAY}.log"

mkdir -p "$LOG_DIR"

SOURCE_JSON="$DATA_FILE"
if [[ ! -f "$SOURCE_JSON" ]]; then
  SOURCE_JSON="$FALLBACK_FILE"
fi

if [[ ! -f "$SOURCE_JSON" ]]; then
  echo "Error: No event dataset found at $DATA_FILE or $FALLBACK_FILE" >&2
  exit 1
fi

{
  echo "============================================================"
  echo "QuadClubs Event Reminder Dispatch — $TODAY"
  echo "Source: $SOURCE_JSON"
  echo "============================================================"
} > "$OUTPUT_LOG"

node -e '
const fs = require("fs");
const data = JSON.parse(fs.readFileSync(process.argv[1], "utf-8"));
const clubs = new Map((data.clubs || []).map(c => [c.id, c.name]));
const now = new Date();
const upcoming = (data.events || []).filter(evt => new Date(`${evt.date}T23:59:59`) >= now);

if (upcoming.length === 0) {
  console.log("No upcoming events scheduled.");
  process.exit(0);
}

for (const evt of upcoming) {
  const clubName = clubs.get(evt.clubId) || evt.clubId;
  const remaining = Math.max(0, evt.capacity - evt.registeredCount);
  console.log(`[REMINDER] ${evt.date} ${evt.time} | ${clubName} -> "${evt.title}" @ ${evt.venue} (${remaining} spots left)`);
}
' "$SOURCE_JSON" | tee -a "$OUTPUT_LOG"

echo "Saved reminder log to $OUTPUT_LOG"
