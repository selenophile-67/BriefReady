import { Check, ChevronDown, Copy, Download, FileDown, FileText } from 'lucide-react';
import { useState } from 'react';
import type { SavedBrief } from '../types/brief';
import {
  copyTextToClipboard,
  downloadMarkdownFile,
  downloadPdfFile,
  downloadTxtFile,
  formatClientMessageText,
  formatCompleteBriefMarkdown,
  formatConfirmedRequirementsText,
  formatDeliverablesText,
  formatQuestionsText,
} from '../utils/exportUtils';

interface ExportToolbarProps {
  brief: SavedBrief;
}

export function ExportToolbar({ brief }: ExportToolbarProps) {
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);
  const [copyMenuOpen, setCopyMenuOpen] = useState(false);

  const handleCopy = async (label: string, content: string) => {
    const ok = await copyTextToClipboard(content);
    setCopyMenuOpen(false);
    if (ok) {
      setCopiedLabel(label);
      setTimeout(() => setCopiedLabel(null), 2000);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Copy Dropdown */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setCopyMenuOpen((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          {copiedLabel ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span>Copied {copiedLabel}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
            </>
          )}
        </button>

        {copyMenuOpen && (
          <div className="absolute right-0 z-30 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => handleCopy('Complete Brief', formatCompleteBriefMarkdown(brief))}
              className="flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Copy Complete Brief
            </button>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'Confirmed Requirements',
                  formatConfirmedRequirementsText(brief.analysis)
                )
              }
              className="flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Copy Confirmed Requirements
            </button>
            <button
              type="button"
              onClick={() =>
                handleCopy('Deliverables Checklist', formatDeliverablesText(brief.analysis))
              }
              className="flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Copy Deliverables Checklist
            </button>
            <button
              type="button"
              onClick={() =>
                handleCopy('Clarification Questions', formatQuestionsText(brief.analysis))
              }
              className="flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Copy Clarification Questions
            </button>
            <button
              type="button"
              onClick={() =>
                handleCopy('Client Message', formatClientMessageText(brief.analysis))
              }
              className="flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Copy Client Message
            </button>
          </div>
        )}
      </div>

      {/* Direct Exports */}
      <button
        type="button"
        onClick={() => downloadPdfFile(brief)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
        <span>PDF</span>
      </button>

      <button
        type="button"
        onClick={() => downloadMarkdownFile(brief)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Markdown</span>
      </button>

      <button
        type="button"
        onClick={() => downloadTxtFile(brief)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
        <span>TXT</span>
      </button>
    </div>
  );
}
