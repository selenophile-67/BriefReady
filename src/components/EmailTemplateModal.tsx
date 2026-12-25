import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Mail,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { SavedBrief } from '../types/brief';
import {
  briefHasUnresolvedItems,
  buildMailtoHref,
  copyRichEmailToClipboard,
  copyTextToClipboard,
  downloadEmailEmlFile,
  downloadEmailHtmlFile,
  type EmailTemplateOptions,
  formatEmailTemplateHtml,
  formatEmailTemplatePlainText,
  getDefaultEmailTemplateOptions,
} from '../utils/exportUtils';

interface EmailTemplateModalProps {
  brief: SavedBrief;
  isOpen: boolean;
  onClose: () => void;
}

type PreviewMode = 'formatted' | 'plain' | 'html';

export function EmailTemplateModal({ brief, isOpen, onClose }: EmailTemplateModalProps) {
  const [options, setOptions] = useState<EmailTemplateOptions>(() =>
    getDefaultEmailTemplateOptions(brief)
  );
  const [previewMode, setPreviewMode] = useState<PreviewMode>('formatted');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setOptions(getDefaultEmailTemplateOptions(brief));
      setFeedback(null);
      setPreviewMode('formatted');
    }
  }, [isOpen, brief]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const html = useMemo(() => formatEmailTemplateHtml(brief, options), [brief, options]);
  const plainText = useMemo(
    () => formatEmailTemplatePlainText(brief, options),
    [brief, options]
  );
  const mailtoInfo = useMemo(() => buildMailtoHref(brief, options), [brief, options]);
  const hasUnresolved = useMemo(() => briefHasUnresolvedItems(brief), [brief]);

  if (!isOpen) return null;

  const showFeedback = (message: string) => {
    setFeedback(message);
    setTimeout(() => setFeedback((curr) => (curr === message ? null : curr)), 2600);
  };

  const handleCopyFormatted = async () => {
    const result = await copyRichEmailToClipboard(html, plainText);
    if (result === 'rich') {
      showFeedback('Formatted email copied — paste directly into Gmail, Outlook, or Apple Mail.');
    } else if (result === 'plain') {
      showFeedback('Plain text copied (browser did not support rich HTML clipboard).');
    } else {
      showFeedback('Unable to copy automatically — please download the .eml or .html file.');
    }
  };

  const handleCopyPlain = async () => {
    const ok = await copyTextToClipboard(plainText);
    showFeedback(ok ? 'Plain-text email copied.' : 'Copy failed — please select and copy manually.');
  };

  const handleCopyHtml = async () => {
    const ok = await copyTextToClipboard(html);
    showFeedback(ok ? 'HTML source copied.' : 'Copy failed — please select and copy manually.');
  };

  const updateOption = <K extends keyof EmailTemplateOptions>(
    key: K,
    value: EmailTemplateOptions[K]
  ) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  };

  const toggleItems: Array<{
    key: keyof Pick<
      EmailTemplateOptions,
      | 'includeBriefSections'
      | 'includeConfirmedRequirements'
      | 'includeDeliverables'
      | 'includePendingClarifications'
      | 'includeQuestions'
      | 'includeOriginalRequest'
      | 'includeNotes'
    >;
    label: string;
    helper: string;
  }> = [
    {
      key: 'includeBriefSections',
      label: 'Structured Brief Sections',
      helper: 'Your edited overview, scope, timeline, and sections',
    },
    {
      key: 'includeConfirmedRequirements',
      label: 'Confirmed Requirements',
      helper: 'Verified requirements with exact supporting quotes',
    },
    {
      key: 'includeDeliverables',
      label: 'Deliverables Checklist',
      helper: 'Confirmed build items and pending scope tasks',
    },
    {
      key: 'includePendingClarifications',
      label: 'Pending Clarifications',
      helper: 'Unresolved unclear, missing, or risk items',
    },
    {
      key: 'includeQuestions',
      label: 'Unanswered Questions',
      helper: 'Prioritized client questions still awaiting reply',
    },
    {
      key: 'includeOriginalRequest',
      label: 'Original Client Request',
      helper: 'Preserves the client’s original message for reference',
    },
    {
      key: 'includeNotes',
      label: 'Internal Section Notes',
      helper: 'Off by default so internal notes stay private',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-template-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
              <Mail className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="email-template-modal-title"
                className="font-display text-base font-bold text-slate-950 sm:text-lg dark:text-white"
              >
                Export as Client Email Template
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Customize details, preview the formatted HTML or plain-text email, and copy or download ready to send.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close email template modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12 lg:overflow-hidden">
          {/* Left: Customization Controls */}
          <div className="space-y-5 border-b border-slate-200 p-5 sm:p-6 lg:col-span-5 lg:overflow-y-auto lg:border-r lg:border-b-0 dark:border-slate-800">
            {hasUnresolved && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>
                  This brief still has unconfirmed items, so the template includes a clarification notice by default.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="email-recipient-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Client Name
                </label>
                <input
                  id="email-recipient-name"
                  type="text"
                  value={options.recipientName}
                  onChange={(e) => updateOption('recipientName', e.target.value)}
                  placeholder="e.g., Jordan"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="email-recipient-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Client Email (Optional)
                </label>
                <input
                  id="email-recipient-email"
                  type="email"
                  value={options.recipientEmail}
                  onChange={(e) => updateOption('recipientEmail', e.target.value)}
                  placeholder="client@company.com"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="email-sender-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Your Name / Sign-off
                </label>
                <input
                  id="email-sender-name"
                  type="text"
                  value={options.senderName}
                  onChange={(e) => updateOption('senderName', e.target.value)}
                  placeholder="e.g., Alex Morgan"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="email-subject"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Subject Line
                </label>
                <input
                  id="email-subject"
                  type="text"
                  value={options.subject}
                  onChange={(e) => updateOption('subject', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email-intro"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Opening Message
              </label>
              <textarea
                id="email-intro"
                rows={3}
                value={options.introMessage}
                onChange={(e) => updateOption('introMessage', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="email-closing"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Closing Message
              </label>
              <textarea
                id="email-closing"
                rows={2}
                value={options.closingMessage}
                onChange={(e) => updateOption('closingMessage', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                Included Sections
              </h3>
              <div className="mt-2.5 space-y-2">
                {toggleItems.map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 transition-colors hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:bg-slate-900"
                  >
                    <input
                      type="checkbox"
                      checked={options[item.key]}
                      onChange={(e) => updateOption(item.key, e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="flex-1">
                      <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {item.helper}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Email Preview */}
          <div className="flex flex-col bg-slate-50/80 lg:col-span-7 lg:overflow-hidden dark:bg-slate-900/50">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setPreviewMode('formatted')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewMode === 'formatted'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Formatted Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('plain')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewMode === 'plain'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Plain Text</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('html')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewMode === 'html'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>HTML Source</span>
                </button>
              </div>

              <span className="truncate text-xs text-slate-500 max-w-xs dark:text-slate-400">
                Subject: <strong className="text-slate-700 dark:text-slate-200">{options.subject || '(No subject)'}</strong>
              </span>
            </div>

            <div className="flex-1 overflow-auto p-4 sm:p-5">
              {previewMode === 'formatted' && (
                <iframe
                  title="Formatted email template preview"
                  sandbox=""
                  srcDoc={html}
                  className="h-[460px] w-full rounded-xl border border-slate-200 bg-white lg:h-full lg:min-h-[480px] dark:border-slate-800"
                />
              )}

              {previewMode === 'plain' && (
                <pre className="h-[460px] overflow-auto rounded-xl border border-slate-200 bg-white p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-800 lg:h-full lg:min-h-[480px] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                  {plainText}
                </pre>
              )}

              {previewMode === 'html' && (
                <pre className="h-[460px] overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-slate-200 lg:h-full lg:min-h-[480px] dark:border-slate-800">
                  {html}
                </pre>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:px-6 dark:border-slate-800 dark:bg-slate-950">
          {feedback && (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{feedback}</span>
            </div>
          )}

          {mailtoInfo.truncated && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Note: This brief exceeds standard mail-link URL length, so &ldquo;Open in Mail App&rdquo; uses a shortened body. Use <strong>Copy Formatted Email</strong> or <strong>Download .eml</strong> for the complete brief.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyFormatted}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Formatted Email</span>
              </button>

              <button
                type="button"
                onClick={handleCopyPlain}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <span>Copy Plain Text</span>
              </button>

              <button
                type="button"
                onClick={handleCopyHtml}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <span>Copy HTML</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  downloadEmailEmlFile(brief, options);
                  showFeedback('Downloaded .eml email draft (opens in Outlook, Apple Mail, Thunderbird).');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download .eml</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  downloadEmailHtmlFile(brief, options);
                  showFeedback('Downloaded .html email template file.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download .html</span>
              </button>

              <a
                href={mailtoInfo.href}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 whitespace-nowrap shrink-0 dark:border-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300 dark:hover:bg-indigo-950"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open in Mail App</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
