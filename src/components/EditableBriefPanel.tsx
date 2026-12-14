import { AlertTriangle, Columns2, FileText, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { AnalysisResult, BriefSection } from '../types/brief';
import { PENDING_CLARIFICATION_NOTICE } from '../utils/exportUtils';

interface EditableBriefPanelProps {
  originalRequest: string;
  projectTitle: string;
  analysis: AnalysisResult;
  onUpdateTitle: (title: string) => void;
  onUpdateSection: (id: string, patch: Partial<BriefSection>) => void;
  onDeleteSection: (id: string) => void;
  onAddSection: (title: string) => void;
  onRestoreOriginalBrief: () => void;
}

export function EditableBriefPanel({
  originalRequest,
  projectTitle,
  analysis,
  onUpdateTitle,
  onUpdateSection,
  onDeleteSection,
  onAddSection,
  onRestoreOriginalBrief,
}: EditableBriefPanelProps) {
  const [comparisonMode, setComparisonMode] = useState<'brief' | 'original' | 'side-by-side'>(
    'side-by-side'
  );
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [showAddSection, setShowAddSection] = useState(false);

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSectionTitle.trim()) return;
    onAddSection(newSectionTitle.trim());
    setNewSectionTitle('');
    setShowAddSection(false);
  };

  return (
    <div className="space-y-5">
      {/* Mandatory Unconfirmed Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <p className="font-medium">{PENDING_CLARIFICATION_NOTICE}</p>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setComparisonMode('side-by-side')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              comparisonMode === 'side-by-side'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Side-by-Side Comparison</span>
          </button>
          <button
            type="button"
            onClick={() => setComparisonMode('brief')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              comparisonMode === 'brief'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Editable Brief Only</span>
          </button>
          <button
            type="button"
            onClick={() => setComparisonMode('original')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              comparisonMode === 'original'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            Original Request
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddSection((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Section</span>
          </button>

          <button
            type="button"
            onClick={onRestoreOriginalBrief}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restore Original Brief</span>
          </button>
        </div>
      </div>

      {showAddSection && (
        <form
          onSubmit={handleAddSection}
          className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30"
        >
          <input
            type="text"
            required
            value={newSectionTitle}
            onChange={(e) => setNewSectionTitle(e.target.value)}
            placeholder="New section title (e.g., Security & Compliance)"
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => setShowAddSection(false)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Comparison Grid */}
      <div
        className={`grid gap-6 ${
          comparisonMode === 'side-by-side' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {(comparisonMode === 'original' || comparisonMode === 'side-by-side') && (
          <div
            className={
              comparisonMode === 'side-by-side' ? 'lg:col-span-5' : 'w-full'
            }
          >
            <div className="sticky top-20 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Original Client Request (Unmodified)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Reference side-by-side while editing your project brief
                </p>
              </div>
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {originalRequest}
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  Comparison Summary
                </p>
                <p className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                  · {analysis.confirmed.length} confirmed requirements backed by verbatim quotes
                </p>
                <p className="text-amber-700 dark:text-amber-400 tabular-nums">
                  · {analysis.unclear.length} unclear statements flagged for review
                </p>
                <p className="text-rose-700 dark:text-rose-400 tabular-nums">
                  · {analysis.missing.length} missing project decisions marked To Be Confirmed
                </p>
              </div>
            </div>
          </div>
        )}

        {(comparisonMode === 'brief' || comparisonMode === 'side-by-side') && (
          <div
            className={
              comparisonMode === 'side-by-side' ? 'lg:col-span-7 space-y-4' : 'space-y-4'
            }
          >
            {/* Editable Project Title */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <label
                htmlFor="brief-project-title"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                Project Brief Title (Auto-saved)
              </label>
              <input
                id="brief-project-title"
                type="text"
                value={projectTitle}
                onChange={(e) => onUpdateTitle(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-display text-lg font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:focus:border-indigo-400"
              />
            </div>

            {/* Editable Sections */}
            {analysis.briefSections.map((section) => (
              <div
                key={section.id}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {section.title}
                    </h4>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      · {section.isConfirmedBasis ? 'Client-confirmed basis' : 'To Be Confirmed / Pending'}
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-label={`Delete section ${section.title}`}
                    onClick={() => onDeleteSection(section.id)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>

                <textarea
                  rows={Math.min(8, Math.max(2, section.content.split('\n').length + 1))}
                  value={section.content}
                  onChange={(e) => onUpdateSection(section.id, { content: e.target.value })}
                  className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-sm leading-relaxed text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200 dark:focus:border-indigo-400"
                />

                <div className="mt-2.5">
                  <input
                    type="text"
                    value={section.notes || ''}
                    onChange={(e) => onUpdateSection(section.id, { notes: e.target.value })}
                    placeholder="Add internal review note for this section (optional)..."
                    className="w-full rounded-md border border-dashed border-slate-200 bg-transparent px-3 py-1.5 text-xs text-slate-600 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none dark:border-slate-800 dark:text-slate-300"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
