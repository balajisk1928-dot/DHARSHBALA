/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { TopBar, PortalTab } from './components/TopBar';
import { ClubsDashboard } from './components/ClubsDashboard';
import { EventsShowcase } from './components/EventsShowcase';
import { RegistrationForm } from './components/RegistrationForm';
import { DynamicDirectory } from './components/DynamicDirectory';
import { WorkflowsAndGitHub } from './components/WorkflowsAndGitHub';
import { AutomationConsole } from './components/AutomationConsole';
import { INITIAL_PORTAL_SNAPSHOT, PortalSnapshot } from './data/seedData';
import { MemberRole } from './models/ClubModels';
import {
  GitBranchInfo,
  createPullRequestApi,
  fetchActivitiesAsync,
  fetchGitBranchesApi,
  fetchPortalSnapshot,
  registerMemberApi,
  removeMemberApi,
  reviewPullRequestApi,
  rsvpEventApi,
  runReminderScriptApi,
} from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [snapshot, setSnapshot] = useState<PortalSnapshot>(INITIAL_PORTAL_SNAPSHOT);
  const [branches, setBranches] = useState<GitBranchInfo[]>([]);
  const [dataSource, setDataSource] = useState<'api' | 'static'>('api');
  const [initialLoading, setInitialLoading] = useState<boolean>(true);
  const [loadingActivities, setLoadingActivities] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [directoryClubFilter, setDirectoryClubFilter] = useState<string>('all');
  const [registerClubId, setRegisterClubId] = useState<string>('');

  const loadPortal = useCallback(async () => {
    setInitialLoading(true);
    setLoadError(null);
    try {
      const [portalRes, gitRes] = await Promise.all([
        fetchPortalSnapshot(),
        fetchGitBranchesApi(),
      ]);
      setSnapshot(portalRes.data);
      setDataSource(portalRes.source);
      setBranches(gitRes.branches);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load club portal data.');
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  const handleRefreshActivities = async () => {
    setLoadingActivities(true);
    try {
      const freshActivities = await fetchActivitiesAsync();
      setSnapshot((prev) => ({ ...prev, activities: freshActivities }));
    } finally {
      setLoadingActivities(false);
    }
  };

  const handleRegisterMember = async (payload: {
    rollNo: string;
    fullName: string;
    email: string;
    department: string;
    year: number;
    clubId: string;
    role: MemberRole;
  }) => {
    const res = await registerMemberApi(payload);
    setSnapshot((prev) => ({
      ...prev,
      members: [res.member, ...prev.members],
      activities: [res.activity, ...prev.activities],
    }));
  };

  const handleRemoveMember = async (rollNo: string, clubId: string) => {
    await removeMemberApi(rollNo, clubId);
    setSnapshot((prev) => ({
      ...prev,
      members: prev.members.filter(
        (m) => !(m.rollNo.toUpperCase() === rollNo.toUpperCase() && m.clubId === clubId)
      ),
    }));
  };

  const handleRsvpEvent = async (eventId: string) => {
    const updatedEvent = await rsvpEventApi(eventId);
    const freshActivities = await fetchActivitiesAsync();
    setSnapshot((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === eventId ? updatedEvent : e)),
      activities: freshActivities,
    }));
  };

  const handleCreatePR = async (payload: {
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
  }) => {
    const pr = await createPullRequestApi(payload);
    const freshActivities = await fetchActivitiesAsync();
    setSnapshot((prev) => ({
      ...prev,
      prs: [pr, ...prev.prs],
      activities: freshActivities,
    }));
  };

  const handleReviewPR = async (
    prId: string,
    action: 'approve' | 'request_changes' | 'merge',
    note?: string
  ) => {
    const res = await reviewPullRequestApi(prId, action, note);
    setSnapshot((prev) => ({
      ...prev,
      prs: prev.prs.map((p) => (p.id === prId ? res.pr : p)),
      events: res.events,
      activities: res.activities,
    }));
  };

  const handleRunReminders = async () => {
    const res = await runReminderScriptApi();
    const freshActivities = await fetchActivitiesAsync();
    setSnapshot((prev) => ({
      ...prev,
      reminders: res.reminders,
      activities: freshActivities,
    }));
    return res;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1">
        {loadError && (
          <div className="max-w-[1280px] mx-auto px-6 pt-6">
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900 flex items-center justify-between gap-4">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={loadPortal}
                className="text-xs font-semibold underline bg-transparent border-0 text-red-900 cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {initialLoading ? (
          <div className="max-w-[1280px] mx-auto px-6 py-12 space-y-6 animate-pulse">
            <div className="h-64 bg-slate-200 rounded-2xl" />
            <div className="grid grid-cols-4 gap-4">
              <div className="h-20 bg-slate-200 rounded-xl" />
              <div className="h-20 bg-slate-200 rounded-xl" />
              <div className="h-20 bg-slate-200 rounded-xl" />
              <div className="h-20 bg-slate-200 rounded-xl" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <ClubsDashboard
                clubs={snapshot.clubs}
                members={snapshot.members}
                events={snapshot.events}
                activities={snapshot.activities}
                prs={snapshot.prs}
                dataSource={dataSource}
                loadingActivities={loadingActivities}
                onRefreshActivities={handleRefreshActivities}
                onSelectClubDirectory={(clubId) => {
                  setDirectoryClubFilter(clubId);
                  setActiveTab('directory');
                }}
                onSelectClubRegister={(clubId) => {
                  setRegisterClubId(clubId);
                  setActiveTab('register');
                }}
                onNavigateEvents={() => setActiveTab('events')}
                onNavigateWorkflows={() => setActiveTab('workflows')}
              />
            )}

            {activeTab === 'events' && (
              <EventsShowcase
                clubs={snapshot.clubs}
                events={snapshot.events}
                onRsvpEvent={handleRsvpEvent}
              />
            )}

            {activeTab === 'directory' && (
              <DynamicDirectory
                clubs={snapshot.clubs}
                members={snapshot.members}
                events={snapshot.events}
                initialClubFilter={directoryClubFilter}
                onRemoveMember={handleRemoveMember}
                onNavigateRegister={() => setActiveTab('register')}
              />
            )}

            {activeTab === 'register' && (
              <RegistrationForm
                clubs={snapshot.clubs}
                members={snapshot.members}
                defaultClubId={registerClubId}
                onRegisterMember={handleRegisterMember}
                onNavigateDirectory={() => {
                  setDirectoryClubFilter('all');
                  setActiveTab('directory');
                }}
              />
            )}

            {activeTab === 'workflows' && (
              <WorkflowsAndGitHub
                clubs={snapshot.clubs}
                branches={branches}
                prs={snapshot.prs}
                onCreatePR={handleCreatePR}
                onReviewPR={handleReviewPR}
              />
            )}

            {activeTab === 'automation' && (
              <AutomationConsole
                clubs={snapshot.clubs}
                reminders={snapshot.reminders}
                onRunReminders={handleRunReminders}
              />
            )}
          </>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-[1280px] mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>QuadClubs · Student Affairs & Campus Chapters Portal</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('workflows')}
              className="hover:text-slate-900 bg-transparent border-0 p-0 cursor-pointer text-slate-500"
            >
              Git Branches & PRs
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('automation')}
              className="hover:text-slate-900 bg-transparent border-0 p-0 cursor-pointer text-slate-500"
            >
              Shell & Cron Scripts
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className="hover:text-slate-900 bg-transparent border-0 p-0 cursor-pointer text-slate-500"
            >
              Club Registration
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
