import { AlertTriangle, Check, CheckCircle2, Eye, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AnalysisResult } from '../types/brief';

interface HighlightedRequestPanelProps {
  originalRequest: string;
  analysis: AnalysisResult;
  activeHighlightQuote: string | null;
  activeEvidenceDetail: {
    title: string;
    quote: string;
    classification: 'Confirmed' | 'Unclear' | 'Missing' | 'Scope Risk' | 'Conflict';
    explanation: string;
  } | null;
  onToggleVagueResolved: (id: string) => void;
  onSelectQuote: (
    quote: string | null,
    detail: HighlightedRequestPanelProps['activeEvidenceDetail']
  ) => void;
}

interface TextSegment {
  text: string;
  kind: 'plain' | 'active' | 'vague' | 'scope' | 'confirmed';
}

function buildHighlightedSegments(
  text: string,
  activeQuote: string | null,
  vaguePhrases: string[],
  scopePhrases: string[],
  confirmedQuotes: string[]
): TextSegment[] {
  type Span = { start: number; end: number; kind: TextSegment['kind']; priority: number };
  const spans: Span[] = [];
  const lowerText = text.toLowerCase();

  const pushMatches = (phrase: string, kind: TextSegment['kind'], priority: number) => {
    const clean = phrase.trim();
    if (!clean) return;
    const lowerPhrase = clean.toLowerCase();
    let idx = lowerText.indexOf(lowerPhrase);
    while (idx !== -1) {
      spans.push({ start: idx, end: idx + clean.length, kind, priority });
      idx = lowerText.indexOf(lowerPhrase, idx + clean.length);
    }
  };

  for (const q of confirmedQuotes) pushMatches(q, 'confirmed', 1);
  for (const v of vaguePhrases) pushMatches(v, 'vague', 2);
  for (const s of scopePhrases) pushMatches(s, 'scope', 3);
  if (activeQuote) pushMatches(activeQuote, 'active', 4);

  if (spans.length === 0) return [{ text, kind: 'plain' }];

  // Resolve per-character highest priority
  const charKinds: Array<TextSegment['kind']> = new Array(text.length).fill('plain');
  const charPrio: number[] = new Array(text.length).fill(0);

  for (const sp of spans) {
    for (let i = sp.start; i < sp.end && i < text.length; i++) {
      if (sp.priority >= charPrio[i]) {
        charPrio[i] = sp.priority;
        charKinds[i] = sp.kind;
      }
    }
  }

  const segments: TextSegment[] = [];
  let runStart = 0;
  for (let i = 1; i <= text.length; i++) {
    if (i === text.length || charKinds[i] !== charKinds[runStart]) {
      segments.push({
        text: text.slice(runStart, i),
        kind: charKinds[runStart],
      });
      runStart = i;
    }
  }
  return segments;
}

