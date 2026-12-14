import React, { useState } from 'react';
import { Play, Clock, Terminal } from 'lucide-react';
import { ClubData, ReminderRecord } from '../models/ClubModels';

interface AutomationConsoleProps {
  clubs: ClubData[];
  reminders: ReminderRecord[];
  onRunReminders: () => Promise<{ reminders: ReminderRecord[]; scriptOutput: string }>;
}

const GENERATE_REMINDERS_PREVIEW = `#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")/.." && pwd)"
DATA_FILE="$ROOT_DIR/data/portal-state.json"
TODAY="$(date +%Y-%m-%d)"
OUTPUT_LOG="$ROOT_DIR/logs/reminders_\${TODAY}.log"

node -e '
const fs = require("fs");
const data = JSON.parse(fs.readFileSync(process.argv[1], "utf-8"));
const upcoming = data.events.filter(e => new Date(e.date) >= new Date());
for (const evt of upcoming) {
  console.log(\`[REMINDER] \${evt.date} \${evt.time} | \${evt.title} @ \${evt.venue}\`);
}
' "$DATA_FILE" | tee -a "$OUTPUT_LOG"`;

const CRON_CONFIG_PREVIEW = `# EX9: Schedule Weekly Meeting Alerts with Cron
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

# Weekly club meeting digest — Every Monday at 09:00 AM
0 9 * * 1 cd /app/applet && /bin/bash scripts/weekly_alert.sh >> logs/weekly_meeting_alerts.log 2>&1

# Automated event reminder generation — Daily at 08:00 AM
0 8 * * * cd /app/applet && /bin/bash scripts/generate_reminders.sh >> logs/cron_reminders.log 2>&1`;

export const AutomationConsole: React.FC<AutomationConsoleProps> = ({
  clubs,
  reminders,
  onRunReminders,
}) => {
  const [running, setRunning] = useState(false);
  const [scriptLog, setScriptLog] = useState<string>(
    'Click "Run generate_reminders.sh" to execute the bash automation against current upcoming events.'
  );

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await onRunReminders();
      setScriptLog(res.scriptOutput || 'Reminder generation completed successfully.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-6 py-10 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 mb-2">
            Shell Reminder Automation · Cron Weekly Digests · TypeScript Deliverables
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Reminder Scripts & Cron Scheduling
          </h1>
        </div>
        <button
          type="button"
          onClick={handleRun}
          disabled={running}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer border-0 inline-flex items-center gap-2"
        >
          <Play className="w-4 h-4" />
          <span>{running ? 'Running Script...' : 'Run generate_reminders.sh'}</span>
        </button>
      </div>

      {/* EX8: Shell Script Runner + Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <Terminal className="w-4 h-4 text-slate-500" />
              <span>scripts/generate_reminders.sh</span>
            </h2>
            <span className="text-xs text-slate-500">Bash Automation</span>
          </div>
          <pre className="bg-slate-950 text-slate-100 rounded-xl p-4 text-xs font-mono-tabular overflow-x-auto leading-relaxed m-0">
            {GENERATE_REMINDERS_PREVIEW}
          </pre>
          <div>
            <p className="text-xs font-semibold text-slate-600 mb-1.5">Execution Output</p>
            <pre className="bg-slate-900 text-emerald-300 rounded-xl p-3.5 text-xs font-mono-tabular overflow-x-auto leading-relaxed m-0 whitespace-pre-wrap">
              {scriptLog}
            </pre>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-2">
            <h2 className="text-base font-bold text-slate-900">Generated Reminder Dispatches</h2>
            <span className="text-xs text-slate-500 tabular-nums">{reminders.length} queued</span>
          </div>
          <div className="divide-y divide-slate-100">
            {reminders.map((rem) => (
              <div key={rem.id} className="py-3.5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                  <span className="font-medium text-slate-700">{rem.clubName}</span>
                  <span className="font-mono-tabular">{rem.scheduledDate}</span>
                </div>
                <p className="text-sm text-slate-900 mb-1">{rem.message}</p>
                <p className="text-xs text-slate-500">{rem.channel}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* EX9: Cron Configuration & Weekly Meeting Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-500" />
            <span>cron/weekly_meeting_alerts.cron</span>
          </h2>
          <pre className="bg-slate-950 text-slate-100 rounded-xl p-4 text-xs font-mono-tabular overflow-x-auto leading-relaxed m-0">
            {CRON_CONFIG_PREVIEW}
          </pre>
          <p className="text-xs text-slate-500">
            Install locally via <code className="font-mono-tabular">crontab cron/weekly_meeting_alerts.cron</code> to dispatch Monday morning club assembly alerts.
          </p>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Weekly Meeting Alert Schedule
            </h2>
            <span className="text-xs text-slate-500">scripts/weekly_alert.sh</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Club</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Room</th>
                  <th className="py-3 px-4">Lead</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {clubs.map((club) => (
                  <tr key={club.id}>
                    <td className="py-3 px-4 font-medium text-slate-900">{club.name}</td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-700">
                      {club.meetingSchedule}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{club.room}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{club.leadName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
