import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Link2,
  Mail,
  MessageSquare,
  Moon,
  Printer,
  RotateCcw,
  Send,
  Sun,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmailTemplateModal } from '../components/EmailTemplateModal';
import { StatusIndicator } from '../components/StatusIndicator';
import type { SavedBrief, SectionApproval, SectionComment } from '../types/brief';
import {
  briefHasUnresolvedItems,
  copyTextToClipboard,
  PENDING_CLARIFICATION_NOTICE,
} from '../utils/exportUtils';
import {
  addBriefComment,
  deleteBriefComment,
  getSavedReviewer,
  loadBriefWithServerFallback,
  recordSectionApproval,
  setSavedReviewer,
  toggleBriefCommentResolved,
} from '../utils/storage';

interface ClientPresentationPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

function renderFormattedContent(content: string) {
  const lines = content.split('\n');
  const blocks: Array<{ type: 'paragraph' | 'list'; lines: string[] }> = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const isBullet = /^[-•*]\s+/.test(trimmed);
    if (isBullet) {
      const cleaned = trimmed.replace(/^[-•*]\s+/, '');
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'list') {
        last.lines.push(cleaned);
      } else {
        blocks.push({ type: 'list', lines: [cleaned] });
      }
    } else {
      blocks.push({ type: 'paragraph', lines: [trimmed] });
    }
  }

  if (blocks.length === 0) {
    return (
      <p className="text-sm italic text-slate-500 dark:text-slate-400">
        No content recorded for this section.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {blocks.map((block, idx) =>
        block.type === 'list' ? (
          <ul
            key={idx}
            className="space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700 list-disc marker:text-indigo-500 dark:text-slate-300"
          >
            {block.lines.map((line, li) => (
              <li key={li}>{line}</li>
            ))}
          </ul>
        ) : (
          <p key={idx} className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {block.lines[0]}
          </p>
        )
      )}
    </div>
  );
}

function SectionStatusBadge({ approval }: { approval?: SectionApproval }) {
  const status = approval?.status || 'pending';

  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 whitespace-nowrap shrink-0 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <span>Approved{approval?.approvedBy ? ` · ${approval.approvedBy}` : ''}</span>
      </span>
    );
  }

  if (status === 'changes_requested') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 whitespace-nowrap shrink-0 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-300">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <span>Changes Requested{approval?.approvedBy ? ` · ${approval.approvedBy}` : ''}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
      <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
      <span>Pending Review</span>
    </span>
  );
}