export function HighlightedRequestPanel({
  originalRequest,
  analysis,
  activeHighlightQuote,
  activeEvidenceDetail,
  onToggleVagueResolved,
  onSelectQuote,
}: HighlightedRequestPanelProps) {
  const [viewMode, setViewMode] = useState<'reviewed' | 'original'>('reviewed');

  const segments = useMemo(() => {
    if (viewMode === 'original' && !activeHighlightQuote) {
      return [{ text: originalRequest, kind: 'plain' as const }];
    }
    return buildHighlightedSegments(
      originalRequest,
      activeHighlightQuote,
      analysis.vaguePhrases.filter((v) => !v.resolved).map((v) => v.phrase),
      analysis.scopeCreepAlerts.filter((s) => !s.resolved).map((s) => s.phrase),
      analysis.confirmed.filter((c) => c.sourceType === 'original').map((c) => c.sourceQuote)
    );
  }, [originalRequest, activeHighlightQuote, analysis, viewMode]);

  return (
    <div className="space-y-5">
      {/* Original / Reviewed Request Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5 dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Client Request &amp; Evidence Map
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Original wording preserved verbatim for comparison
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('reviewed')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'reviewed'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Reviewed Request
            </button>
            <button
              type="button"
              onClick={() => setViewMode('original')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'original'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Plain Original
            </button>
          </div>
        </div>

        {/* Highlight Legend */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-200 dark:bg-emerald-800" />
            <span>Confirmed Quote</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-200 dark:bg-amber-800" />
            <span>Vague / Unclear</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-200 dark:bg-rose-800" />
            <span>Scope Risk</span>
          </span>
          {activeHighlightQuote && (
            <button
              type="button"
              onClick={() => onSelectQuote(null, null)}
              className="ml-auto text-xs font-medium text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
            >
              Clear Selection
            </button>
          )}
        </div>

        {/* Request Body */}
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed whitespace-pre-wrap text-slate-800 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-200">
          {segments.map((seg, i) => {
            if (seg.kind === 'active') {
              return (
                <mark
                  key={i}
                  className="rounded-xs bg-indigo-600 px-1 py-0.5 text-white ring-2 ring-indigo-300 dark:bg-indigo-500 dark:ring-indigo-400"
                >
                  {seg.text}
                </mark>
              );
            }
            if (seg.kind === 'scope') {
              return (
                <mark
                  key={i}
                  className="rounded-xs bg-rose-200/80 px-0.5 text-rose-950 underline decoration-rose-500 decoration-wavy dark:bg-rose-900/60 dark:text-rose-100"
                >
                  {seg.text}
                </mark>
              );
            }
            if (seg.kind === 'vague') {
              return (
                <mark
                  key={i}
                  className="rounded-xs bg-amber-200/80 px-0.5 text-amber-950 underline decoration-amber-500 decoration-dotted dark:bg-amber-900/60 dark:text-amber-100"
                >
                  {seg.text}
                </mark>
              );
            }
            if (seg.kind === 'confirmed') {
              return (
                <mark
                  key={i}
                  className="rounded-xs bg-emerald-100/80 px-0.5 text-emerald-950 dark:bg-emerald-950/70 dark:text-emerald-200"
                >
                  {seg.text}
                </mark>
              );
            }
            return <span key={i}>{seg.text}</span>;
          })}
        </div>
      </div>

      {/* Selected Evidence Inspector */}
      {activeEvidenceDetail && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/40">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Evidence Inspector · {activeEvidenceDetail.classification}</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectQuote(null, null)}
              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer dark:text-slate-400 dark:hover:text-white"
            >
              Close
            </button>
          </div>
          <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
            {activeEvidenceDetail.title}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {activeEvidenceDetail.explanation}
          </p>
          <p className="mt-2 rounded-md border border-indigo-200/80 bg-white px-3 py-2 font-mono text-xs text-slate-700 dark:border-indigo-900 dark:bg-slate-900 dark:text-slate-200">
            {activeEvidenceDetail.quote
              ? `Source Quote: "${activeEvidenceDetail.quote}"`
              : 'No supporting information was found in the original request.'}
          </p>
        </div>
      )}

      {/* Vague Language Detector */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Vague Language Detector
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {analysis.vaguePhrases.filter((v) => !v.resolved).length} open ·{' '}
            {analysis.vaguePhrases.length} total
          </span>
        </div>

        {analysis.vaguePhrases.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            No common vague terminology detected in this request.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
            {analysis.vaguePhrases.map((v) => (
              <li key={v.id} className="py-3 first:pt-1 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectQuote(v.phrase, {
                        title: `Vague Term: "${v.phrase}"`,
                        quote: v.sourceQuote,
                        classification: 'Unclear',
                        explanation: `${v.whyVague} Suggested clarification: ${v.clarificationNeeded}`,
                      })
                    }
                    className="text-left group cursor-pointer"
                  >
                    <p
                      className={`text-sm font-semibold transition-colors group-hover:text-indigo-600 dark:group-hover:text-indigo-400 ${
                        v.resolved
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      &ldquo;{v.phrase}&rdquo;
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {v.whyVague}
                    </p>
                    <p className="mt-1 text-xs text-indigo-700 dark:text-indigo-300">
                      Clarify: {v.clarificationNeeded}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleVagueResolved(v.id)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      v.resolved
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {v.resolved ? (
                      <>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>Resolved</span>
                      </>
                    ) : (
                      <span>Mark Resolved</span>
                    )}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Scope Creep Alerts */}
      {analysis.scopeCreepAlerts.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-5 dark:border-rose-900/60 dark:bg-rose-950/30">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-rose-950 dark:text-rose-100">
              Scope Creep Risk Phrases Detected
            </h3>
          </div>
          <p className="mt-1 text-xs text-rose-800 dark:text-rose-300">
            These phrases are flagged as boundary concerns and are not treated as contractual commitments.
          </p>
          <ul className="mt-3 space-y-2.5">
            {analysis.scopeCreepAlerts.map((alert) => (
              <li
                key={alert.id}
                onClick={() =>
                  onSelectQuote(alert.phrase, {
                    title: `Scope Risk: "${alert.phrase}"`,
                    quote: alert.sourceQuote,
                    classification: 'Scope Risk',
                    explanation: alert.riskExplanation,
                  })
                }
                className="rounded-lg border border-rose-200 bg-white p-3 cursor-pointer hover:border-rose-300 dark:border-rose-900/70 dark:bg-slate-900"
              >
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  &ldquo;{alert.phrase}&rdquo;
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {alert.riskExplanation}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Contradiction Alerts */}
      {analysis.contradictions.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-5 dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-amber-950 dark:text-amber-100">
              Conflicting Statements Detected
            </h3>
          </div>
          <div className="mt-3 space-y-3">
            {analysis.contradictions.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-amber-200 bg-white p-3 text-xs dark:border-amber-900/70 dark:bg-slate-900"
              >
                <p className="font-semibold text-slate-900 dark:text-white">{c.topic}</p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{c.explanation}</p>
                <div className="mt-2 space-y-1 font-mono text-slate-700 dark:text-slate-300">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectQuote(c.statementA, {
                        title: `Conflict (${c.topic}) — Statement A`,
                        quote: c.statementA,
                        classification: 'Conflict',
                        explanation: c.explanation,
                      })
                    }
                    className="block text-left hover:text-indigo-600 cursor-pointer"
                  >
                    A: &ldquo;{c.statementA}&rdquo;
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectQuote(c.statementB, {
                        title: `Conflict (${c.topic}) — Statement B`,
                        quote: c.statementB,
                        classification: 'Conflict',
                        explanation: c.explanation,
                      })
                    }
                    className="block text-left hover:text-indigo-600 cursor-pointer"
                  >
                    B: &ldquo;{c.statementB}&rdquo;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
