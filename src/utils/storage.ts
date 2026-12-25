import type {
  BriefCompletionStatus,
  SavedBrief,
  SectionApprovalStatus,
  SectionComment,
} from '../types/brief';

const STORAGE_KEY = 'briefready_saved_briefs_v1';
const THEME_KEY = 'briefready_theme_v1';
const REVIEWER_KEY = 'briefready_reviewer_v1';

export interface ReviewerIdentity {
  name: string;
  role: 'Stakeholder' | 'Project Team';
}

export function getSavedReviewer(): ReviewerIdentity {
  try {
    const raw = localStorage.getItem(REVIEWER_KEY);
    if (!raw) return { name: '', role: 'Stakeholder' };
    const parsed = JSON.parse(raw) as Partial<ReviewerIdentity>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      role: parsed.role === 'Project Team' ? 'Project Team' : 'Stakeholder',
    };
  } catch {
    return { name: '', role: 'Stakeholder' };
  }
}

export function setSavedReviewer(identity: ReviewerIdentity): void {
  try {
    localStorage.setItem(REVIEWER_KEY, JSON.stringify(identity));
  } catch {
    // Ignore storage errors
  }
}

export function getSavedTheme(): 'light' | 'dark' {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function setSavedTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage quota errors
  }
}

export function deriveBriefStatus(brief: SavedBrief): BriefCompletionStatus {
  const sections = brief.analysis.briefSections;
  const approvals = brief.sectionApprovals || {};
  const allApproved =
    sections.length > 0 && sections.every((s) => approvals[s.id]?.status === 'approved');
  const hasChangesRequested = sections.some(
    (s) => approvals[s.id]?.status === 'changes_requested'
  );

  if (hasChangesRequested) return 'Awaiting Client';

  const unresolvedUnclear = brief.analysis.unclear.filter((u) => !u.resolved).length;
  const unresolvedMissing = brief.analysis.missing.filter((m) => !m.resolved).length;
  const unresolvedVague = brief.analysis.vaguePhrases.filter((v) => !v.resolved).length;
  const unresolvedConflicts = brief.analysis.contradictions.filter((c) => !c.resolved).length;
  const totalUnresolved =
    unresolvedUnclear + unresolvedMissing + unresolvedVague + unresolvedConflicts;

  if (totalUnresolved === 0 || allApproved) return 'Ready';
  if (brief.analysis.questions.some((q) => q.answered)) return 'Awaiting Client';
  return 'Draft';
}

export function loadSavedBriefs(): SavedBrief[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SavedBrief[];
  } catch {
    return [];
  }
}

export function saveAllBriefs(briefs: SavedBrief[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(briefs));
  } catch {
    // Ignore storage errors
  }
}

function writeLocalOnly(brief: SavedBrief): SavedBrief[] {
  const existing = loadSavedBriefs();
  const updatedBrief: SavedBrief = {
    ...brief,
    status: deriveBriefStatus(brief),
  };
  const idx = existing.findIndex((b) => b.id === updatedBrief.id);
  const next =
    idx >= 0
      ? existing.map((b) => (b.id === updatedBrief.id ? updatedBrief : b))
      : [updatedBrief, ...existing];
  saveAllBriefs(next);
  return next;
}

export function upsertSavedBrief(brief: SavedBrief): SavedBrief[] {
  const updatedBrief: SavedBrief = {
    ...brief,
    updatedAt: new Date().toISOString(),
    status: deriveBriefStatus(brief),
  };
  const next = writeLocalOnly(updatedBrief);

  // Best-effort non-blocking backend sync
  void fetch('/api/briefs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ brief: updatedBrief }),
  }).catch(() => {});

  return next;
}

