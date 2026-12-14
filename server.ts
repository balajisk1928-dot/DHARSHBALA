import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { createServer as createViteServer } from 'vite';
import { INITIAL_PORTAL_SNAPSHOT, PortalSnapshot } from './src/data/seedData.ts';
import {
  ActivityRecord,
  Club,
  Event,
  Member,
  MemberRole,
  PRStatus,
  PullRequestRecord,
  ReminderRecord,
} from './src/models/ClubModels.ts';
import { validateRegistrationForm } from './src/utils/validation.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'portal-state.json');
const LOGS_DIR = path.resolve(process.cwd(), 'logs');

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
  }
}

function readState(): PortalSnapshot {
  ensureDirs();
  if (!fs.existsSync(STATE_FILE)) {
    fs.writeFileSync(STATE_FILE, JSON.stringify(INITIAL_PORTAL_SNAPSHOT, null, 2), 'utf-8');
    return structuredClone(INITIAL_PORTAL_SNAPSHOT);
  }
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf-8');
    return JSON.parse(raw) as PortalSnapshot;
  } catch {
    return structuredClone(INITIAL_PORTAL_SNAPSHOT);
  }
}

function writeState(snapshot: PortalSnapshot): void {
  ensureDirs();
  fs.writeFileSync(STATE_FILE, JSON.stringify(snapshot, null, 2), 'utf-8');
}

