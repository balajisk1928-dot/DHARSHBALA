import { INITIAL_PORTAL_SNAPSHOT, PortalSnapshot } from '../data/seedData';
import {
  ActivityRecord,
  Event,
  Member,
  MemberRole,
  PRStatus,
  PullRequestRecord,
  ReminderRecord,
} from '../models/ClubModels';

const LOCAL_OVERLAY_KEY = 'quadclubs_static_snapshot_v1';

export interface GitBranchInfo {
  name: string;
  hash: string;
  message: string;
}

function getLocalSnapshot(): PortalSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_OVERLAY_KEY);
    if (raw) {
      return JSON.parse(raw) as PortalSnapshot;
    }
  } catch {
    // Ignore storage errors
  }
  return structuredClone(INITIAL_PORTAL_SNAPSHOT);
}

function saveLocalSnapshot(snapshot: PortalSnapshot): void {
  try {
    localStorage.setItem(LOCAL_OVERLAY_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchPortalSnapshot(): Promise<{ data: PortalSnapshot; source: 'api' | 'static' }> {
  try {
    const res = await fetch('/api/portal', { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as PortalSnapshot;
        saveLocalSnapshot(data);
        return { data, source: 'api' };
      }
    }
  } catch {
    // Fall back to static snapshot for GitHub Pages hosting
  }

  try {
    const staticRes = await fetch('./data/portal-snapshot.json');
    if (staticRes.ok) {
      const staticData = (await staticRes.json()) as PortalSnapshot;
      const cached = localStorage.getItem(LOCAL_OVERLAY_KEY);
      if (cached) {
        return { data: JSON.parse(cached) as PortalSnapshot, source: 'static' };
      }
      saveLocalSnapshot(staticData);
      return { data: staticData, source: 'static' };
    }
  } catch {
    // Fallback to bundled seed
  }

  return { data: getLocalSnapshot(), source: 'static' };
}

export async function fetchActivitiesAsync(): Promise<ActivityRecord[]> {
  try {
    const res = await fetch('/api/activities');
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      return (await res.json()) as ActivityRecord[];
    }
  } catch {
    // Fallback
  }
  return getLocalSnapshot().activities;
}

export async function registerMemberApi(payload: {
  rollNo: string;
  fullName: string;
  email: string;
  department: string;
  year: number;
  clubId: string;
  role: MemberRole;
}): Promise<{ member: ReturnType<Member['toJSON']>; activity: ActivityRecord }> {
  try {
    const res = await fetch('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      return (await res.json()) as { member: ReturnType<Member['toJSON']>; activity: ActivityRecord };
    }
    if (res.status === 400) {
      const errBody = await res.json();
      throw new Error(errBody.error || 'Validation failed');
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'Validation failed') {
      throw err;
    }
  }

  // Static fallback persistence
  const snap = getLocalSnapshot();
  const member = new Member({
    ...payload,
    joinedAt: new Date().toISOString().slice(0, 10),
  }).toJSON();
  const club = snap.clubs.find((c) => c.id === member.clubId);
  const activity: ActivityRecord = {
    id: `act-${Date.now()}`,
    clubId: member.clubId,
    clubName: club?.name ?? member.clubId,
    summary: `Enrolled ${member.fullName} (${member.rollNo}) as ${member.role}`,
    actor: `${member.fullName} (${member.rollNo})`,
    timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    type: 'registration',
  };
  snap.members.unshift(member);
  snap.activities.unshift(activity);
  saveLocalSnapshot(snap);
  return { member, activity };
}

export async function removeMemberApi(rollNo: string, clubId: string): Promise<void> {
  try {
    const res = await fetch(`/api/members/${encodeURIComponent(rollNo)}?clubId=${encodeURIComponent(clubId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      return;
    }
  } catch {
    // Static fallback
  }
  const snap = getLocalSnapshot();
  snap.members = snap.members.filter(
    (m) => !(m.rollNo.toUpperCase() === rollNo.toUpperCase() && m.clubId === clubId)
  );
  saveLocalSnapshot(snap);
}

export async function rsvpEventApi(eventId: string) {
  try {
    const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/rsvp`, { method: 'POST' });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Static fallback
  }
  const snap = getLocalSnapshot();
  const idx = snap.events.findIndex((e) => e.id === eventId);
  if (idx !== -1) {
    const evt = new Event(snap.events[idx]);
    evt.registerAttendee();
    snap.events[idx] = evt.toJSON();
    saveLocalSnapshot(snap);
    return snap.events[idx];
  }
  throw new Error('Event not found');
}

export async function createPullRequestApi(payload: {
  clubId: string;
  title: string;
  author: string;
  authorRollNo: string;
  eventTitle: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  capacity: number;
  category: string;
}): Promise<PullRequestRecord> {
  try {
    const res = await fetch('/api/prs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      return (await res.json()) as PullRequestRecord;
    }
  } catch {
    // Static fallback
  }

  const snap = getLocalSnapshot();
  const club = snap.clubs.find((c) => c.id === payload.clubId) ?? snap.clubs[0];
  const nextNum = snap.prs.reduce((max, p) => Math.max(max, p.prNumber), 40) + 1;
  const pr: PullRequestRecord = {
    id: `pr-${nextNum}`,
    prNumber: nextNum,
    clubId: club.id,
    sourceBranch: club.branchName,
    targetBranch: 'main',
    title: payload.title,
    author: payload.author,
    authorRollNo: payload.authorRollNo.toUpperCase(),
    status: PRStatus.Open,
    createdAt: new Date().toISOString().slice(0, 10),
    proposedEvent: {
      clubId: club.id,
      title: payload.eventTitle,
      description: payload.description,
      date: payload.date,
      time: payload.time,
      venue: payload.venue,
      capacity: payload.capacity,
      category: payload.category,
      imageUrl: club.imageUrl,
    },
    reviewNotes: ['Submitted from club branch for faculty & council review.'],
  };
  snap.prs.unshift(pr);
  saveLocalSnapshot(snap);
  return pr;
}

export async function reviewPullRequestApi(
  prId: string,
  action: 'approve' | 'request_changes' | 'merge',
  note?: string
): Promise<{ pr: PullRequestRecord; events: PortalSnapshot['events']; activities: PortalSnapshot['activities'] }> {
  try {
    const res = await fetch(`/api/prs/${encodeURIComponent(prId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, note }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Static fallback
  }

  const snap = getLocalSnapshot();
  const idx = snap.prs.findIndex((p) => p.id === prId);
  if (idx === -1) throw new Error('PR not found');
  const pr = snap.prs[idx];
  if (note && note.trim()) pr.reviewNotes.push(note.trim());
  if (action === 'request_changes') pr.status = PRStatus.ChangesRequested;
  if (action === 'approve') pr.status = PRStatus.Approved;
  if (action === 'merge') {
    pr.status = PRStatus.Merged;
    snap.events.unshift({
      id: `evt-${pr.id}-${Date.now()}`,
      ...pr.proposedEvent,
      registeredCount: 1,
    });
  }
  snap.prs[idx] = pr;
  saveLocalSnapshot(snap);
  return { pr, events: snap.events, activities: snap.activities };
}

export async function runReminderScriptApi(): Promise<{ reminders: ReminderRecord[]; scriptOutput: string }> {
  try {
    const res = await fetch('/api/reminders/run', { method: 'POST' });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Static fallback
  }

  const snap = getLocalSnapshot();
  const generated: ReminderRecord[] = snap.events
    .map((e) => new Event(e))
    .filter((e) => e.isUpcoming())
    .map((evt) => {
      const club = snap.clubs.find((c) => c.id === evt.clubId);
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
  snap.reminders = generated;
  saveLocalSnapshot(snap);
  return {
    reminders: generated,
    scriptOutput: `[generate_reminders.sh] Generated ${generated.length} upcoming event reminder dispatches.`,
  };
}

export async function fetchGitBranchesApi(): Promise<{ initialized: boolean; branches: GitBranchInfo[] }> {
  try {
    const res = await fetch('/api/git/branches');
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      return await res.json();
    }
  } catch {
    // Static fallback
  }

  const snap = getLocalSnapshot();
  return {
    initialized: true,
    branches: [
      { name: 'main', hash: 'f8d21a0', message: 'Release QuadClubs portal v1.0 with GitHub Pages workflow' },
      ...snap.clubs.map((c, i) => ({
        name: c.branchName,
        hash: `c${i + 3}a71b${i}`,
        message: `Club module config, roster rules, and event specs for ${c.name}`,
      })),
    ],
  };
}