export function deleteSavedBrief(id: string): SavedBrief[] {
  const next = loadSavedBriefs().filter((b) => b.id !== id);
  saveAllBriefs(next);
  void fetch(`/api/briefs/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
  return next;
}

export function getSavedBriefById(id: string): SavedBrief | null {
  const all = loadSavedBriefs();
  return all.find((b) => b.id === id) || null;
}

export async function loadBriefWithServerFallback(id: string): Promise<SavedBrief | null> {
  const local = getSavedBriefById(id);
  try {
    const resp = await fetch(`/api/briefs/${encodeURIComponent(id)}`);
    if (resp.ok) {
      const data = (await resp.json()) as { brief?: SavedBrief };
      if (data.brief) {
        if (!local) {
          writeLocalOnly(data.brief);
          return data.brief;
        }
        const serverTime = new Date(data.brief.updatedAt).getTime();
        const localTime = new Date(local.updatedAt).getTime();
        if (serverTime >= localTime) {
          writeLocalOnly(data.brief);
          return data.brief;
        }
      }
    }
  } catch {
    // Fall back to local copy when server is unavailable
  }

  if (local) {
    // Ensure server has the brief so shareable review links stay synced
    void fetch('/api/briefs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brief: local }),
    }).catch(() => {});
  }
  return local;
}

export function recordSectionApproval(
  brief: SavedBrief,
  sectionId: string,
  status: SectionApprovalStatus,
  approvedBy: string,
  note?: string
): SavedBrief {
  const now = new Date().toISOString();
  const cleanAuthor = approvedBy.trim() || undefined;
  const cleanNote = note?.trim() || undefined;

  const updated: SavedBrief = {
    ...brief,
    updatedAt: now,
    sectionApprovals: {
      ...(brief.sectionApprovals || {}),
      [sectionId]: {
        status,
        approvedBy: cleanAuthor,
        updatedAt: now,
        note: cleanNote,
      },
    },
  };
  updated.status = deriveBriefStatus(updated);
  writeLocalOnly(updated);

  void fetch(
    `/api/briefs/${encodeURIComponent(brief.id)}/approvals/${encodeURIComponent(sectionId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, approvedBy: cleanAuthor, note: cleanNote }),
    }
  ).catch(() => {});

  return updated;
}

export function addBriefComment(
  brief: SavedBrief,
  sectionId: string,
  author: string,
  role: 'Stakeholder' | 'Project Team',
  text: string
): SavedBrief {
  const now = new Date().toISOString();
  const cleanText = text.trim();
  const newComment: SectionComment = {
    id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sectionId,
    author: author.trim() || role,
    role,
    text: cleanText,
    createdAt: now,
    resolved: false,
  };

  const updated: SavedBrief = {
    ...brief,
    updatedAt: now,
    comments: [...(brief.comments || []), newComment],
  };
  updated.status = deriveBriefStatus(updated);
  writeLocalOnly(updated);

  void fetch(`/api/briefs/${encodeURIComponent(brief.id)}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sectionId,
      author: newComment.author,
      role: newComment.role,
      text: newComment.text,
    }),
  }).catch(() => {});

  return updated;
}

export function toggleBriefCommentResolved(brief: SavedBrief, commentId: string): SavedBrief {
  const now = new Date().toISOString();
  const existing = brief.comments || [];
  const target = existing.find((c) => c.id === commentId);
  if (!target) return brief;
  const nextResolved = !target.resolved;

  const updated: SavedBrief = {
    ...brief,
    updatedAt: now,
    comments: existing.map((c) =>
      c.id === commentId ? { ...c, resolved: nextResolved } : c
    ),
  };
  writeLocalOnly(updated);

  void fetch(
    `/api/briefs/${encodeURIComponent(brief.id)}/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolved: nextResolved }),
    }
  ).catch(() => {});

  return updated;
}

export function deleteBriefComment(brief: SavedBrief, commentId: string): SavedBrief {
  const now = new Date().toISOString();
  const updated: SavedBrief = {
    ...brief,
    updatedAt: now,
    comments: (brief.comments || []).filter((c) => c.id !== commentId),
  };
  writeLocalOnly(updated);

  void fetch(
    `/api/briefs/${encodeURIComponent(brief.id)}/comments/${encodeURIComponent(commentId)}`,
    { method: 'DELETE' }
  ).catch(() => {});

  return updated;
}
