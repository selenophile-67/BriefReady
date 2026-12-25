import {
  AlertCircle,
  BookmarkCheck,
  ChevronDown,
  ClipboardPaste,
  Eraser,
  Eye,
  History,
  Loader2,
  MessageSquare,
  Moon,
  RefreshCw,
  SearchCheck,
  Sun,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AnalysisFindingsPanel } from '../components/AnalysisFindingsPanel';
import { ClarificationQuestionsPanel } from '../components/ClarificationQuestionsPanel';
import { DeliverablesChecklistPanel } from '../components/DeliverablesChecklistPanel';
import { EditableBriefPanel } from '../components/EditableBriefPanel';
import { ExportToolbar } from '../components/ExportToolbar';
import { HighlightedRequestPanel } from '../components/HighlightedRequestPanel';
import { SAMPLE_REQUESTS } from '../data/samples';
import type {
  AnalysisResult,
  BriefSection,
  ConfirmedRequirement,
  DeliverableItem,
  SavedBrief,
} from '../types/brief';
import {
  deriveBriefStatus,
  loadBriefWithServerFallback,
  upsertSavedBrief,
} from '../utils/storage';

interface WorkspacePageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

type DashboardTab = 'analysis' | 'brief' | 'deliverables' | 'questions' | 'history';

const PLACEHOLDER_TEXT = `Paste your client's project request here...

Example:
I need a portfolio website with a homepage, about section, projects gallery, and contact form. The website should be modern and mobile-friendly. I need it completed by January 15. I will provide the content and images.`;

