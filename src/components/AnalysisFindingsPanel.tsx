import { Check, Info, Plus, Quote } from 'lucide-react';
import { useState } from 'react';
import type { AnalysisResult, ConfirmedRequirement, RequirementCategory } from '../types/brief';
import { StatusIndicator } from './StatusIndicator';

interface AnalysisFindingsPanelProps {
  analysis: AnalysisResult;
  onSelectQuote: (
    quote: string | null,
    detail: {
      title: string;
      quote: string;
      classification: 'Confirmed' | 'Unclear' | 'Missing' | 'Scope Risk' | 'Conflict';
      explanation: string;
    }
  ) => void;
  onToggleUnclearResolved: (id: string) => void;
  onToggleMissingResolved: (id: string) => void;
  onAddManualRequirement: (item: Omit<ConfirmedRequirement, 'id' | 'status'>) => void;
}

const CATEGORIES: RequirementCategory[] = [
  'Project Type',
  'Objectives',
  'Pages',
  'Features',
  'Functionalities',
  'Design Preferences',
  'Technologies',
  'Platforms',
  'Content Requirements',
  'Deadline',
  'Budget',
  'Client Responsibilities',
  'Developer Responsibilities',
  'Technical Constraints',
  'Delivery Requirements',
  'Acceptance Criteria',
];

