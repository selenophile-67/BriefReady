import { jsPDF } from 'jspdf';
import type { AnalysisResult, SavedBrief } from '../types/brief';

export const PENDING_CLARIFICATION_NOTICE =
  'Some project details remain unconfirmed. Please review the pending clarifications with your client before treating this brief as final.';

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function formatConfirmedRequirementsText(analysis: AnalysisResult): string {
  if (analysis.confirmed.length === 0) {
    return 'No explicitly confirmed requirements were extracted from the request.';
  }
  return analysis.confirmed
    .map(
      (item, idx) =>
        `${idx + 1}. [${item.category}] ${item.requirement}\n   Detail: ${item.details}\n   Evidence: "${item.sourceQuote}"${
          item.sourceType === 'manual' ? ` (Added manually: ${item.manualSourceNote || 'Client follow-up'})` : ''
        }`
    )
    .join('\n\n');
}

export function formatDeliverablesText(analysis: AnalysisResult): string {
  const confirmed = analysis.deliverables.filter((d) => d.type === 'confirmed');
  const pending = analysis.deliverables.filter((d) => d.type === 'pending_decision');

  const lines: string[] = ['CONFIRMED DELIVERABLES'];
  if (confirmed.length === 0) {
    lines.push('- No confirmed deliverables yet.');
  } else {
    for (const item of confirmed) {
      lines.push(`- [${item.completed ? 'x' : ' '}] ${item.title}`);
    }
  }

  lines.push('\nPENDING SCOPE DECISIONS (Clarification Tasks)');
  if (pending.length === 0) {
    lines.push('- No pending scope decisions.');
  } else {
    for (const item of pending) {
      lines.push(`- [${item.completed ? 'x' : ' '}] ${item.title}`);
    }
  }

  return lines.join('\n');
}

export function formatQuestionsText(analysis: AnalysisResult, onlyUnanswered = false): string {
  const list = onlyUnanswered
    ? analysis.questions.filter((q) => !q.answered)
    : analysis.questions;

  if (list.length === 0) {
    return 'No open clarification questions.';
  }

  const groups: Array<{ label: string; key: 'high' | 'medium' | 'low' }> = [
    { label: 'High Priority', key: 'high' },
    { label: 'Medium Priority', key: 'medium' },
    { label: 'Low Priority', key: 'low' },
  ];

  const blocks: string[] = [];
  let counter = 1;

  for (const g of groups) {
    const items = list.filter((q) => q.priority === g.key);
    if (items.length === 0) continue;
    blocks.push(`${g.label}:`);
    for (const q of items) {
      blocks.push(`${counter}. ${q.question}${q.answered ? ' [Answered]' : ''}`);
      counter += 1;
    }
    blocks.push('');
  }

  return blocks.join('\n').trim();
}

export function formatClientMessageText(
  analysis: AnalysisResult,
  selectedIds?: Set<string>
): string {
  const selected = analysis.questions.filter(
    (q) => !q.answered && (!selectedIds || selectedIds.size === 0 || selectedIds.has(q.id))
  );

  const intro =
    'Hi! Thank you for sharing the project requirements. Before we begin, I would like to clarify a few details to ensure that the final result matches your expectations.\n';

  if (selected.length === 0) {
    return `${intro}\nEverything from your initial request is clear—please let me know if there are any additional constraints before we finalize the plan.`;
  }

  const order: Array<'high' | 'medium' | 'low'> = ['high', 'medium', 'low'];
  const sorted = [...selected].sort(
    (a, b) => order.indexOf(a.priority) - order.indexOf(b.priority)
  );

  const numbered = sorted.map((q, idx) => `${idx + 1}. ${q.question}`).join('\n');
  return `${intro}\n${numbered}\n\nOnce we confirm these details, I will send over the finalized project brief and timeline.`;
}

