#!/usr/bin/env bash
# EX9: Weekly Meeting Alert Dispatcher executed by Cron
# Summarizes weekly club meeting rooms and schedules from the club registry.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SOURCE_JSON="$ROOT_DIR/data/portal-state.json"
if [[ ! -f "$SOURCE_JSON" ]]; then
  SOURCE_JSON="$ROOT_DIR/public/data/portal-snapshot.json"
fi

echo "[WEEKLY DIGEST] $(date -u +%Y-%m-%dT%H:%M:%SZ)"
node -e '
const fs = require("fs");
const data = JSON.parse(fs.readFileSync(process.argv[1], "utf-8"));
for (const club of data.clubs || []) {
  console.log(`- ${club.name} (${club.branchName}): ${club.meetingSchedule} at ${club.room} | Lead: ${club.leadName}`);
}
' "$SOURCE_JSON"
