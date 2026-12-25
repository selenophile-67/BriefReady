import {
  CopyPlus,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FolderOpen,
  Mail,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmailTemplateModal } from '../components/EmailTemplateModal';
import type { BriefCompletionStatus, SavedBrief } from '../types/brief';
import { downloadMarkdownFile } from '../utils/exportUtils';
import { deleteSavedBrief, loadSavedBriefs, upsertSavedBrief } from '../utils/storage';

export function MyBriefsPage() {
  const navigate = useNavigate();
  const [briefs, setBriefs] = useState<SavedBrief[]>(() => loadSavedBriefs());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BriefCompletionStatus>('All');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [emailBrief, setEmailBrief] = useState<SavedBrief | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return briefs.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.projectTitle.toLowerCase().includes(q) ||
        b.originalRequest.toLowerCase().includes(q)
      );
    });
  }, [briefs, searchQuery, statusFilter]);

  const handleDuplicate = (brief: SavedBrief) => {
    const now = new Date().toISOString();
    const copy: SavedBrief = {
      ...structuredClone(brief),
      id: `brief-${Date.now()}`,
      projectTitle: `${brief.projectTitle} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    setBriefs(upsertSavedBrief(copy));
  };

  const handleCommitRename = (brief: SavedBrief) => {
    const clean = renameValue.trim();
    if (clean) {
      const updated: SavedBrief = {
        ...brief,
        projectTitle: clean,
        analysis: { ...brief.analysis, projectTitle: clean },
      };
      setBriefs(upsertSavedBrief(updated));
    }
    setRenamingId(null);
    setRenameValue('');
  };

  const handleDelete = (id: string) => {
    setBriefs(deleteSavedBrief(id));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            My Briefs
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Access, edit, duplicate, rename, or export previously analyzed client requests.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/create')}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Project Brief</span>
        </button>
      </div>

      {/* Search & Status Filter */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search briefs by title or request text..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          {(['All', 'Draft', 'Awaiting Client', 'Ready'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {briefs.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <FolderOpen className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            No Saved Briefs Yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Analyze a client project request in the workspace and it will automatically appear here
            for future editing and export.
          </p>
          <button
            type="button"
            onClick={() => navigate('/create')}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Analyze Your First Request
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No briefs match your current search or filter.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((brief) => {
            const confirmedCount = brief.analysis.confirmed.length;
            const unresolvedCount =
              brief.analysis.unclear.filter((u) => !u.resolved).length +
              brief.analysis.missing.filter((m) => !m.resolved).length;
            const totalSections = brief.analysis.briefSections.length;
            const approvedSections = brief.analysis.briefSections.filter(
              (s) => brief.sectionApprovals?.[s.id]?.status === 'approved'
            ).length;
            const changesRequestedSections = brief.analysis.briefSections.filter(
              (s) => brief.sectionApprovals?.[s.id]?.status === 'changes_requested'
            ).length;
            const commentCount = brief.comments?.length ?? 0;
            const hasReviewActivity =
              approvedSections > 0 || changesRequestedSections > 0 || commentCount > 0;

            return (
              <div
                key={brief.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">
                      {new Date(brief.createdAt).toLocaleDateString()}
                    </span>
                    <span
                      className={`font-semibold ${
                        brief.status === 'Ready'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : brief.status === 'Awaiting Client'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-indigo-700 dark:text-indigo-400'
                      }`}
                    >
                      {brief.status}
                    </span>
                  </div>

                  {renamingId === brief.id ? (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCommitRename(brief);
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        autoFocus
                        className="flex-1 rounded-md border border-indigo-400 bg-slate-50 px-2.5 py-1 text-sm font-bold text-slate-900 focus:outline-none dark:bg-slate-950 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleCommitRename(brief)}
                        className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <h2 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                      {brief.projectTitle}
                    </h2>
                  )}

                  <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                    {brief.originalRequest}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {confirmedCount} confirmed
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-amber-700 dark:text-amber-400">
                      {unresolvedCount} unresolved
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Readiness {brief.analysis.readiness.score}%</span>
                    {hasReviewActivity && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-indigo-700 dark:text-indigo-400">
                          {approvedSections}/{totalSections} approved
                        </span>
                        {changesRequestedSections > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-rose-700 dark:text-rose-400">
                              {changesRequestedSections} changes req.
                            </span>
                          </>
                        )}
                        {commentCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
                            </span>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => navigate(`/briefs/${brief.id}`)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open &amp; Edit</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingId(brief.id);
                        setRenameValue(brief.projectTitle);
                      }}
                      title="Rename brief"
                      aria-label={`Rename ${brief.projectTitle}`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(brief)}
                      title="Duplicate brief"
                      aria-label={`Duplicate ${brief.projectTitle}`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <CopyPlus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/briefs/${brief.id}/present`)}
                      title="Open client presentation view"
                      aria-label={`Open client presentation view for ${brief.projectTitle}`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer dark:text-slate-400 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-400"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmailBrief(brief)}
                      title="Export as email template"
                      aria-label={`Export ${brief.projectTitle} as email template`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer dark:text-slate-400 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-400"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadMarkdownFile(brief)}
                      title="Export Markdown"
                      aria-label={`Export ${brief.projectTitle} as Markdown`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(brief.id)}
                      title="Delete brief"
                      aria-label={`Delete ${brief.projectTitle}`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {emailBrief && (
        <EmailTemplateModal
          brief={emailBrief}
          isOpen={true}
          onClose={() => setEmailBrief(null)}
        />
      )}
    </div>
  );
}