export function AnalysisFindingsPanel({
  analysis,
  onSelectQuote,
  onToggleUnclearResolved,
  onToggleMissingResolved,
  onAddManualRequirement,
}: AnalysisFindingsPanelProps) {
  const [activeTab, setActiveTab] = useState<'confirmed' | 'unclear' | 'missing'>('confirmed');
  const [showAddForm, setShowAddForm] = useState(false);
  const [manualCategory, setManualCategory] = useState<RequirementCategory>('Features');
  const [manualReq, setManualReq] = useState('');
  const [manualDetails, setManualDetails] = useState('');
  const [manualSourceNote, setManualSourceNote] = useState('Follow-up client email');

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualReq.trim()) return;
    onAddManualRequirement({
      category: manualCategory,
      requirement: manualReq.trim(),
      details: manualDetails.trim() || manualReq.trim(),
      sourceQuote: manualSourceNote.trim() || 'Client follow-up clarification',
      sourceType: 'manual',
      manualSourceNote: manualSourceNote.trim() || 'Client follow-up clarification',
    });
    setManualReq('');
    setManualDetails('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Classification Tabs + Findings */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('confirmed')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeTab === 'confirmed'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Confirmed ({analysis.confirmed.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('unclear')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeTab === 'unclear'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Unclear ({analysis.unclear.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('missing')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeTab === 'missing'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Missing ({analysis.missing.length})
            </button>
          </div>

          {activeTab === 'confirmed' && (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Confirmed Update</span>
            </button>
          )}
        </div>

        {/* Manual Requirement Addition Form */}
        {showAddForm && activeTab === 'confirmed' && (
          <form
            onSubmit={handleManualSubmit}
            className="mt-4 space-y-3 rounded-lg border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30"
          >
            <p className="text-xs font-medium text-indigo-800 dark:text-indigo-300">
              Manually added updates are tagged with their follow-up source and kept distinct from the original request.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Category
                </label>
                <select
                  value={manualCategory}
                  onChange={(e) => setManualCategory(e.target.value as RequirementCategory)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Confirmation Source
                </label>
                <input
                  type="text"
                  value={manualSourceNote}
                  onChange={(e) => setManualSourceNote(e.target.value)}
                  placeholder="e.g., Client call on Dec 15"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Requirement Name
              </label>
              <input
                type="text"
                required
                value={manualReq}
                onChange={(e) => setManualReq(e.target.value)}
                placeholder="e.g., Stripe Checkout Integration"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Extracted Detail
              </label>
              <input
                type="text"
                value={manualDetails}
                onChange={(e) => setManualDetails(e.target.value)}
                placeholder="e.g., Client confirmed Stripe for card payments."
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Save Update
              </button>
            </div>
          </form>
        )}

        {/* Confirmed List */}
        {activeTab === 'confirmed' && (
          <div className="mt-4 space-y-3">
            {analysis.confirmed.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No concrete requirements could be verified with exact quotes.
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Review the Unclear and Missing tabs to see what needs clarification from the client.
                </p>
              </div>
            ) : (
              analysis.confirmed.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    if (item.sourceType === 'original') {
                      onSelectQuote(item.sourceQuote, {
                        title: item.requirement,
                        quote: item.sourceQuote,
                        classification: 'Confirmed',
                        explanation: item.details,
                      });
                    }
                  }}
                  className={`rounded-lg border border-slate-200 bg-slate-50/50 p-4 transition-colors dark:border-slate-800 dark:bg-slate-950/60 ${
                    item.sourceType === 'original'
                      ? 'cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-700'
                      : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.category}
                        {item.sourceType === 'manual' && (
                          <span> · Added manually ({item.manualSourceNote})</span>
                        )}
                      </p>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.requirement}
                      </h4>
                    </div>
                    <StatusIndicator status="confirmed" />
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{item.details}</p>
                  <div className="mt-2.5 flex items-start gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                    <Quote className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>&ldquo;{item.sourceQuote}&rdquo;</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Unclear List */}
        {activeTab === 'unclear' && (
          <div className="mt-4 space-y-3">
            {analysis.unclear.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No unclear statements detected.
              </p>
            ) : (
              analysis.unclear.map((item) => (
                <div
                  key={item.id}
                  onClick={() =>
                    onSelectQuote(item.sourceQuote, {
                      title: `Unclear: ${item.phrase}`,
                      quote: item.sourceQuote,
                      classification: 'Unclear',
                      explanation: `${item.reason} Clarification needed: ${item.clarification}`,
                    })
                  }
                  className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50/50 p-4 transition-colors hover:border-amber-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-amber-700"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.phrase}
                    </h4>
                    <div className="flex items-center gap-2">
                      <StatusIndicator
                        status={item.resolved ? 'confirmed' : 'unclear'}
                        label={item.resolved ? 'Clarified' : 'Unclear'}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleUnclearResolved(item.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>{item.resolved ? 'Reopen' : 'Resolve'}</span>
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                    <span className="font-medium text-slate-800 dark:text-slate-200">Issue:</span>{' '}
                    {item.reason}
                  </p>
                  <p className="mt-1 text-sm text-indigo-700 dark:text-indigo-300">
                    <span className="font-medium">Clarification needed:</span> {item.clarification}
                  </p>
                  <p className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                    Quote: &ldquo;{item.sourceQuote}&rdquo;
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Missing Decisions List */}
        {activeTab === 'missing' && (
          <div className="mt-4 space-y-3">
            {analysis.missing.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No major missing project decisions flagged.
              </p>
            ) : (
              analysis.missing.map((item) => (
                <div
                  key={item.id}
                  onClick={() =>
                    onSelectQuote(null, {
                      title: `Missing Decision: ${item.decision}`,
                      quote: '',
                      classification: 'Missing',
                      explanation: item.reason,
                    })
                  }
                  className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50/50 p-4 transition-colors hover:border-rose-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-rose-700"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.category} · {item.priority.toUpperCase()} priority
                      </p>
                      <h4 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {item.decision}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusIndicator
                        status={item.resolved ? 'confirmed' : 'missing'}
                        label={item.resolved ? 'Confirmed' : 'Missing'}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleMissingResolved(item.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>{item.resolved ? 'Reopen' : 'Resolve'}</span>
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{item.reason}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Requirement Completeness / Readiness Indicator */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Requirement Completeness Indicator
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Heuristic readiness across key planning dimensions
            </p>
          </div>
          <span className="font-mono text-lg font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
            {analysis.readiness.score}%
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
            style={{ width: `${analysis.readiness.score}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {analysis.readiness.breakdown.map((b) => (
            <div
              key={b.area}
              className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
            >
              <span className="font-medium text-slate-700 dark:text-slate-300">{b.area}</span>
              <span
                className={`font-semibold ${
                  b.state === 'Defined'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : b.state === 'Partially Defined'
                    ? 'text-indigo-700 dark:text-indigo-400'
                    : b.state === 'Needs Clarification'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {b.state}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{analysis.readiness.disclaimer}</span>
        </p>
      </div>
    </div>
  );
}
