import React, { useMemo, useState } from 'react';
import { RefreshCw, ArrowUpRight, Calendar, Users, GitBranch } from 'lucide-react';
import {
  ActivityRecord,
  Club,
  ClubData,
  Event,
  EventData,
  Member,
  MemberData,
  PRStatus,
  PullRequestRecord,
} from '../models/ClubModels';

interface ClubsDashboardProps {
  clubs: ClubData[];
  members: MemberData[];
  events: EventData[];
  activities: ActivityRecord[];
  prs: PullRequestRecord[];
  dataSource: 'api' | 'static';
  loadingActivities: boolean;
  onRefreshActivities: () => Promise<void>;
  onSelectClubDirectory: (clubId: string) => void;
  onSelectClubRegister: (clubId: string) => void;
  onNavigateEvents: () => void;
  onNavigateWorkflows: () => void;
}

export const ClubsDashboard: React.FC<ClubsDashboardProps> = ({
  clubs,
  members,
  events,
  activities,
  prs,
  dataSource,
  loadingActivities,
  onRefreshActivities,
  onSelectClubDirectory,
  onSelectClubRegister,
  onNavigateEvents,
  onNavigateWorkflows,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const clubInstances = useMemo(() => {
    const memberInstances = members.map((m) => new Member(m));
    const eventInstances = events.map((e) => new Event(e));
    return clubs.map((c) => new Club(c, memberInstances, eventInstances));
  }, [clubs, members, events]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(clubs.map((c) => c.category)));
    return ['All', ...unique];
  }, [clubs]);

  const filteredClubs = useMemo(() => {
    if (selectedCategory === 'All') return clubInstances;
    return clubInstances.filter((c) => c.category === selectedCategory);
  }, [clubInstances, selectedCategory]);

  const openPrCount = useMemo(
    () => prs.filter((p) => p.status === PRStatus.Open || p.status === PRStatus.Approved).length,
    [prs]
  );

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-10">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-8">
          <div>
            <p className="text-sm text-slate-500 mb-3">
              Student Affairs Council · Fall 2026 Registry · {dataSource === 'api' ? 'Live REST API' : 'Static Snapshot'}
            </p>
            <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] mb-4">
              Campus Club Governance & Activity Hub
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-6">
              Coordinate student chapters, validate roll-based memberships, publish approved events
              through branch pull requests, and automate weekly schedule reminders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onNavigateEvents}
              className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer border-0"
            >
              Explore Upcoming Events
            </button>
            <button
              type="button"
              onClick={onNavigateWorkflows}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer border-0 inline-flex items-center gap-1.5"
            >
              <span>Review Activity PRs</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[280px]">
          {!failedImages['hero'] ? (
            <img
              src="/src/assets/images/hero_campus_commons_1797185058386.jpg"
              alt="Students collaborating inside the sunlit campus innovation commons"
              referrerPolicy="no-referrer"
              onError={() => setFailedImages((prev) => ({ ...prev, hero: true }))}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full min-h-[280px] bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 flex flex-col justify-end p-8 text-white">
              <p className="text-lg font-semibold">Student Innovation Commons</p>
              <p className="text-sm text-slate-300">Five active chapters operating across engineering, design, optics, and humanities.</p>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent pointer-events-none" />
          <div className="absolute bottom-0 inset-x-0 p-6 text-white">
            <p className="text-xs text-slate-200 mb-1">
              North Quad Commons · Weekly Chapter Assemblies
            </p>
            <p className="text-base font-medium text-white">
              5 chartered student modules synced across Git branches & automated cron digests
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section aria-label="Portal summary metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Active Clubs</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{clubs.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Enrolled Members</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{members.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Upcoming Events</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{events.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs text-slate-500 mb-1">Pending Activity PRs</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{openPrCount}</p>
        </div>
      </section>

      {/* EX3: CSS Grid Clubs Dashboard */}
      <section className="clubs-dashboard-grid">
        {/* Main 8-Column Clubs Grid */}
        <div className="clubs-dashboard-main space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Chartered Clubs Directory</h2>
              <p className="text-sm text-slate-600">
                Responsive CSS Grid dashboard powered by TypeScript Club & Member models.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border-0 ${
                    selectedCategory === cat
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 bg-transparent'
                  }`}
                >
                  {cat === 'All' ? 'All Chapters' : cat.split('&')[0].trim()}
                </button>
              ))}
            </div>
          </div>

          <div className="clubs-cards-grid">
            {filteredClubs.map((club) => {
              const showPhoto = club.imageUrl && !failedImages[club.id];
              return (
                <article
                  key={club.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div>
                    {showPhoto ? (
                      <div className="h-44 w-full overflow-hidden bg-slate-100">
                        <img
                          src={club.imageUrl}
                          alt={`${club.name} studio`}
                          referrerPolicy="no-referrer"
                          onError={() => setFailedImages((prev) => ({ ...prev, [club.id]: true }))}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-44 w-full bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200 border-b border-slate-200 p-5 flex flex-col justify-between">
                        <span className="text-xs font-mono-tabular text-slate-500">
                          {club.getBranchName()}
                        </span>
                        <div>
                          <p className="text-xs text-slate-500 mb-1">{club.category}</p>
                          <p className="text-xl font-bold text-slate-900 font-display leading-snug">
                            {club.name}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="p-5">
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                        <span>{club.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{club.getBranchName()}</span>
                      </div>

                      <h3 className="text-lg font-semibold text-slate-900 mb-1.5">{club.name}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed mb-4">
                        {club.description}
                      </p>

                      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="tabular-nums">{club.members.length} members</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="tabular-nums">
                            {club.getUpcomingEvents().length} upcoming
                          </span>
                        </div>
                        <div className="col-span-2 text-slate-500 truncate">
                          {club.meetingSchedule} · {club.room}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectClubDirectory(club.id)}
                      className="text-xs font-semibold text-slate-700 hover:text-slate-900 bg-transparent border-0 p-0 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      View Roster
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectClubRegister(club.id)}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800 bg-transparent border-0 p-0 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Join Club
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Aside 4-Column Asynchronous REST Activity Feed (EX6) */}
        <aside className="clubs-dashboard-aside bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Club Activity Stream</h2>
              <p className="text-xs text-slate-500">Fetched asynchronously from /api/activities</p>
            </div>
            <button
              type="button"
              onClick={onRefreshActivities}
              disabled={loadingActivities}
              aria-label="Refresh club activities"
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer bg-white"
            >
              <RefreshCw className={`w-4 h-4 ${loadingActivities ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {loadingActivities ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="py-3.5 space-y-2 animate-pulse">
                  <div className="h-3 bg-slate-200 rounded w-1/3" />
                  <div className="h-4 bg-slate-100 rounded w-5/6" />
                </div>
              ))
            ) : activities.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">No recent club activity recorded.</p>
            ) : (
              activities.slice(0, 7).map((act) => (
                <div key={act.id} className="py-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                    <span className="font-medium text-slate-700 truncate">{act.clubName}</span>
                    <span className="font-mono-tabular shrink-0">{act.timestamp}</span>
                  </div>
                  <p className="text-sm text-slate-800 leading-snug mb-1">{act.summary}</p>
                  <p className="text-xs text-slate-500">{act.actor}</p>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5" />
              <span>5 module branches synced</span>
            </span>
            <button
              type="button"
              onClick={onNavigateWorkflows}
              className="font-semibold text-blue-700 hover:text-blue-800 bg-transparent border-0 p-0 cursor-pointer"
            >
              Inspect PRs
            </button>
          </div>
        </aside>
      </section>
    </div>
  );
};