export function ClientPresentationPage({
  theme,
  onToggleTheme,
}: ClientPresentationPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [brief, setBrief] = useState<SavedBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewer, setReviewer] = useState(() => getSavedReviewer());
  const [expandedComments, setExpandedComments] = useState<Set<string>>(() => new Set());
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [changeRequestSectionId, setChangeRequestSectionId] = useState<string | null>(null);
  const [changeRequestNote, setChangeRequestNote] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [emailModalOpen, setEmailModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!id) {
      setBrief(null);
      setLoading(false);
      return;
    }
    void loadBriefWithServerFallback(id).then((found) => {
      if (!active) return;
      setBrief(found);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    setSavedReviewer(reviewer);
  }, [reviewer]);

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast((curr) => (curr === msg ? null : curr)), 2400);
  };

  const sections = brief?.analysis.briefSections || [];
  const approvals = brief?.sectionApprovals || {};
  const allComments = brief?.comments || [];

  const stats = useMemo(() => {
    let approved = 0;
    let changesRequested = 0;
    let pending = 0;
    for (const s of sections) {
      const st = approvals[s.id]?.status || 'pending';
      if (st === 'approved') approved += 1;
      else if (st === 'changes_requested') changesRequested += 1;
      else pending += 1;
    }
    const openComments = allComments.filter((c) => !c.resolved).length;
    const pct = sections.length > 0 ? Math.round((approved / sections.length) * 100) : 0;
    return { approved, changesRequested, pending, total: sections.length, openComments, pct };
  }, [sections, approvals, allComments]);

  const commentsBySection = useMemo(() => {
    const map: Record<string, SectionComment[]> = {};
    for (const c of allComments) {
      if (!map[c.sectionId]) map[c.sectionId] = [];
      map[c.sectionId].push(c);
    }
    return map;
  }, [allComments]);

  const handleCopyShareLink = async () => {
    const ok = await copyTextToClipboard(window.location.href);
    if (ok) {
      setLinkCopied(true);
      showToast('Client presentation link copied.');
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  const handleApproveSection = (sectionId: string, title: string) => {
    if (!brief) return;
    const updated = recordSectionApproval(
      brief,
      sectionId,
      'approved',
      reviewer.name || reviewer.role
    );
    setBrief(updated);
    if (changeRequestSectionId === sectionId) {
      setChangeRequestSectionId(null);
      setChangeRequestNote('');
    }
    showToast(`Approved "${title}".`);
  };

  const handleSubmitChangeRequest = (sectionId: string, title: string) => {
    if (!brief) return;
    const note = changeRequestNote.trim();
    let updated = recordSectionApproval(
      brief,
      sectionId,
      'changes_requested',
      reviewer.name || reviewer.role,
      note || undefined
    );
    if (note) {
      updated = addBriefComment(
        updated,
        sectionId,
        reviewer.name || reviewer.role,
        reviewer.role,
        `Requested changes: ${note}`
      );
      setExpandedComments((prev) => new Set(prev).add(sectionId));
    }
    setBrief(updated);
    setChangeRequestSectionId(null);
    setChangeRequestNote('');
    showToast(`Requested changes on "${title}".`);
  };

  const handleResetSectionApproval = (sectionId: string) => {
    if (!brief) return;
    const updated = recordSectionApproval(brief, sectionId, 'pending', '');
    setBrief(updated);
    showToast('Section reset to Pending Review.');
  };

  const handleApproveAllRemaining = () => {
    if (!brief) return;
    let current = brief;
    const author = reviewer.name || reviewer.role;
    for (const s of sections) {
      if ((current.sectionApprovals?.[s.id]?.status || 'pending') !== 'approved') {
        current = recordSectionApproval(current, s.id, 'approved', author);
      }
    }
    setBrief(current);
    showToast('All brief sections marked approved.');
  };

  const handleAddComment = (sectionId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!brief) return;
    const text = (commentDrafts[sectionId] || '').trim();
    if (!text) return;
    const updated = addBriefComment(
      brief,
      sectionId,
      reviewer.name || reviewer.role,
      reviewer.role,
      text
    );
    setBrief(updated);
    setCommentDrafts((prev) => ({ ...prev, [sectionId]: '' }));
    setExpandedComments((prev) => new Set(prev).add(sectionId));
    showToast('Comment posted.');
  };

  const handleToggleCommentResolved = (commentId: string) => {
    if (!brief) return;
    setBrief(toggleBriefCommentResolved(brief, commentId));
  };

  const handleDeleteComment = (commentId: string) => {
    if (!brief) return;
    setBrief(deleteBriefComment(brief, commentId));
    showToast('Comment removed.');
  };

  const toggleCommentsOpen = (sectionId: string) => {
    setExpandedComments((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-16 dark:bg-slate-950">
        <div className="mx-auto max-w-4xl space-y-4">
          <div className="h-12 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-48 animate-pulse rounded-xl bg-white border border-slate-200 dark:border-slate-800 dark:bg-slate-900" />
          <div className="h-48 animate-pulse rounded-xl bg-white border border-slate-200 dark:border-slate-800 dark:bg-slate-900" />
        </div>
      </div>
    );
  }

  if (!brief) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-20 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <ClipboardCheck className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h1 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
            Brief Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            This presentation link may have expired or the brief hasn&apos;t been saved on this browser yet.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/briefs')}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Go to My Briefs
            </button>
            <Link
              to="/create"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Create New Brief
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const hasUnresolved = briefHasUnresolvedItems(brief);
  const confirmedDeliverables = brief.analysis.deliverables.filter((d) => d.type === 'confirmed');
  const pendingDeliverables = brief.analysis.deliverables.filter(
    (d) => d.type === 'pending_decision'
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Focused Read-Only Presentation Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm print:hidden dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>BriefReady</span>
            </Link>
            <span className="hidden text-slate-300 sm:inline dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <span className="hidden truncate text-xs font-medium text-slate-500 sm:inline dark:text-slate-400">
              Client Presentation · Read-Only
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {linkCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Copy Link</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setEmailModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Email</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <Link
              to={`/briefs/${brief.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Back to Editor</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Floating Feedback Banner */}
      {actionToast && (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-2.5 text-xs font-semibold text-emerald-800 shadow-lg print:hidden dark:border-emerald-900 dark:bg-slate-900 dark:text-emerald-300"
        >
          <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>{actionToast}</span>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Document Title & Reviewer Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                Project Brief for Review · Read-Only Presentation · Updated{' '}
                {new Date(brief.updatedAt).toLocaleDateString()}
              </p>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                {brief.projectTitle}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {brief.analysis.summary}
              </p>
            </div>

            {/* Reviewer Identity Control */}
            <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 print:hidden sm:flex-row sm:items-end dark:border-slate-800 dark:bg-slate-950">
              <div>
                <label
                  htmlFor="reviewer-name-input"
                  className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
                >
                  Reviewing as
                </label>
                <input
                  id="reviewer-name-input"
                  type="text"
                  value={reviewer.name}
                  onChange={(e) => setReviewer((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Your name (optional)"
                  maxLength={80}
                  className="mt-1 w-44 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="reviewer-role-select"
                  className="block text-[11px] font-medium text-slate-500 dark:text-slate-400"
                >
                  Role
                </label>
                <select
                  id="reviewer-role-select"
                  value={reviewer.role}
                  onChange={(e) =>
                    setReviewer((prev) => ({
                      ...prev,
                      role: e.target.value === 'Project Team' ? 'Project Team' : 'Stakeholder',
                    }))
                  }
                  className="mt-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="Stakeholder">Stakeholder</option>
                  <option value="Project Team">Project Team</option>
                </select>
              </div>
            </div>
          </div>

          {hasUnresolved && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <p className="font-medium">{PENDING_CLARIFICATION_NOTICE}</p>
            </div>
          )}
        </div>

        {/* Main Presentation Grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Sticky Outline & Approval Summary */}
          <aside className="lg:col-span-4 xl:col-span-3 print:hidden">
            <div className="sticky top-24 space-y-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Approval Progress
                  </h2>
                  <span className="font-mono text-sm font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                    {stats.pct}%
                  </span>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-500"
                    style={{ width: `${stats.pct}%` }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs tabular-nums">
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                    <span className="block text-slate-500 dark:text-slate-400">Approved</span>
                    <span className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400">
                      {stats.approved}/{stats.total}
                    </span>
                  </div>
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                    <span className="block text-slate-500 dark:text-slate-400">Changes Req.</span>
                    <span className="font-mono text-base font-bold text-amber-700 dark:text-amber-400">
                      {stats.changesRequested}
                    </span>
                  </div>
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                    <span className="block text-slate-500 dark:text-slate-400">Pending</span>
                    <span className="font-mono text-base font-bold text-slate-700 dark:text-slate-200">
                      {stats.pending}
                    </span>
                  </div>
                  <div className="rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                    <span className="block text-slate-500 dark:text-slate-400">Open Comments</span>
                    <span className="font-mono text-base font-bold text-indigo-600 dark:text-indigo-400">
                      {stats.openComments}
                    </span>
                  </div>
                </div>

                {stats.pending + stats.changesRequested > 0 && (
                  <button
                    type="button"
                    onClick={handleApproveAllRemaining}
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Approve All Remaining</span>
                  </button>
                )}
              </div>

              {/* Section Outline */}
              <nav
                aria-label="Brief sections"
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="px-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Document Outline
                </p>
                <ul className="mt-2 space-y-0.5 text-xs">
                  {sections.map((s) => {
                    const st = approvals[s.id]?.status || 'pending';
                    const cCount = (commentsBySection[s.id] || []).filter(
                      (c) => !c.resolved
                    ).length;
                    return (
                      <li key={s.id}>
                        <a
                          href={`#${s.id}`}
                          className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <span className="truncate">{s.title}</span>
                          <span className="flex items-center gap-1.5 shrink-0 font-mono text-[11px] tabular-nums">
                            {cCount > 0 && (
                              <span className="text-indigo-600 dark:text-indigo-400">
                                {cCount}c
                              </span>
                            )}
                            {st === 'approved' ? (
                              <CheckCircle2
                                className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                                aria-label="Approved"
                              />
                            ) : st === 'changes_requested' ? (
                              <AlertTriangle
                                className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                                aria-label="Changes requested"
                              />
                            ) : null}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                  <li className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-800">
                    <a
                      href="#confirmed-evidence"
                      className="block rounded-md px-2 py-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      Confirmed Requirements
                    </a>
                  </li>
                  <li>
                    <a
                      href="#deliverables-summary"
                      className="block rounded-md px-2 py-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      Deliverables Checklist
                    </a>
                  </li>
                  {brief.analysis.questions.length > 0 && (
                    <li>
                      <a
                        href="#open-questions"
                        className="block rounded-md px-2 py-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        Clarification Questions
                      </a>
                    </li>
                  )}
                  <li>
                    <a
                      href="#original-request"
                      className="block rounded-md px-2 py-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      Original Request
                    </a>
                  </li>
                </ul>
              </nav>
            </div>
          </aside>

          {/* Right Read-Only Document Body */}
          <div className="space-y-6 lg:col-span-8 xl:col-span-9">
            {sections.map((section) => {
              const approval = approvals[section.id];
              const sectionComments = commentsBySection[section.id] || [];
              const openCommentCount = sectionComments.filter((c) => !c.resolved).length;
              const isCommentsOpen =
                expandedComments.has(section.id) || sectionComments.length > 0;
              const isRequestingChanges = changeRequestSectionId === section.id;

              return (
                <article
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
                    <div className="space-y-1">
                      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {section.title}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {section.isConfirmedBasis
                          ? 'Client-confirmed basis'
                          : 'To be confirmed / Pending review'}
                        {approval?.updatedAt
                          ? ` · Updated ${new Date(approval.updatedAt).toLocaleString()}`
                          : ''}
                      </p>
                    </div>
                    <SectionStatusBadge approval={approval} />
                  </div>

                  {/* Read-Only Prose Content */}
                  <div className="px-6 py-5">
                    {renderFormattedContent(section.content)}

                    {approval?.status === 'changes_requested' && approval.note && (
                      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                        <span className="font-semibold">Requested change:</span> {approval.note}
                      </div>
                    )}
                  </div>

                  {/* Section Approval & Comment Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/60 px-6 py-3 print:hidden dark:border-slate-800 dark:bg-slate-950/50">
                    <div className="flex flex-wrap items-center gap-2">
                      {approval?.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleApproveSection(section.id, section.title)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Approve Section</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (isRequestingChanges) {
                            setChangeRequestSectionId(null);
                            setChangeRequestNote('');
                          } else {
                            setChangeRequestSectionId(section.id);
                            setChangeRequestNote(approval?.note || '');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                        <span>Request Changes</span>
                      </button>

                      {approval && approval.status !== 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleResetSectionApproval(section.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCommentsOpen(section.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {sectionComments.length === 0
                          ? 'Add Comment'
                          : `Comments (${openCommentCount} open / ${sectionComments.length})`}
                      </span>
                    </button>
                  </div>

                  {/* Inline Change Request Note Box */}
                  {isRequestingChanges && (
                    <div className="border-t border-amber-200 bg-amber-50/40 px-6 py-4 print:hidden dark:border-amber-900/50 dark:bg-amber-950/20">
                      <label className="block text-xs font-medium text-slate-800 dark:text-slate-200">
                        What needs to be updated in {section.title}?
                      </label>
                      <textarea
                        rows={2}
                        value={changeRequestNote}
                        onChange={(e) => setChangeRequestNote(e.target.value)}
                        maxLength={600}
                        placeholder="Share specific edits, clarifications, or missing details..."
                        className="mt-1.5 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-amber-800 dark:bg-slate-900 dark:text-white"
                      />
                      <div className="mt-2.5 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setChangeRequestSectionId(null);
                            setChangeRequestNote('');
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSubmitChangeRequest(section.id, section.title)}
                          className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                        >
                          Submit Change Request
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Comment Thread */}
                  {isCommentsOpen && (
                    <div className="border-t border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
                      {sectionComments.length > 0 && (
                        <ul className="mb-4 space-y-3">
                          {sectionComments.map((cmt) => (
                            <li
                              key={cmt.id}
                              className={`rounded-lg border p-3.5 ${
                                cmt.resolved
                                  ? 'border-slate-200/70 bg-slate-50/50 opacity-75 dark:border-slate-800 dark:bg-slate-950/40'
                                  : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/80'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <span className="font-semibold text-slate-900 dark:text-white">
                                    {cmt.author}
                                  </span>
                                  <span className="text-slate-500 dark:text-slate-400">
                                    · {cmt.role}
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                                    · {new Date(cmt.createdAt).toLocaleString()}
                                  </span>
                                  {cmt.resolved && (
                                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                      · Resolved
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1 print:hidden">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleCommentResolved(cmt.id)}
                                    className="rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200/70 cursor-pointer dark:text-slate-300 dark:hover:bg-slate-800"
                                  >
                                    {cmt.resolved ? 'Reopen' : 'Resolve'}
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Delete comment"
                                    onClick={() => handleDeleteComment(cmt.id)}
                                    className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                              <p
                                className={`mt-1.5 text-sm leading-relaxed whitespace-pre-wrap ${
                                  cmt.resolved
                                    ? 'text-slate-500 dark:text-slate-400'
                                    : 'text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                {cmt.text}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}

                      <form
                        onSubmit={(e) => handleAddComment(section.id, e)}
                        className="flex flex-col gap-2 print:hidden sm:flex-row"
                      >
                        <input
                          type="text"
                          value={commentDrafts[section.id] || ''}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [section.id]: e.target.value,
                            }))
                          }
                          maxLength={2000}
                          placeholder={`Comment on ${section.title} as ${reviewer.name || reviewer.role}...`}
                          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                        <button
                          type="submit"
                          disabled={!(commentDrafts[section.id] || '').trim()}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Post Comment</span>
                        </button>
                      </form>
                    </div>
                  )}
                </article>
              );
            })}

            {/* Read-Only Confirmed Requirements */}
            <section
              id="confirmed-evidence"
              className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Confirmed Requirements (Evidence-Backed)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Every item below references an exact verbatim quote from the original client request.
                </p>
              </div>

              {brief.analysis.confirmed.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  No explicitly confirmed requirements were recorded yet.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                  {brief.analysis.confirmed.map((item) => (
                    <div key={item.id} className="py-3.5 first:pt-1 last:pb-0">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {item.category}
                            {item.sourceType === 'manual' ? ' · Client follow-up' : ''}
                          </p>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {item.requirement}
                          </h3>
                        </div>
                        <StatusIndicator status="confirmed" />
                      </div>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {item.details}
                      </p>
                      <p className="mt-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        Quote: &ldquo;{item.sourceQuote}&rdquo;
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Read-Only Deliverables */}
            <section
              id="deliverables-summary"
              className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Deliverables Checklist
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    Confirmed Deliverables ({confirmedDeliverables.length})
                  </h3>
                  {confirmedDeliverables.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      No confirmed deliverables listed yet.
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                      {confirmedDeliverables.map((d) => (
                        <li key={d.id} className="flex items-start gap-2">
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              d.completed
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{d.title}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-bold text-amber-700 dark:text-amber-400">
                    Pending Scope Decisions ({pendingDeliverables.length})
                  </h3>
                  {pendingDeliverables.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      No pending scope decisions.
                    </p>
                  ) : (
                    <ul className="mt-2.5 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                      {pendingDeliverables.map((d) => (
                        <li key={d.id} className="flex items-start gap-2">
                          <AlertTriangle
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              d.completed
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-500 dark:text-amber-400'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{d.title}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            {/* Open Clarification Questions */}
            {brief.analysis.questions.length > 0 && (
              <section
                id="open-questions"
                className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Clarification Questions
                </h2>
                <ol className="mt-4 space-y-3 pl-5 list-decimal text-sm text-slate-700 dark:text-slate-300">
                  {brief.analysis.questions.map((q) => (
                    <li key={q.id}>
                      <span className={q.answered ? 'line-through text-slate-400' : 'font-medium text-slate-900 dark:text-slate-100'}>
                        {q.question}
                      </span>
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                        {q.priority.toUpperCase()} priority · {q.impactArea}
                        {q.answered ? ' · Answered' : ''}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Untouched Original Client Request */}
            <section
              id="original-request"
              className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Original Client Request
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Preserved verbatim for comparison and transparency.
              </p>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {brief.originalRequest}
              </div>
            </section>
          </div>
        </div>
      </div>

      <EmailTemplateModal
        brief={brief}
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
      />
    </div>
  );
}
