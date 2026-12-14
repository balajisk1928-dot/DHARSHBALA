import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { ClubData, Event, EventData, Member, MemberData } from '../models/ClubModels';

interface DynamicDirectoryProps {
  clubs: ClubData[];
  members: MemberData[];
  events: EventData[];
  initialClubFilter?: string;
  onRemoveMember: (rollNo: string, clubId: string) => Promise<void>;
  onNavigateRegister: () => void;
}

export const DynamicDirectory: React.FC<DynamicDirectoryProps> = ({
  clubs,
  members,
  events,
  initialClubFilter = 'all',
  onRemoveMember,
  onNavigateRegister,
}) => {
  const [clubFilter, setClubFilter] = useState<string>(initialClubFilter || 'all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [domViewMode, setDomViewMode] = useState<'members' | 'events'>('members');
  const [removingKey, setRemovingKey] = useState<string | null>(null);

  // Ref container for EX5 native imperative DOM rendering
  const domContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialClubFilter) {
      setClubFilter(initialClubFilter);
    }
  }, [initialClubFilter]);

  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members
      .map((m) => new Member(m))
      .filter((m) => clubFilter === 'all' || m.clubId === clubFilter)
      .filter(
        (m) =>
          !q ||
          m.fullName.toLowerCase().includes(q) ||
          m.rollNo.toLowerCase().includes(q) ||
          m.role.toLowerCase().includes(q) ||
          m.department.toLowerCase().includes(q)
      );
  }, [members, clubFilter, searchQuery]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events
      .map((e) => new Event(e))
      .filter((e) => clubFilter === 'all' || e.clubId === clubFilter)
      .filter(
        (e) =>
          !q ||
          e.title.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q)
      );
  }, [events, clubFilter, searchQuery]);

  // EX5: Dynamically list club members and events using imperative browser DOM APIs
  useEffect(() => {
    const container = domContainerRef.current;
    if (!container) return;

    const fragment = document.createDocumentFragment();
    const listEl = document.createElement('ul');
    listEl.className = 'divide-y divide-slate-100 m-0 p-0 list-none';

    if (domViewMode === 'members') {
      if (filteredMembers.length === 0) {
        const emptyLi = document.createElement('li');
        emptyLi.className = 'py-6 text-sm text-slate-500 text-center';
        emptyLi.textContent = 'No matching club members in DOM list.';
        listEl.appendChild(emptyLi);
      } else {
        filteredMembers.forEach((member) => {
          const li = document.createElement('li');
          li.className = 'py-3 flex items-center justify-between gap-4';
          li.dataset.rollNo = member.rollNo;
          li.dataset.clubId = member.clubId;

          const left = document.createElement('div');
          const title = document.createElement('p');
          title.className = 'text-sm font-medium text-slate-900 m-0';
          title.textContent = member.getDisplaySignature();

          const sub = document.createElement('p');
          sub.className = 'text-xs text-slate-500 m-0 mt-0.5';
          const clubName = clubMap.get(member.clubId)?.name ?? member.clubId;
          sub.textContent = `${clubName} · ${member.department} · Year ${member.year}`;

          left.appendChild(title);
          left.appendChild(sub);

          const right = document.createElement('span');
          right.className = 'text-xs font-mono-tabular text-slate-500 shrink-0';
          right.textContent = `Joined ${member.joinedAt}`;

          li.appendChild(left);
          li.appendChild(right);
          listEl.appendChild(li);
        });
      }
    } else {
      if (filteredEvents.length === 0) {
        const emptyLi = document.createElement('li');
        emptyLi.className = 'py-6 text-sm text-slate-500 text-center';
        emptyLi.textContent = 'No matching club events in DOM list.';
        listEl.appendChild(emptyLi);
      } else {
        filteredEvents.forEach((evt) => {
          const li = document.createElement('li');
          li.className = 'py-3 flex items-center justify-between gap-4';
          li.dataset.eventId = evt.id;

          const left = document.createElement('div');
          const title = document.createElement('p');
          title.className = 'text-sm font-medium text-slate-900 m-0';
          title.textContent = evt.title;

          const sub = document.createElement('p');
          sub.className = 'text-xs text-slate-500 m-0 mt-0.5';
          const clubName = clubMap.get(evt.clubId)?.name ?? evt.clubId;
          sub.textContent = `${clubName} · ${evt.formatSchedule()}`;

          left.appendChild(title);
          left.appendChild(sub);

          const right = document.createElement('span');
          right.className = 'text-xs font-mono-tabular text-slate-600 shrink-0';
          right.textContent = `${evt.registeredCount}/${evt.capacity} seats`;

          li.appendChild(left);
          li.appendChild(right);
          listEl.appendChild(li);
        });
      }
    }

    fragment.appendChild(listEl);
    container.replaceChildren(fragment);
  }, [domViewMode, filteredMembers, filteredEvents, clubMap]);

  const handleRemove = async (rollNo: string, clubId: string) => {
    const key = `${rollNo}-${clubId}`;
    setRemovingKey(key);
    try {
      await onRemoveMember(rollNo, clubId);
    } finally {
      setRemovingKey(null);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 mb-2">
            Dynamic DOM Directory · Member & Event Records
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Club Members & Events Directory
          </h1>
        </div>
        <button
          type="button"
          onClick={onNavigateRegister}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer border-0"
        >
          Enroll New Member
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by roll number, name, role, or venue..."
            aria-label="Search club directory"
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by club"
            value={clubFilter}
            onChange={(e) => setClubFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
          >
            <option value="all">All Clubs</option>
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setDomViewMode('members')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border-0 ${
                domViewMode === 'members'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 bg-transparent'
              }`}
            >
              Members ({filteredMembers.length})
            </button>
            <button
              type="button"
              onClick={() => setDomViewMode('events')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border-0 ${
                domViewMode === 'events'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 bg-transparent'
              }`}
            >
              Events ({filteredEvents.length})
            </button>
          </div>
        </div>
      </div>

      {/* Split View: Interactive Member Table + Native DOM Synchronized Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Structured Club Roster</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {filteredMembers.length} records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Club</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No members match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((m) => {
                    const key = `${m.rollNo}-${m.clubId}`;
                    return (
                      <tr key={key} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono-tabular text-xs font-medium text-slate-800 whitespace-nowrap">
                          {m.rollNo}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{m.fullName}</div>
                          <div className="text-xs text-slate-500">
                            {m.department} · Year {m.year}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">
                          {clubMap.get(m.clubId)?.name ?? m.clubId}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {m.role}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            disabled={removingKey === key}
                            onClick={() => handleRemove(m.rollNo, m.clubId)}
                            aria-label={`Remove ${m.fullName} from club`}
                            className="p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors bg-transparent border-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* EX5: Imperative DOM Container */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="pb-3 border-b border-slate-100 mb-2">
            <h2 className="text-base font-bold text-slate-900">
              Live DOM List ({domViewMode === 'members' ? 'Members' : 'Events'})
            </h2>
            <p className="text-xs text-slate-500">
              Rendered dynamically via document.createElement & DocumentFragment.replaceChildren
            </p>
          </div>
          <div ref={domContainerRef} aria-live="polite" />
        </div>
      </div>
    </section>
  );
};
