import { Check, CheckSquare, Copy, Edit3, RefreshCw, Square } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AnalysisResult, ClarificationQuestion, QuestionPriority } from '../types/brief';
import {
  copyTextToClipboard,
  formatClientMessageText,
  formatQuestionsText,
} from '../utils/exportUtils';

interface ClarificationQuestionsPanelProps {
  analysis: AnalysisResult;
  isRegenerating: boolean;
  onToggleAnswered: (id: string) => void;
  onUpdateQuestionText: (id: string, text: string) => void;
  onRegenerateQuestions: () => void;
}

export function ClarificationQuestionsPanel({
  analysis,
  isRegenerating,
  onToggleAnswered,
  onUpdateQuestionText,
  onRegenerateQuestions,
}: ClarificationQuestionsPanelProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(analysis.questions.filter((q) => !q.answered).map((q) => q.id))
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const triggerCopyFeedback = async (id: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    }
  };

  const toggleIncludeInMessage = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const clientMessage = useMemo(
    () => formatClientMessageText(analysis, selectedIds),
    [analysis, selectedIds]
  );

  const priorityGroups: Array<{
    priority: QuestionPriority;
    title: string;
    subtitle: string;
    accentClass: string;
  }> = [
    {
      priority: 'high',
      title: 'High Priority',
      subtitle: 'Blocks scope, architecture, pricing, or timeline estimates',
      accentClass: 'text-rose-700 dark:text-rose-400',
    },
    {
      priority: 'medium',
      title: 'Medium Priority',
      subtitle: 'Shapes implementation details, design direction, and assets',
      accentClass: 'text-amber-700 dark:text-amber-400',
    },
    {
      priority: 'low',
      title: 'Low Priority',
      subtitle: 'Optional refinements and post-launch preferences',
      accentClass: 'text-slate-700 dark:text-slate-300',
    },
  ];

  const renderQuestionRow = (q: ClarificationQuestion) => {
    const isIncluded = selectedIds.has(q.id);
    return (
      <li
        key={q.id}
        className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-1 items-start gap-2.5">
            <button
              type="button"
              onClick={() => toggleIncludeInMessage(q.id)}
              title="Include in client message"
              aria-label={`Include question in client message: ${q.question}`}
              className="mt-0.5 text-indigo-600 cursor-pointer dark:text-indigo-400"
            >
              {isIncluded ? (
                <CheckSquare className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Square className="h-4 w-4 text-slate-400" aria-hidden="true" />
              )}
            </button>

            <div className="flex-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Impact: {q.impactArea}
                {q.answered ? ' · Answered' : ''}
              </p>

              {editingId === q.id ? (
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && editingText.trim()) {
                        onUpdateQuestionText(q.id, editingText.trim());
                        setEditingId(null);
                      }
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    autoFocus
                    className="w-full rounded-md border border-indigo-400 bg-white px-2.5 py-1 text-sm text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (editingText.trim()) {
                        onUpdateQuestionText(q.id, editingText.trim());
                      }
                      setEditingId(null);
                    }}
                    className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <p
                  className={`mt-1 text-sm font-medium ${
                    q.answered
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {q.question}
                </p>
              )}

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{q.rationale}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => triggerCopyFeedback(q.id, q.question)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {copiedId === q.id ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingId(q.id);
                setEditingText(q.question);
              }}
              aria-label="Edit question"
              className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onToggleAnswered(q.id)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                q.answered
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {q.answered ? 'Answered' : 'Mark Answered'}
            </button>
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Questions List */}
      <div className="lg:col-span-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Prioritized Clarification Questions ({analysis.questions.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select questions with checkboxes to include them in your client message
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => triggerCopyFeedback('all-q', formatQuestionsText(analysis))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {copiedId === 'all-q' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copiedId === 'all-q' ? 'Copied All' : 'Copy All Questions'}</span>
            </button>

            <button
              type="button"
              disabled={isRegenerating}
              onClick={onRegenerateQuestions}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRegenerating ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isRegenerating ? 'Regenerating...' : 'Regenerate Questions'}</span>
            </button>
          </div>
        </div>

        {priorityGroups.map((group) => {
          const items = analysis.questions.filter((q) => q.priority === group.priority);
          if (items.length === 0) return null;
          return (
            <div
              key={group.priority}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                <h3 className={`font-display text-sm font-bold ${group.accentClass}`}>
                  {group.title} ({items.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{group.subtitle}</p>
              </div>
              <ul className="mt-4 space-y-2.5">{items.map(renderQuestionRow)}</ul>
            </div>
          );
        })}
      </div>

      {/* Ready-to-send Client Message */}
      <div className="lg:col-span-5">
        <div className="sticky top-20 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Client Follow-Up Message
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ready to paste into email, Slack, or client chat
              </p>
            </div>
            <button
              type="button"
              onClick={() => triggerCopyFeedback('client-msg', clientMessage)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              {copiedId === 'client-msg' ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copied Message</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Client Message</span>
                </>
              )}
            </button>
          </div>

          <pre className="mt-4 max-h-[520px] overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-sans text-sm leading-relaxed whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
            {clientMessage}
          </pre>
        </div>
      </div>
    </div>
  );
}
