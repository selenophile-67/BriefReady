import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Download,
  FileEdit,
  HelpCircle,
  MessageSquareQuote,
  SearchCheck,
  ShieldAlert,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatusIndicator } from '../components/StatusIndicator';

const FEATURES = [
  {
    icon: SearchCheck,
    title: 'Smart Requirement Extraction',
    description:
      'Separates explicit client facts from subjective expectations across pages, features, deadlines, and responsibilities.',
    span: 'md:col-span-2',
  },
  {
    icon: AlertTriangle,
    title: 'Ambiguity Detection',
    description:
      'Flags subjective words like "modern", "fast", "ASAP", and "all necessary features" with concrete clarification prompts.',
    span: 'md:col-span-1',
  },
  {
    icon: HelpCircle,
    title: 'Missing Information Identification',
    description:
      'Surfaces unstated project decisions—such as payment gateways, hosting, user roles, or page counts—without inventing answers.',
    span: 'md:col-span-1',
  },
  {
    icon: MessageSquareQuote,
    title: 'Evidence-Based Analysis',
    description:
      'Every confirmed requirement links directly to an exact verbatim quotation in the client’s original message.',
    span: 'md:col-span-2',
  },
  {
    icon: FileEdit,
    title: 'Editable Project Briefs',
    description:
      'Modify sections, add follow-up client notes, or restore the originally generated brief at any time.',
    span: 'md:col-span-1',
  },
  {
    icon: ClipboardList,
    title: 'Automated Deliverables Checklist',
    description:
      'Builds a confirmed work checklist separately from pending scope decisions so unverified tasks never sneak into scope.',
    span: 'md:col-span-1',
  },
  {
    icon: ShieldAlert,
    title: 'Client Clarification Questions',
    description:
      'Generates prioritized High, Medium, and Low impact questions formatted into a ready-to-send client message.',
    span: 'md:col-span-1',
  },
  {
    icon: Download,
    title: 'Copy and Export Functionality',
    description:
      'Copy targeted sections to your clipboard or download clean PDF, Markdown, and plain-text project briefs.',
    span: 'md:col-span-1',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const [heroView, setHeroView] = useState<'transformed' | 'raw'>('transformed');

  const handleTryEcommerceExample = () => {
    navigate('/create', {
      state: {
        presetText:
          'Build a modern e-commerce website quickly. It should look professional, be user-friendly, and have all necessary features for selling products online.',
        presetTitle: 'Online Storefront',
      },
    });
  };

  return (
    <div className="bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white py-16 sm:py-24 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
              BriefReady · Clarify Before You Commit
            </p>

            <h1
              className="font-display font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.1]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
            >
              Stop Guessing. Start Building with Clarity.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Turn unclear client requests into structured project briefs. Identify what&apos;s
              confirmed, discover what&apos;s missing, and ask the right questions before starting
              work.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/create')}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Analyze My Request</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() =>
                  document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })
                }
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                See How It Works
              </button>
            </div>
          </motion.div>

          {/* Illustrative Transformation Visual */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Client Request Transformation Preview
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Never presents an assumption as a confirmed requirement
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-slate-200/80 p-1 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setHeroView('transformed')}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      heroView === 'transformed'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    Structured Brief
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroView('raw')}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      heroView === 'raw'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    Original Request
                  </button>
                </div>
              </div>

              {heroView === 'raw' ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                    <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                      Unreviewed Client Message
                    </p>
                    <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                      &ldquo;Build a <span className="rounded bg-amber-100 px-1 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">modern</span> website for my business{' '}
                      <span className="rounded bg-amber-100 px-1 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">as soon as possible</span>. It should look{' '}
                      <span className="rounded bg-amber-100 px-1 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">professional</span> and have{' '}
                      <span className="rounded bg-amber-100 px-1 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">all the necessary features</span>.&rdquo;
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Highlighted words lack measurable criteria. BriefReady keeps the exact quote and isolates each gap.
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Project Type: Business Website
                      </p>
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        Evidence: &ldquo;website for my business&rdquo;
                      </p>
                    </div>
                    <StatusIndicator status="confirmed" />
                  </div>

                  <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Visual Direction &amp; Timeline (&ldquo;modern&rdquo;, &ldquo;ASAP&rdquo;)
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Subjective styling and unscheduled urgency require client confirmation.
                      </p>
                    </div>
                    <StatusIndicator status="unclear" />
                  </div>

                  <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Page Count, Content Owner &amp; Budget
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        No supporting information found in the original message.
                      </p>
                    </div>
                    <StatusIndicator status="missing" />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-b border-slate-200 bg-slate-50 py-16 sm:py-20 dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
              How It Works
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-400">
              Move from raw email threads to an evidence-backed project plan in three transparent steps.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <p className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                01. Step One
              </p>
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                Paste Your Request
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Paste an email, chat message, or project description received from your client without
                rewriting or summarizing it first.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <p className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                02. Step Two
              </p>
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                Review the Analysis
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                BriefReady identifies confirmed requirements, unclear statements, missing
                information, and vague terminology linked to exact quotes.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <p className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                03. Step Three
              </p>
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                Generate Your Brief
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Receive an editable project brief, confirmed deliverables checklist, and prioritized
                client clarification questions ready to export.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="border-b border-slate-200 bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
              Built for Scope Transparency
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-400">
              Every module is designed to prevent unstated assumptions from turning into unpaid scope creep.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className={`${feat.span} rounded-xl border border-slate-200 bg-slate-50/60 p-6 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:bg-slate-900`}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Example Transformation Section */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-10 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-xs font-semibold tracking-wide text-indigo-600 dark:text-indigo-400">
                  Sample Transformation
                </p>
                <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                  Why One Short Sentence Needs Six Questions
                </h2>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Original Client Request
                  </p>
                  <p className="mt-1.5 font-medium text-slate-900 dark:text-slate-100">
                    &ldquo;Build a modern e-commerce website quickly.&rdquo;
                  </p>
                </div>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Instead of assuming Stripe checkout, a 50-product catalog, or a 2-week deadline,
                  BriefReady isolates the single confirmed fact and surfaces every missing decision
                  before quoting or coding.
                </p>
                <button
                  type="button"
                  onClick={handleTryEcommerceExample}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 cursor-pointer"
                >
                  <span>Load This Example in Workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="lg:col-span-7 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/60">
                {[
                  {
                    item: 'Website type: E-commerce website',
                    detail: 'Explicitly stated in "e-commerce website".',
                    status: 'confirmed' as const,
                  },
                  {
                    item: 'Design style: Modern',
                    detail: 'Subjective direction—requires visual reference examples.',
                    status: 'unclear' as const,
                  },
                  {
                    item: 'Product catalog',
                    detail: 'Product count, variants, and categories are unstated.',
                    status: 'missing' as const,
                  },
                  {
                    item: 'Payment integration',
                    detail: 'No payment gateway or checkout method mentioned.',
                    status: 'missing' as const,
                  },
                  {
                    item: 'Delivery deadline: Quickly',
                    detail: 'No concrete target date or milestone calendar specified.',
                    status: 'unclear' as const,
                  },
                  {
                    item: 'Number of pages',
                    detail: 'Storefront pages, legal pages, and account views unspecified.',
                    status: 'missing' as const,
                  },
                ].map((row) => (
                  <div
                    key={row.item}
                    className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {row.item}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{row.detail}</p>
                    </div>
                    <StatusIndicator status={row.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
