import type { BriefCompletionStatus, SavedBrief } from '../types/brief';

const STORAGE_KEY = 'briefready_saved_briefs_v1';
const THEME_KEY = 'briefready_theme_v1';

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
  const unresolvedUnclear = brief.analysis.unclear.filter((u) => !u.resolved).length;
  const unresolvedMissing = brief.analysis.missing.filter((m) => !m.resolved).length;
  const unresolvedVague = brief.analysis.vaguePhrases.filter((v) => !v.resolved).length;
  const unresolvedConflicts = brief.analysis.contradictions.filter((c) => !c.resolved).length;
  const totalUnresolved =
    unresolvedUnclear + unresolvedMissing + unresolvedVague + unresolvedConflicts;

  if (totalUnresolved === 0) return 'Ready';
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

export function upsertSavedBrief(brief: SavedBrief): SavedBrief[] {
  const existing = loadSavedBriefs();
  const updatedBrief: SavedBrief = {
    ...brief,
    updatedAt: new Date().toISOString(),
    status: deriveBriefStatus(brief),
  };

  const idx = existing.findIndex((b) => b.id === updatedBrief.id);
  const next =
    idx >= 0
      ? existing.map((b) => (b.id === updatedBrief.id ? updatedBrief : b))
      : [updatedBrief, ...existing];

  saveAllBriefs(next);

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