function formatNowTimestamp(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  // Initialize state file on startup
  readState();

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/portal', (_req: Request, res: Response) => {
    const state = readState();
    res.json(state);
  });

  app.get('/api/clubs', (_req: Request, res: Response) => {
    const state = readState();
    const clubs = state.clubs.map((clubData) => {
      const club = new Club(
        clubData,
        state.members.map((m) => new Member(m)),
        state.events.map((e) => new Event(e))
      );
      return {
        ...club.toJSON(),
        memberCount: club.members.length,
        eventCount: club.events.length,
        upcomingEventCount: club.getUpcomingEvents().length,
      };
    });
    res.json(clubs);
  });

  app.get('/api/members', (req: Request, res: Response) => {
    const state = readState();
    const clubId = typeof req.query.clubId === 'string' ? req.query.clubId : '';
    const members = clubId
      ? state.members.filter((m) => m.clubId === clubId)
      : state.members;
    res.json(members);
  });

  app.post('/api/members', (req: Request, res: Response) => {
    const state = readState();
    const { rollNo, fullName, email, department, year, clubId, role } = req.body ?? {};
    const validation = validateRegistrationForm(
      {
        rollNo: String(rollNo ?? ''),
        fullName: String(fullName ?? ''),
        email: String(email ?? ''),
        department: String(department ?? ''),
        year: String(year ?? ''),
        clubId: String(clubId ?? ''),
        role: String(role ?? ''),
      },
      state.clubs,
      state.members
    );

    if (!validation.isValid) {
      res.status(400).json({ error: 'Validation failed', errors: validation.errors });
      return;
    }

    const newMember = new Member({
      rollNo: String(rollNo),
      fullName: String(fullName),
      email: String(email),
      department: String(department),
      year: Number(year),
      clubId: String(clubId),
      role: role as MemberRole,
      joinedAt: new Date().toISOString().slice(0, 10),
    });

    const club = state.clubs.find((c) => c.id === newMember.clubId);
    state.members.unshift(newMember.toJSON());

    const activity: ActivityRecord = {
      id: `act-${Date.now()}`,
      clubId: newMember.clubId,
      clubName: club?.name ?? newMember.clubId,
      summary: `Enrolled ${newMember.fullName} (${newMember.rollNo}) as ${newMember.role}`,
      actor: newMember.getDisplaySignature(),
      timestamp: formatNowTimestamp(),
      type: 'registration',
    };
    state.activities.unshift(activity);
    writeState(state);

    res.status(201).json({ member: newMember.toJSON(), activity });
  });

  app.delete('/api/members/:rollNo', (req: Request, res: Response) => {
    const state = readState();
    const rollNo = String(req.params.rollNo).toUpperCase();
    const clubId = typeof req.query.clubId === 'string' ? req.query.clubId : '';
    const before = state.members.length;
    state.members = state.members.filter(
      (m) => !(m.rollNo.toUpperCase() === rollNo && (!clubId || m.clubId === clubId))
    );
    if (state.members.length === before) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }
    writeState(state);
    res.json({ deleted: rollNo });
  });

  app.get('/api/events', (req: Request, res: Response) => {
    const state = readState();
    const clubId = typeof req.query.clubId === 'string' ? req.query.clubId : '';
    const events = clubId
      ? state.events.filter((e) => e.clubId === clubId)
      : state.events;
    res.json(events);
  });

  app.post('/api/events/:id/rsvp', (req: Request, res: Response) => {
    const state = readState();
    const eventIdx = state.events.findIndex((e) => e.id === req.params.id);
    if (eventIdx === -1) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    const eventInstance = new Event(state.events[eventIdx]);
    if (!eventInstance.registerAttendee()) {
      res.status(409).json({ error: 'Event has reached maximum capacity' });
      return;
    }
    state.events[eventIdx] = eventInstance.toJSON();
    const club = state.clubs.find((c) => c.id === eventInstance.clubId);
    state.activities.unshift({
      id: `act-${Date.now()}`,
      clubId: eventInstance.clubId,
      clubName: club?.name ?? eventInstance.clubId,
      summary: `Confirmed RSVP seat for ${eventInstance.title} (${eventInstance.spotsRemaining()} spots left)`,
      actor: 'Portal Registration Desk',
      timestamp: formatNowTimestamp(),
      type: 'event',
    });
    writeState(state);
    res.json(state.events[eventIdx]);
  });

  app.get('/api/activities', (_req: Request, res: Response) => {
    const state = readState();
    res.json(state.activities);
  });

  app.get('/api/prs', (_req: Request, res: Response) => {
    const state = readState();
    res.json(state.prs);
  });

  app.post('/api/prs', (req: Request, res: Response) => {
    const state = readState();
    const { clubId, title, author, authorRollNo, eventTitle, description, date, time, venue, capacity, category } =
      req.body ?? {};

    const club = state.clubs.find((c) => c.id === clubId);
    if (!club || !title || !eventTitle || !date || !venue) {
      res.status(400).json({ error: 'Club, PR title, event title, date, and venue are required.' });
      return;
    }

    const nextPrNum = state.prs.reduce((max, p) => Math.max(max, p.prNumber), 40) + 1;
    const newPR: PullRequestRecord = {
      id: `pr-${nextPrNum}`,
      prNumber: nextPrNum,
      clubId: club.id,
      sourceBranch: club.branchName,
      targetBranch: 'main',
      title: String(title).trim(),
      author: String(author || club.leadName).trim(),
      authorRollNo: String(authorRollNo || '23CS100').trim().toUpperCase(),
      status: PRStatus.Open,
      createdAt: new Date().toISOString().slice(0, 10),
      proposedEvent: {
        clubId: club.id,
        title: String(eventTitle).trim(),
        description: String(description || 'Proposed club activity awaiting council review.').trim(),
        date: String(date),
        time: String(time || '17:00 – 18:30'),
        venue: String(venue).trim(),
        capacity: Math.max(10, Number(capacity) || 40),
        category: String(category || 'Club Activity').trim(),
        imageUrl: club.imageUrl,
      },
      reviewNotes: ['Submitted from club branch for faculty & council review.'],
    };

    state.prs.unshift(newPR);
    state.activities.unshift({
      id: `act-${Date.now()}`,
      clubId: club.id,
      clubName: club.name,
      summary: `Opened PR #${newPR.prNumber} (${newPR.sourceBranch} -> main): ${newPR.title}`,
      actor: `${newPR.author} (${newPR.authorRollNo})`,
      timestamp: formatNowTimestamp(),
      type: 'pr_merge',
    });
    writeState(state);
    res.status(201).json(newPR);
  });

  app.patch('/api/prs/:id', (req: Request, res: Response) => {
    const state = readState();
    const prIdx = state.prs.findIndex((p) => p.id === req.params.id);
    if (prIdx === -1) {
      res.status(404).json({ error: 'Pull request not found' });
      return;
    }
    const { action, note } = req.body ?? {};
    const pr = state.prs[prIdx];
    const club = state.clubs.find((c) => c.id === pr.clubId);

    if (note && String(note).trim()) {
      pr.reviewNotes.push(String(note).trim());
    }

    if (action === 'request_changes') {
      pr.status = PRStatus.ChangesRequested;
    } else if (action === 'approve') {
      pr.status = PRStatus.Approved;
    } else if (action === 'merge') {
      if (pr.status !== PRStatus.Merged) {
        pr.status = PRStatus.Merged;
        const createdEvent = new Event({
          id: `evt-${pr.id}-${Date.now()}`,
          clubId: pr.proposedEvent.clubId,
          title: pr.proposedEvent.title,
          description: pr.proposedEvent.description,
          date: pr.proposedEvent.date,
          time: pr.proposedEvent.time,
          venue: pr.proposedEvent.venue,
          capacity: pr.proposedEvent.capacity,
          registeredCount: 1,
          category: pr.proposedEvent.category,
          imageUrl: pr.proposedEvent.imageUrl,
        });
        state.events.unshift(createdEvent.toJSON());
        state.activities.unshift({
          id: `act-${Date.now()}`,
          clubId: pr.clubId,
          clubName: club?.name ?? pr.clubId,
          summary: `Merged PR #${pr.prNumber} into main and published "${createdEvent.title}"`,
          actor: 'Student Affairs Council',
          timestamp: formatNowTimestamp(),
          type: 'pr_merge',
        });
      }
    }

    state.prs[prIdx] = pr;
    writeState(state);
    res.json({ pr, events: state.events, activities: state.activities });
  });

  app.get('/api/reminders', (_req: Request, res: Response) => {
    const state = readState();
    res.json(state.reminders);
  });

  app.post('/api/reminders/run', (_req: Request, res: Response) => {
    const state = readState();
    let scriptOutput = '';
    const scriptPath = path.resolve(process.cwd(), 'scripts', 'generate_reminders.sh');

    try {
      if (fs.existsSync(scriptPath)) {
        scriptOutput = execSync(`bash "${scriptPath}"`, {
          cwd: process.cwd(),
          encoding: 'utf-8',
          timeout: 5000,
        });
      }
    } catch (err) {
      scriptOutput = err instanceof Error ? err.message : 'Shell script execution fallback used.';
    }

    const generated: ReminderRecord[] = state.events
      .map((e) => new Event(e))
      .filter((e) => e.isUpcoming())
      .map((evt) => {
        const club = state.clubs.find((c) => c.id === evt.clubId);
        return {
          id: `rem-${evt.id}-${Date.now()}`,
          eventId: evt.id,
          eventTitle: evt.title,
          clubName: club?.name ?? evt.clubId,
          scheduledDate: evt.date,
          channel: 'Shell Reminder Script (generate_reminders.sh)',
          message: `Reminder: ${evt.title} starts ${evt.date} (${evt.time}) at ${evt.venue} — ${evt.spotsRemaining()} spots left.`,
          generatedAt: new Date().toISOString(),
        };
      });

    state.reminders = generated;
    state.activities.unshift({
      id: `act-${Date.now()}`,
      clubId: 'coding',
      clubName: 'Campus Automation Runner',
      summary: `Executed generate_reminders.sh and queued ${generated.length} upcoming event alerts`,
      actor: 'Cron / Shell Automation',
      timestamp: formatNowTimestamp(),
      type: 'reminder',
    });
    writeState(state);

    res.json({ reminders: generated, scriptOutput: scriptOutput.trim() });
  });

  app.get('/api/git/branches', (_req: Request, res: Response) => {
    try {
      const branchesRaw = execSync(
        `git -c safe.directory="${process.cwd()}" branch --format="%(refname:short)|%(objectname:short)|%(subject)"`,
        {
          cwd: process.cwd(),
          encoding: 'utf-8',
        }
      );
      const branches = branchesRaw
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [name, hash, message] = line.split('|');
          return { name, hash, message };
        });
      res.json({ initialized: true, branches });
    } catch {
      const state = readState();
      res.json({
        initialized: false,
        branches: [
          { name: 'main', hash: 'a1b2c3d', message: 'Core student club portal release' },
          ...state.clubs.map((c, idx) => ({
            name: c.branchName,
            hash: `e${idx + 1}f9a2${idx}`,
            message: `Module configuration and events for ${c.name}`,
          })),
        ],
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QuadClubs server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