export function WorkspacePage({ theme, onToggleTheme }: WorkspacePageProps) {
  const { id: routeBriefId } = useParams<{ id?: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const locationState = location.state as {
    presetText?: string;
    presetTitle?: string;
  } | null;

  const [requestText, setRequestText] = useState(locationState?.presetText || '');
  const [projectTitleInput, setProjectTitleInput] = useState(locationState?.presetTitle || '');
  const [enginePreference, setEnginePreference] = useState<'auto' | 'demo'>('auto');
  const [activeBrief, setActiveBrief] = useState<SavedBrief | null>(null);
  const [activeTab, setActiveTab] = useState<DashboardTab>('analysis');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRegeneratingQ, setIsRegeneratingQ] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [clipboardFeedback, setClipboardFeedback] = useState<string | null>(null);
  const [samplesOpen, setSamplesOpen] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [inputExpanded, setInputExpanded] = useState(true);

  const [activeHighlightQuote, setActiveHighlightQuote] = useState<string | null>(null);
  const [activeEvidenceDetail, setActiveEvidenceDetail] = useState<{
    title: string;
    quote: string;
    classification: 'Confirmed' | 'Unclear' | 'Missing' | 'Scope Risk' | 'Conflict';
    explanation: string;
  } | null>(null);

  // Load saved brief if navigating to /briefs/:id (syncing latest stakeholder feedback)
  useEffect(() => {
    if (!routeBriefId) return;
    let active = true;
    loadBriefWithServerFallback(routeBriefId).then((found) => {
      if (!active) return;
      if (found) {
        setActiveBrief(found);
        setRequestText(found.originalRequest);
        setProjectTitleInput(found.projectTitle);
        setInputExpanded(false);
        setErrorMsg(null);
      } else {
        setErrorMsg('Saved brief not found. You can start a new analysis below.');
      }
    });
    return () => {
      active = false;
    };
  }, [routeBriefId]);

  // Apply preset from homepage navigation if provided
  useEffect(() => {
    if (!routeBriefId && locationState?.presetText) {
      setRequestText(locationState.presetText);
      setProjectTitleInput(locationState.presetTitle || '');
      setInputExpanded(true);
    }
  }, [routeBriefId, locationState]);

  const persistBriefUpdate = (updated: SavedBrief) => {
    const withTimestamp: SavedBrief = {
      ...updated,
      updatedAt: new Date().toISOString(),
      status: deriveBriefStatus(updated),
    };
    setActiveBrief(withTimestamp);
    upsertSavedBrief(withTimestamp);
    setSaveFeedback('Saved');
    setTimeout(() => setSaveFeedback(null), 1500);
  };

  const syncSectionsAndReadiness = async (nextBrief: SavedBrief) => {
    persistBriefUpdate(nextBrief);
    try {
      const resp = await fetch('/api/generate-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: nextBrief.analysis.summary,
          confirmed: nextBrief.analysis.confirmed,
          unclear: nextBrief.analysis.unclear,
          missing: nextBrief.analysis.missing,
          vaguePhrases: nextBrief.analysis.vaguePhrases,
          scopeCreepAlerts: nextBrief.analysis.scopeCreepAlerts,
          contradictions: nextBrief.analysis.contradictions,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          briefSections: BriefSection[];
          readiness: AnalysisResult['readiness'];
        };
        persistBriefUpdate({
          ...nextBrief,
          analysis: {
            ...nextBrief.analysis,
            briefSections: data.briefSections,
            readiness: data.readiness,
          },
        });
      }
    } catch {
      // Keep optimistic local update if brief refresh fails
    }
  };

  const runAnalysis = async (isReanalyze = false) => {
    setErrorMsg(null);
    const trimmed = requestText.trim();
    if (!trimmed) {
      setErrorMsg('Please paste a client project request before analyzing.');
      return;
    }
    if (trimmed.length < 12) {
      setErrorMsg(
        `Request is too short (${trimmed.length} characters). Please include at least one sentence describing what the client wants.`
      );
      return;
    }

    setIsAnalyzing(true);
    setActiveHighlightQuote(null);
    setActiveEvidenceDetail(null);

    try {
      const endpoint = isReanalyze ? '/api/reanalyze' : '/api/analyze';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestText,
          projectTitle: projectTitleInput.trim() || undefined,
          mode: enginePreference,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || 'Analysis failed. Please check your input and try again.');
        setIsAnalyzing(false);
        return;
      }

      const analysis = data.analysis as AnalysisResult;
      const now = new Date().toISOString();

      if (isReanalyze && activeBrief) {
        const updatedBrief: SavedBrief = {
          ...activeBrief,
          projectTitle: projectTitleInput.trim() || analysis.projectTitle,
          originalRequest: requestText,
          updatedAt: now,
          analysis,
          originalAnalysisSnapshot: structuredClone(analysis),
          previousVersions: [
            {
              timestamp: activeBrief.updatedAt,
              originalRequest: activeBrief.originalRequest,
              analysis: activeBrief.analysis,
            },
            ...activeBrief.previousVersions,
          ],
          status: 'Draft',
        };
        updatedBrief.status = deriveBriefStatus(updatedBrief);
        setActiveBrief(updatedBrief);
        upsertSavedBrief(updatedBrief);
      } else {
        const newId = `brief-${Date.now()}`;
        const newBrief: SavedBrief = {
          id: newId,
          projectTitle: analysis.projectTitle,
          originalRequest: requestText,
          createdAt: now,
          updatedAt: now,
          analysis,
          originalAnalysisSnapshot: structuredClone(analysis),
          previousVersions: [],
          status: 'Draft',
        };
        newBrief.status = deriveBriefStatus(newBrief);
        setActiveBrief(newBrief);
        setProjectTitleInput(newBrief.projectTitle);
        upsertSavedBrief(newBrief);
        navigate(`/briefs/${newId}`, { replace: true });
      }

      setInputExpanded(false);
      setActiveTab('analysis');
    } catch {
      setErrorMsg('Network error while analyzing request. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setRequestText(text);
        setErrorMsg(null);
      } else {
        setClipboardFeedback('Clipboard is empty.');
        setTimeout(() => setClipboardFeedback(null), 2000);
      }
    } catch {
      setClipboardFeedback('Browser blocked clipboard access — please press Ctrl/Cmd+V inside the box.');
      setTimeout(() => setClipboardFeedback(null), 3000);
    }
  };

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === sampleId);
    if (!sample) return;
    setRequestText(sample.text);
    setProjectTitleInput(sample.projectTitle);
    setErrorMsg(null);
    setSamplesOpen(false);
  };

  const handleClear = () => {
    setRequestText('');
    setProjectTitleInput('');
    setErrorMsg(null);
  };

  // Interactive Dashboard Mutations
  const handleToggleVagueResolved = (vagueId: string) => {
    if (!activeBrief) return;
    const nextVague = activeBrief.analysis.vaguePhrases.map((v) =>
      v.id === vagueId ? { ...v, resolved: !v.resolved } : v
    );
    void syncSectionsAndReadiness({
      ...activeBrief,
      analysis: { ...activeBrief.analysis, vaguePhrases: nextVague },
    });
  };

  const handleToggleUnclearResolved = (unclearId: string) => {
    if (!activeBrief) return;
    const nextUnclear = activeBrief.analysis.unclear.map((u) =>
      u.id === unclearId ? { ...u, resolved: !u.resolved } : u
    );
    void syncSectionsAndReadiness({
      ...activeBrief,
      analysis: { ...activeBrief.analysis, unclear: nextUnclear },
    });
  };

  const handleToggleMissingResolved = (missingId: string) => {
    if (!activeBrief) return;
    const nextMissing = activeBrief.analysis.missing.map((m) =>
      m.id === missingId ? { ...m, resolved: !m.resolved } : m
    );
    void syncSectionsAndReadiness({
      ...activeBrief,
      analysis: { ...activeBrief.analysis, missing: nextMissing },
    });
  };

  const handleAddManualRequirement = (item: Omit<ConfirmedRequirement, 'id' | 'status'>) => {
    if (!activeBrief) return;
    const newReq: ConfirmedRequirement = {
      ...item,
      id: `req-manual-${Date.now()}`,
      status: 'confirmed',
    };
    const nextConfirmed = [...activeBrief.analysis.confirmed, newReq];
    const nextDeliverable: DeliverableItem = {
      id: `del-manual-${Date.now()}`,
      title: `${newReq.requirement} (Manual Update)`,
      type: 'confirmed',
      completed: false,
      sourceQuote: newReq.manualSourceNote,
      category: newReq.category,
    };
    void syncSectionsAndReadiness({
      ...activeBrief,
      analysis: {
        ...activeBrief.analysis,
        confirmed: nextConfirmed,
        deliverables: [...activeBrief.analysis.deliverables, nextDeliverable],
      },
    });
  };

  const handleRegenerateQuestions = async () => {
    if (!activeBrief) return;
    setIsRegeneratingQ(true);
    try {
      const resp = await fetch('/api/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalText: activeBrief.originalRequest,
          confirmed: activeBrief.analysis.confirmed,
          unclear: activeBrief.analysis.unclear,
          missing: activeBrief.analysis.missing,
          mode: enginePreference,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        persistBriefUpdate({
          ...activeBrief,
          analysis: {
            ...activeBrief.analysis,
            questions: data.questions,
          },
        });
      }
    } finally {
      setIsRegeneratingQ(false);
    }
  };

  const analysis = activeBrief?.analysis;
  const totalExtracted = analysis
    ? analysis.confirmed.length + analysis.unclear.length + analysis.missing.length
    : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            {activeBrief ? activeBrief.projectTitle : 'Create Project Brief'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {activeBrief
              ? `${activeBrief.analysis.engineMode === 'ai' ? 'AI-Assisted Analysis' : 'Demo Rule-Based Analysis'} · ${
                  saveFeedback ? saveFeedback : `Status: ${activeBrief.status}`
                }`
              : 'Paste an unedited client message to extract confirmed facts, ambiguities, and missing decisions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Engine Mode Selector */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setEnginePreference('auto')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                enginePreference === 'auto'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              AI + Fallback
            </button>
            <button
              type="button"
              onClick={() => setEnginePreference('demo')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                enginePreference === 'demo'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Demo Mode
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          {activeBrief && <ExportToolbar brief={activeBrief} />}
        </div>
      </div>

      {/* Request Input Panel (Collapsible once analyzed) */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {activeBrief ? 'Original Client Request Editor' : 'Client Project Request'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeBrief
                ? 'Edit and reanalyze if the client sends updated details; previous versions are preserved.'
                : 'Paste the exact wording from email, Slack, or chat without summarizing.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Sample Picker Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setSamplesOpen((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <span>Example Request</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              {samplesOpen && (
                <div className="absolute right-0 z-30 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                  {SAMPLE_REQUESTS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleLoadSample(s.id)}
                      className="block w-full rounded-lg px-3 py-2 text-left hover:bg-slate-100 cursor-pointer dark:hover:bg-slate-800"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {s.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{s.note}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeBrief && (
              <button
                type="button"
                onClick={() => setInputExpanded((p) => !p)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {inputExpanded ? 'Hide Input' : 'Edit & Reanalyze'}
              </button>
            )}
          </div>
        </div>

        {/* Quick 1-Click Sample Strip when no brief active yet */}
        {!activeBrief && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Quick samples:
            </span>
            {SAMPLE_REQUESTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleLoadSample(s.id)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/60"
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {inputExpanded && (
          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="optional-project-title"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Project Title (Optional)
              </label>
              <input
                id="optional-project-title"
                type="text"
                value={projectTitleInput}
                onChange={(e) => setProjectTitleInput(e.target.value)}
                placeholder="Leave blank to detect automatically from the request..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="client-request-textarea"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Original Client Message
                </label>
                <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {requestText.length.toLocaleString()} / 20,000 chars
                </span>
              </div>

              <textarea
                id="client-request-textarea"
                rows={7}
                value={requestText}
                onChange={(e) => {
                  setRequestText(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={PLACEHOLDER_TEXT}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            {clipboardFeedback && (
              <p className="text-xs text-amber-700 dark:text-amber-400">{clipboardFeedback}</p>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePasteClipboard}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Paste</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => runAnalysis(Boolean(activeBrief))}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Analyzing Request...</span>
                  </>
                ) : activeBrief ? (
                  <>
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>Reanalyze Request</span>
                  </>
                ) : (
                  <>
                    <SearchCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Analyze Request</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Loading Skeleton */}
      {isAnalyzing && (
        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
        </div>
      )}

      {/* Analysis Dashboard */}
      {!isAnalyzing && activeBrief && analysis && (
        <div className="mt-6 space-y-6">
          {/* 5 Summary Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Extracted Items
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-950 tabular-nums dark:text-white">
                {totalExtracted}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Confirmed Requirements
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                {analysis.confirmed.length}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                Unclear Requirements
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums dark:text-amber-400">
                {analysis.unclear.length}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-rose-700 dark:text-rose-400">
                Missing Decisions
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-rose-700 tabular-nums dark:text-rose-400">
                {analysis.missing.length}
              </p>
            </div>

            <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 sm:col-span-1 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Vague Phrases Detected
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-950 tabular-nums dark:text-white">
                {analysis.vaguePhrases.length}
              </p>
            </div>
          </div>

          {/* Stakeholder Review Activity Banner */}
          {(() => {
            const totalSections = analysis.briefSections.length;
            const approvedCount = analysis.briefSections.filter(
              (s) => activeBrief.sectionApprovals?.[s.id]?.status === 'approved'
            ).length;
            const changesCount = analysis.briefSections.filter(
              (s) => activeBrief.sectionApprovals?.[s.id]?.status === 'changes_requested'
            ).length;
            const openComments = (activeBrief.comments ?? []).filter((c) => !c.resolved).length;
            const totalComments = (activeBrief.comments ?? []).length;
            if (approvedCount === 0 && changesCount === 0 && totalComments === 0) return null;

            return (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-2 text-slate-600 tabular-nums dark:text-slate-300">
                  <MessageSquare
                    className="h-4 w-4 text-indigo-600 dark:text-indigo-400"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Stakeholder Review
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-emerald-700 dark:text-emerald-400">
                    {approvedCount}/{totalSections} approved
                  </span>
                  {changesCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-rose-700 dark:text-rose-400">
                        {changesCount} changes requested
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>
                    {openComments} open {openComments === 1 ? 'comment' : 'comments'}
                    {totalComments > openComments ? ` (${totalComments} total)` : ''}
                  </span>
                </div>
                <Link
                  to={`/briefs/${activeBrief.id}/present`}
                  className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:underline whitespace-nowrap shrink-0 dark:text-indigo-400"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Client View</span>
                </Link>
              </div>
            );
          })()}

          {/* Dashboard Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {(
                [
                  { key: 'analysis', label: 'Analysis & Evidence' },
                  { key: 'brief', label: 'Editable Project Brief' },
                  {
                    key: 'deliverables',
                    label: `Deliverables (${analysis.deliverables.filter((d) => d.type === 'confirmed').length})`,
                  },
                  {
                    key: 'questions',
                    label: `Clarification Questions (${analysis.questions.length})`,
                  },
                ] as Array<{ key: DashboardTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === tab.key
                      ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-400'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              {activeBrief.previousVersions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'history'
                      ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-400'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous Versions ({activeBrief.previousVersions.length})</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/briefs')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
            >
              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Saved Briefs</span>
            </button>
          </div>

          {/* Active Tab Content */}
          {activeTab === 'analysis' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <HighlightedRequestPanel
                  originalRequest={activeBrief.originalRequest}
                  analysis={analysis}
                  activeHighlightQuote={activeHighlightQuote}
                  activeEvidenceDetail={activeEvidenceDetail}
                  onToggleVagueResolved={handleToggleVagueResolved}
                  onSelectQuote={(quote, detail) => {
                    setActiveHighlightQuote(quote);
                    setActiveEvidenceDetail(detail);
                  }}
                />
              </div>

              <div className="lg:col-span-7">
                <AnalysisFindingsPanel
                  analysis={analysis}
                  onSelectQuote={(quote, detail) => {
                    setActiveHighlightQuote(quote);
                    setActiveEvidenceDetail(detail);
                  }}
                  onToggleUnclearResolved={handleToggleUnclearResolved}
                  onToggleMissingResolved={handleToggleMissingResolved}
                  onAddManualRequirement={handleAddManualRequirement}
                />
              </div>
            </div>
          )}

          {activeTab === 'brief' && (
            <EditableBriefPanel
              originalRequest={activeBrief.originalRequest}
              projectTitle={activeBrief.projectTitle}
              analysis={analysis}
              onUpdateTitle={(title) =>
                persistBriefUpdate({
                  ...activeBrief,
                  projectTitle: title,
                  analysis: { ...analysis, projectTitle: title },
                })
              }
              onUpdateSection={(sectionId, patch) =>
                persistBriefUpdate({
                  ...activeBrief,
                  analysis: {
                    ...analysis,
                    briefSections: analysis.briefSections.map((s) =>
                      s.id === sectionId ? { ...s, ...patch } : s
                    ),
                  },
                })
              }
              onDeleteSection={(sectionId) =>
                persistBriefUpdate({
                  ...activeBrief,
                  analysis: {
                    ...analysis,
                    briefSections: analysis.briefSections.filter((s) => s.id !== sectionId),
                  },
                })
              }
              onAddSection={(title) =>
                persistBriefUpdate({
                  ...activeBrief,
                  analysis: {
                    ...analysis,
                    briefSections: [
                      ...analysis.briefSections,
                      {
                        id: `sec-custom-${Date.now()}`,
                        key: `custom-${Date.now()}`,
                        title,
                        content: 'To Be Confirmed.',
                        isConfirmedBasis: false,
                      },
                    ],
                  },
                })
              }
              onRestoreOriginalBrief={() =>
                persistBriefUpdate({
                  ...activeBrief,
                  projectTitle: activeBrief.originalAnalysisSnapshot.projectTitle,
                  analysis: structuredClone(activeBrief.originalAnalysisSnapshot),
                })
              }
            />
          )}

          {activeTab === 'deliverables' && (
            <DeliverablesChecklistPanel
              deliverables={analysis.deliverables}
              onToggleItem={(delId) =>
                persistBriefUpdate({
                  ...activeBrief,
                  analysis: {
                    ...analysis,
                    deliverables: analysis.deliverables.map((d) =>
                      d.id === delId ? { ...d, completed: !d.completed } : d
                    ),
                  },
                })
              }
              onAddItem={(title, type) =>
                persistBriefUpdate({
                  ...activeBrief,
                  analysis: {
                    ...analysis,
                    deliverables: [
                      ...analysis.deliverables,
                      {
                        id: `del-custom-${Date.now()}`,
                        title,
                        type,
                        completed: false,
                        category: type === 'confirmed' ? 'Custom Deliverable' : 'Clarification Task',
                      },
                    ],
                  },
                })
              }
              onUpdateItemTitle={(delId, title) =>
                persistBriefUpdate({
                  ...activeBrief,
                  analysis: {
                    ...analysis,
                    deliverables: analysis.deliverables.map((d) =>
                      d.id === delId ? { ...d, title } : d
                    ),
                  },
                })
              }
              onDeleteItem={(delId) =>
                persistBriefUpdate({
                  ...activeBrief,
                  analysis: {
                    ...analysis,
                    deliverables: analysis.deliverables.filter((d) => d.id !== delId),
                  },
                })
              }
            />
          )}

          {activeTab === 'questions' && (
            <ClarificationQuestionsPanel
              analysis={analysis}
              isRegenerating={isRegeneratingQ}
              onToggleAnswered={(qId) =>
                persistBriefUpdate({
                  ...activeBrief,
                  analysis: {
                    ...analysis,
                    questions: analysis.questions.map((q) =>
                      q.id === qId ? { ...q, answered: !q.answered } : q
                    ),
                  },
                })
              }
              onUpdateQuestionText={(qId, text) =>
                persistBriefUpdate({
                  ...activeBrief,
                  analysis: {
                    ...analysis,
                    questions: analysis.questions.map((q) =>
                      q.id === qId ? { ...q, question: text } : q
                    ),
                  },
                })
              }
              onRegenerateQuestions={handleRegenerateQuestions}
            />
          )}

          {activeTab === 'history' && activeBrief.previousVersions.length > 0 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Reanalysis Version History
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Compare the current analysis against earlier revisions of this request.
                </p>
              </div>

              {activeBrief.previousVersions.map((ver, idx) => (
                <div
                  key={ver.timestamp}
                  className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      Previous Version {activeBrief.previousVersions.length - idx}
                    </p>
                    <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {new Date(ver.timestamp).toLocaleString()} · {ver.analysis.confirmed.length} confirmed ·{' '}
                      {ver.analysis.unclear.length + ver.analysis.missing.length} unresolved
                    </p>
                  </div>
                  <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed whitespace-pre-wrap text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    {ver.originalRequest}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
