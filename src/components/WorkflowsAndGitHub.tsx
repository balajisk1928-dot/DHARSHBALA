import React, { useState } from 'react';
import { GitBranch, GitPullRequest, Globe, Check, AlertCircle, GitMerge } from 'lucide-react';
import { ClubData, PRStatus, PullRequestRecord } from '../models/ClubModels';
import { GitBranchInfo } from '../services/api';

interface WorkflowsAndGitHubProps {
  clubs: ClubData[];
  branches: GitBranchInfo[];
  prs: PullRequestRecord[];
  onCreatePR: (payload: {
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
  }) => Promise<void>;
  onReviewPR: (
    prId: string,
    action: 'approve' | 'request_changes' | 'merge',
    note?: string
  ) => Promise<void>;
}

export const WorkflowsAndGitHub: React.FC<WorkflowsAndGitHubProps> = ({
  clubs,
  branches,
  prs,
  onCreatePR,
  onReviewPR,
}) => {
  const [selectedPrId, setSelectedPrId] = useState<string>(prs[0]?.id ?? '');
  const [reviewNote, setReviewNote] = useState<string>('');
  const [actionBusy, setActionBusy] = useState<boolean>(false);
  const [showNewPrForm, setShowNewPrForm] = useState<boolean>(false);

  const [newPr, setNewPr] = useState({
    clubId: clubs[0]?.id ?? 'robotics',
    title: '',
    author: '',
    authorRollNo: '',
    eventTitle: '',
    description: '',
    date: '2026-12-27',
    time: '17:00 – 19:00',
    venue: '',
    capacity: '40',
    category: 'Workshop',
  });

  const activePr = prs.find((p) => p.id === selectedPrId) ?? prs[0] ?? null;

  const handleAction = async (action: 'approve' | 'request_changes' | 'merge') => {
    if (!activePr) return;
    setActionBusy(true);
    try {
      await onReviewPR(activePr.id, action, reviewNote);
      setReviewNote('');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSubmitNewPr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPr.title.trim() || !newPr.eventTitle.trim() || !newPr.venue.trim()) return;
    setActionBusy(true);
    try {
      await onCreatePR({
        ...newPr,
        capacity: Number(newPr.capacity) || 40,
      });
      setShowNewPrForm(false);
      setNewPr({
        clubId: clubs[0]?.id ?? 'robotics',
        title: '',
        author: '',
        authorRollNo: '',
        eventTitle: '',
        description: '',
        date: '2026-12-27',
        time: '17:00 – 19:00',
        venue: '',
        capacity: '40',
        category: 'Workshop',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const statusTone = (status: PRStatus) => {
    if (status === PRStatus.Merged) return 'text-emerald-700';
    if (status === PRStatus.Approved) return 'text-blue-700';
    if (status === PRStatus.ChangesRequested) return 'text-red-700';
    return 'text-amber-700';
  };

  return (
    <section className="max-w-[1280px] mx-auto px-6 py-10 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 mb-2">
            Git Branching per Club Module · Pull Request Governance · GitHub Pages CI/CD
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Git Workflows & Activity Approval
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowNewPrForm((prev) => !prev)}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer border-0"
        >
          {showNewPrForm ? 'Close PR Form' : 'Open Activity PR'}
        </button>
      </div>

      {showNewPrForm && (
        <form
          onSubmit={handleSubmitNewPr}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Propose Club Activity via Pull Request
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Source Club Branch
              </label>
              <select
                value={newPr.clubId}
                onChange={(e) => setNewPr((p) => ({ ...p, clubId: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.branchName} ({c.name})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pull Request Title
              </label>
              <input
                type="text"
                required
                placeholder="Propose Winter CAD Workshop"
                value={newPr.title}
                onChange={(e) => setNewPr((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Proposing Lead & Roll No
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Lead Name"
                  value={newPr.author}
                  onChange={(e) => setNewPr((p) => ({ ...p, author: e.target.value }))}
                  className="w-2/3 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
                <input
                  type="text"
                  placeholder="23CS104"
                  value={newPr.authorRollNo}
                  onChange={(e) => setNewPr((p) => ({ ...p, authorRollNo: e.target.value }))}
                  className="w-1/3 px-2 py-2 text-sm border border-slate-200 rounded-lg font-mono-tabular"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Proposed Event Title
              </label>
              <input
                type="text"
                required
                placeholder="Parametric CAD Sprint"
                value={newPr.eventTitle}
                onChange={(e) => setNewPr((p) => ({ ...p, eventTitle: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date & Venue
              </label>
              <div className="flex gap-2">
                <input
                  type="date"
                  required
                  value={newPr.date}
                  onChange={(e) => setNewPr((p) => ({ ...p, date: e.target.value }))}
                  className="w-1/2 px-2 py-2 text-sm border border-slate-200 rounded-lg font-mono-tabular"
                />
                <input
                  type="text"
                  required
                  placeholder="Hall 201"
                  value={newPr.venue}
                  onChange={(e) => setNewPr((p) => ({ ...p, venue: e.target.value }))}
                  className="w-1/2 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Time & Capacity
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPr.time}
                  onChange={(e) => setNewPr((p) => ({ ...p, time: e.target.value }))}
                  className="w-2/3 px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-tabular"
                />
                <input
                  type="number"
                  min={10}
                  max={300}
                  value={newPr.capacity}
                  onChange={(e) => setNewPr((p) => ({ ...p, capacity: e.target.value }))}
                  className="w-1/3 px-2 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Activity Summary
              </label>
              <input
                type="text"
                placeholder="Short scope, equipment requirements, and expected learning outcomes..."
                value={newPr.description}
                onChange={(e) => setNewPr((p) => ({ ...p, description: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={actionBusy}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg border-0 cursor-pointer"
            >
              Create Pull Request
            </button>
          </div>
        </form>
      )}

      {/* EX11: Activity Approval PR Queue + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <GitPullRequest className="w-4 h-4 text-slate-500" />
              <span>Activity Approval Queue</span>
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">{prs.length} PRs</span>
          </div>

          <div className="divide-y divide-slate-100">
            {prs.map((pr) => {
              const isSelected = activePr?.id === pr.id;
              return (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => setSelectedPrId(pr.id)}
                  className={`w-full text-left px-5 py-4 transition-colors border-0 cursor-pointer block ${
                    isSelected ? 'bg-blue-50/60' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-1">
                    <span className="font-mono-tabular text-slate-500">
                      #{pr.prNumber} · {pr.sourceBranch} → {pr.targetBranch}
                    </span>
                    <span className={`font-semibold ${statusTone(pr.status)}`}>{pr.status}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mb-1">{pr.title}</p>
                  <p className="text-xs text-slate-500">
                    {pr.author} ({pr.authorRollNo}) · {pr.createdAt}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          {activePr ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-mono-tabular text-slate-500 mb-1">
                    PR #{activePr.prNumber} · {activePr.sourceBranch} → {activePr.targetBranch}
                  </p>
                  <h2 className="text-xl font-bold text-slate-900">{activePr.title}</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Opened by {activePr.author} ({activePr.authorRollNo}) on {activePr.createdAt}
                  </p>
                </div>
                <span className={`text-sm font-semibold ${statusTone(activePr.status)}`}>
                  {activePr.status}
                </span>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">
                  Proposed Event Diff Payload (club_events.json)
                </h3>
                <pre className="bg-slate-950 text-slate-100 rounded-xl p-4 text-xs font-mono-tabular overflow-x-auto leading-relaxed m-0">
                  {JSON.stringify(activePr.proposedEvent, null, 2)}
                </pre>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">Council Review Log</h3>
                <ul className="space-y-1.5 text-sm text-slate-700 pl-4 m-0">
                  {activePr.reviewNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>

              {activePr.status !== PRStatus.Merged && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <input
                    type="text"
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Add council review note (optional)..."
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleAction('approve')}
                      className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg border-0 cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleAction('request_changes')}
                      className="px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg border-0 cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Request Changes</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleAction('merge')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg border-0 cursor-pointer inline-flex items-center gap-1.5 ml-auto"
                    >
                      <GitMerge className="w-3.5 h-3.5" />
                      <span>Merge & Publish Event</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500">Select a pull request to inspect its details.</p>
          )}
        </div>
      </div>

      {/* EX10 & EX12: Git Branches & GitHub Pages Deployment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-1 inline-flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-slate-500" />
            <span>Git Branches per Club Module</span>
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Each campus club maintains its module configuration and activity proposals on an isolated
            branch before merging into main.
          </p>
          <div className="divide-y divide-slate-100">
            {branches.map((branch) => (
              <div key={branch.name} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-mono-tabular font-semibold text-slate-900">
                    {branch.name}
                  </p>
                  <p className="text-xs text-slate-500">{branch.message}</p>
                </div>
                <span className="text-xs font-mono-tabular text-slate-500 shrink-0">
                  {branch.hash}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-1 inline-flex items-center gap-2">
              <Globe className="w-4 h-4 text-slate-500" />
              <span>GitHub Pages Deployment Pipeline</span>
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Configured via .github/workflows/deploy-gh-pages.yml with static snapshot hydration.
            </p>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Workflow Trigger</span>
                <span className="font-mono-tabular text-xs text-slate-900">
                  push to main · workflow_dispatch
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Vite Output Base</span>
                <span className="font-mono-tabular text-xs text-slate-900">base: './'</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Static Fallback Data</span>
                <span className="font-mono-tabular text-xs text-slate-900">
                  public/data/portal-snapshot.json
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-500">Target GitHub Pages URL</span>
                <span className="font-mono-tabular text-xs text-blue-700">
                  https://&lt;github-user&gt;.github.io/quadclubs-portal/
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 pt-4 border-t border-slate-100 mt-4">
            PR template stored at .github/PULL_REQUEST_TEMPLATE.md. Static builds gracefully fall
            back to local snapshot persistence when hosted without Node.js.
          </p>
        </div>
      </div>
    </section>
  );
};