export function formatCompleteBriefMarkdown(brief: SavedBrief): string {
  const { analysis, originalRequest, projectTitle, createdAt } = brief;
  const confirmedBlock = formatConfirmedRequirementsText(analysis);
  const deliverablesBlock = formatDeliverablesText(analysis);
  const questionsBlock = formatQuestionsText(analysis);

  const unclearBlock =
    analysis.unclear.length === 0
      ? '- None detected.'
      : analysis.unclear
          .map(
            (u) =>
              `- **${u.phrase}** (${u.resolved ? 'Resolved' : 'Unclear'}): ${u.reason} Clarification: ${u.clarification} (Quote: "${u.sourceQuote}")`
          )
          .join('\n');

  const missingBlock =
    analysis.missing.length === 0
      ? '- None detected.'
      : analysis.missing
          .map(
            (m) =>
              `- **${m.decision}** [${m.category}]: ${m.reason}`
          )
          .join('\n');

  const sectionsBlock = analysis.briefSections
    .map(
      (s) =>
        `### ${s.title}\n${s.content}${s.notes ? `\n\n_Notes:_ ${s.notes}` : ''}`
    )
    .join('\n\n');

  return `# BriefReady — Project Brief: ${projectTitle}
Generated by BriefReady ("Clarify Before You Commit. Build Without Guesswork.")
Created: ${new Date(createdAt).toLocaleString()}

> **Notice:** ${PENDING_CLARIFICATION_NOTICE}

---

## Original Client Request
> ${originalRequest.replace(/\n/g, '\n> ')}

---

## Structured Project Brief
${sectionsBlock}

---

## Confirmed Requirements (Evidence-Backed)
${confirmedBlock}

---

## Unclear Requirements
${unclearBlock}

---

## Missing Decisions
${missingBlock}

---

## Deliverables Checklist
${deliverablesBlock}

---

## Client Clarification Questions
${questionsBlock}
`;
}

export function formatCompleteBriefTxt(brief: SavedBrief): string {
  return formatCompleteBriefMarkdown(brief)
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/\*\*/g, '')
    .replace(/^>\s?/gm, '');
}

function safeFileSlug(title: string): string {
  return (
    title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project-brief'
  );
}

export function downloadMarkdownFile(brief: SavedBrief): void {
  const content = formatCompleteBriefMarkdown(brief);
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${safeFileSlug(brief.projectTitle)}-briefready.md`);
}

export function downloadTxtFile(brief: SavedBrief): void {
  const content = formatCompleteBriefTxt(brief);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${safeFileSlug(brief.projectTitle)}-briefready.txt`);
}

export function downloadPdfFile(brief: SavedBrief): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 46;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 24) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 50;
    }
  };

  const writeHeading = (text: string, size = 13) => {
    ensureSpace(32);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(size);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(text, maxWidth);
    doc.text(lines, margin, y);
    y += lines.length * (size + 4) + 6;
  };

  const writeBody = (text: string, size = 10, muted = false) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    if (muted) {
      doc.setTextColor(71, 85, 105);
    } else {
      doc.setTextColor(30, 41, 59);
    }
    const paragraphs = text.split('\n');
    for (const para of paragraphs) {
      const lines = doc.splitTextToSize(para || ' ', maxWidth);
      for (const line of lines) {
        ensureSpace(16);
        doc.text(line, margin, y);
        y += size + 4;
      }
    }
    y += 6;
  };

  // Header brand
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(79, 70, 229);
  doc.text('BRIEFREADY — PROJECT BRIEF REVIEW', margin, y);
  y += 18;

  writeHeading(brief.projectTitle, 18);
  writeBody(`Created: ${new Date(brief.createdAt).toLocaleString()}`, 9, true);

  // Notice box
  ensureSpace(44);
  doc.setFillColor(254, 243, 199);
  doc.roundedRect(margin, y, maxWidth, 38, 4, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(146, 64, 14);
  const noticeLines = doc.splitTextToSize(`Notice: ${PENDING_CLARIFICATION_NOTICE}`, maxWidth - 20);
  doc.text(noticeLines, margin + 10, y + 15);
  y += 52;

  writeHeading('Original Client Request', 12);
  writeBody(brief.originalRequest, 10, true);

  writeHeading('Structured Project Brief', 12);
  for (const section of brief.analysis.briefSections) {
    writeHeading(section.title, 10.5);
    writeBody(section.content, 9.5);
    if (section.notes) {
      writeBody(`Notes: ${section.notes}`, 9, true);
    }
  }

  writeHeading('Confirmed Requirements', 12);
  writeBody(formatConfirmedRequirementsText(brief.analysis), 9.5);

  writeHeading('Unclear Requirements', 12);
  if (brief.analysis.unclear.length === 0) {
    writeBody('None detected.', 9.5, true);
  } else {
    for (const u of brief.analysis.unclear) {
      writeBody(`• ${u.phrase}: ${u.reason} Clarification: ${u.clarification} (Quote: "${u.sourceQuote}")`, 9.5);
    }
  }

  writeHeading('Missing Decisions', 12);
  if (brief.analysis.missing.length === 0) {
    writeBody('None detected.', 9.5, true);
  } else {
    for (const m of brief.analysis.missing) {
      writeBody(`• ${m.decision} [${m.category}]: ${m.reason}`, 9.5);
    }
  }

  writeHeading('Deliverables Checklist', 12);
  writeBody(formatDeliverablesText(brief.analysis), 9.5);

  writeHeading('Client Clarification Questions', 12);
  writeBody(formatQuestionsText(brief.analysis), 9.5);

  doc.save(`${safeFileSlug(brief.projectTitle)}-briefready.pdf`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
