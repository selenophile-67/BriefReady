import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="space-y-4">
        <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
          About BriefReady
        </p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          Clarify Before You Commit. Build Without Guesswork.
        </h1>
        <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
          BriefReady was created for freelancers, engineers, designers, and small agencies who
          regularly receive ambiguous client emails and chat messages. Instead of turning vague
          requests into confident-sounding guesses, BriefReady maintains strict separation between
          verified client facts and open questions.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            Core Principle: Zero Assumptions
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Every confirmed requirement must point to an exact verbatim quotation in the client&apos;s
            original request. If a feature, technology, deadline, or responsibility is not stated, it
            remains marked as Missing until confirmed.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
            AI + Deterministic Demo Mode
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            When configured, server-side AI performs deep natural-language requirement extraction. If
            an API key is unavailable or you prefer offline testing, BriefReady&apos;s rule-based
            NLP engine keeps the complete workflow operational.
          </p>
        </div>
      </div>

      <div className="mt-10 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Classification Standards
        </h2>
        <dl className="mt-5 space-y-4 text-sm">
          <div>
            <dt className="font-semibold text-emerald-700 dark:text-emerald-400">Confirmed</dt>
            <dd className="mt-1 text-slate-600 dark:text-slate-300">
              Explicitly stated in the original request with a verifiable verbatim quote. Included in
              the confirmed deliverables checklist.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-amber-700 dark:text-amber-400">Unclear</dt>
            <dd className="mt-1 text-slate-600 dark:text-slate-300">
              Mentioned by the client using subjective or unquantified terms (such as &ldquo;modern&rdquo;,
              &ldquo;fast&rdquo;, or &ldquo;ASAP&rdquo;). Flagged for clarification rather than assumed.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-rose-700 dark:text-rose-400">Missing</dt>
            <dd className="mt-1 text-slate-600 dark:text-slate-300">
              Important architectural, scope, content, hosting, or budget decisions absent from the
              request. Surfaced as Pending Scope Decisions and prioritized client questions.
            </dd>
          </div>
        </dl>

        <div className="mt-8">
          <button
            type="button"
            onClick={() => navigate('/create')}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 cursor-pointer"
          >
            <span>Try BriefReady Workspace</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
