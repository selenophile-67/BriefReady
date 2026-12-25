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

export interface EmailTemplateOptions {
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  subject: string;
  introMessage: string;
  closingMessage: string;
  includeOriginalRequest: boolean;
  includeBriefSections: boolean;
  includeConfirmedRequirements: boolean;
  includeDeliverables: boolean;
  includePendingClarifications: boolean;
  includeQuestions: boolean;
  includeNotes: boolean;
}

export function getDefaultEmailTemplateOptions(brief: SavedBrief): EmailTemplateOptions {
  const hasUnresolved =
    brief.analysis.unclear.some((u) => !u.resolved) ||
    brief.analysis.missing.some((m) => !m.resolved) ||
    brief.analysis.scopeCreepAlerts.some((s) => !s.resolved) ||
    brief.analysis.contradictions.some((c) => !c.resolved);

  return {
    recipientName: '',
    recipientEmail: '',
    senderName: '',
    subject: hasUnresolved
      ? `Project Brief & Clarifications: ${brief.projectTitle}`
      : `Finalized Project Brief: ${brief.projectTitle}`,
    introMessage: hasUnresolved
      ? 'Thank you for sharing the details for this project. I have organized everything confirmed so far into a structured brief below, along with a few items that need your confirmation before we finalize scope and begin work.'
      : 'Thank you for working through the details with me. Below is the finalized project brief summarizing our agreed scope, deliverables, and key requirements. Please reply to confirm everything looks accurate so we can get started.',
    closingMessage: hasUnresolved
      ? 'Once you reply with your feedback on the pending clarifications above, I will send over the finalized brief and confirm the schedule.'
      : 'Please reply with your approval or let me know if any adjustment is needed before kickoff.',
    includeOriginalRequest: true,
    includeBriefSections: true,
    includeConfirmedRequirements: true,
    includeDeliverables: true,
    includePendingClarifications: hasUnresolved,
    includeQuestions: hasUnresolved,
    includeNotes: false,
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function formatMultilineHtml(text: string): string {
  return escapeHtml(text).replace(/\n/g, '<br />');
}

export function briefHasUnresolvedItems(brief: SavedBrief): boolean {
  return (
    brief.analysis.unclear.some((u) => !u.resolved) ||
    brief.analysis.missing.some((m) => !m.resolved) ||
    brief.analysis.scopeCreepAlerts.some((s) => !s.resolved) ||
    brief.analysis.contradictions.some((c) => !c.resolved)
  );
}

export function formatEmailTemplatePlainText(
  brief: SavedBrief,
  options: EmailTemplateOptions
): string {
  const { analysis } = brief;
  const greeting = options.recipientName.trim()
    ? `Hi ${options.recipientName.trim()},`
    : 'Hi,';
  const lines: string[] = [greeting, '', options.introMessage.trim(), ''];

  const hasUnresolved = briefHasUnresolvedItems(brief);
  if (hasUnresolved) {
    lines.push(`NOTE: ${PENDING_CLARIFICATION_NOTICE}`, '');
  }

  lines.push('========================================');
  lines.push(`PROJECT BRIEF: ${brief.projectTitle.toUpperCase()}`);
  lines.push(`Prepared: ${new Date(brief.updatedAt || brief.createdAt).toLocaleDateString()}`);
  lines.push('========================================', '');

  if (options.includeBriefSections && analysis.briefSections.length > 0) {
    for (const sec of analysis.briefSections) {
      lines.push(sec.title.toUpperCase());
      lines.push(sec.content);
      if (options.includeNotes && sec.notes?.trim()) {
        lines.push(`Note: ${sec.notes.trim()}`);
      }
      lines.push('');
    }
  }

  if (options.includeConfirmedRequirements) {
    lines.push('CONFIRMED REQUIREMENTS');
    lines.push(formatConfirmedRequirementsText(analysis), '');
  }

  if (options.includeDeliverables) {
    lines.push(formatDeliverablesText(analysis), '');
  }

  if (options.includePendingClarifications) {
    const openUnclear = analysis.unclear.filter((u) => !u.resolved);
    const openMissing = analysis.missing.filter((m) => !m.resolved);
    const openScope = analysis.scopeCreepAlerts.filter((s) => !s.resolved);
    const openConflicts = analysis.contradictions.filter((c) => !c.resolved);

    if (
      openUnclear.length > 0 ||
      openMissing.length > 0 ||
      openScope.length > 0 ||
      openConflicts.length > 0
    ) {
      lines.push('PENDING CLARIFICATIONS');
      for (const u of openUnclear) {
        lines.push(`- [Unclear] "${u.phrase}": ${u.clarification}`);
      }
      for (const m of openMissing) {
        lines.push(`- [Missing] ${m.decision}: ${m.reason}`);
      }
      for (const s of openScope) {
        lines.push(`- [Scope Boundary] "${s.phrase}": ${s.riskExplanation}`);
      }
      for (const c of openConflicts) {
        lines.push(`- [Conflict] ${c.topic}: "${c.statementA}" vs. "${c.statementB}"`);
      }
      lines.push('');
    }
  }

  if (options.includeQuestions) {
    const unanswered = analysis.questions.filter((q) => !q.answered);
    if (unanswered.length > 0) {
      lines.push('QUESTIONS TO CONFIRM');
      lines.push(formatQuestionsText(analysis, true), '');
    }
  }

  if (options.includeOriginalRequest) {
    lines.push('ORIGINAL CLIENT REQUEST (FOR REFERENCE)');
    lines.push(brief.originalRequest.trim(), '');
  }

  if (options.closingMessage.trim()) {
    lines.push(options.closingMessage.trim(), '');
  }

  lines.push('Best regards,');
  lines.push(options.senderName.trim() || '[Your Name]');

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function formatEmailTemplateHtml(
  brief: SavedBrief,
  options: EmailTemplateOptions
): string {
  const { analysis } = brief;
  const greeting = options.recipientName.trim()
    ? `Hi ${escapeHtml(options.recipientName.trim())},`
    : 'Hi,';
  const senderLabel = escapeHtml(options.senderName.trim() || '[Your Name]');
  const dateLabel = escapeHtml(
    new Date(brief.updatedAt || brief.createdAt).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  );
  const hasUnresolved = briefHasUnresolvedItems(brief);

  const sectionHtmlParts: string[] = [];

  if (options.includeBriefSections && analysis.briefSections.length > 0) {
    const rows = analysis.briefSections
      .map(
        (sec) => `
        <tr>
          <td style="padding:14px 16px;border-bottom:1px solid #e2e8f0;vertical-align:top;">
            <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">${escapeHtml(sec.title)}</div>
            <div style="font-size:13px;line-height:1.55;color:#334155;">${formatMultilineHtml(sec.content)}</div>
            ${
              options.includeNotes && sec.notes?.trim()
                ? `<div style="margin-top:8px;padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;font-size:12px;color:#475569;"><strong>Note:</strong> ${formatMultilineHtml(sec.notes.trim())}</div>`
                : ''
            }
          </td>
        </tr>`
      )
      .join('');

    sectionHtmlParts.push(`
      <div style="margin-top:24px;">
        <h2 style="margin:0 0 10px;font-size:15px;font-weight:700;color:#0f172a;">Project Brief Summary</h2>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#ffffff;">
          ${rows}
        </table>
      </div>
    `);
  }

  if (options.includeConfirmedRequirements && analysis.confirmed.length > 0) {
    const items = analysis.confirmed
      .map(
        (item) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#1e293b;">
            <span style="display:inline-block;padding:1px 7px;margin-right:6px;font-size:11px;font-weight:600;color:#065f46;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:4px;">Confirmed</span>
            <strong>${escapeHtml(item.requirement)}</strong>
            <span style="color:#64748b;font-size:12px;"> (${escapeHtml(item.category)})</span>
            <div style="margin-top:3px;color:#334155;">${escapeHtml(item.details)}</div>
            <div style="margin-top:3px;font-size:12px;color:#64748b;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">Evidence: &ldquo;${escapeHtml(item.sourceQuote)}&rdquo;${
              item.sourceType === 'manual'
                ? ` &middot; Added manually (${escapeHtml(item.manualSourceNote || 'Client follow-up')})`
                : ''
            }</div>
          </td>
        </tr>`
      )
      .join('');

    sectionHtmlParts.push(`
      <div style="margin-top:24px;">
        <h2 style="margin:0 0 10px;font-size:15px;font-weight:700;color:#0f172a;">Confirmed Requirements</h2>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#ffffff;">
          ${items}
        </table>
      </div>
    `);
  }

  if (options.includeDeliverables) {
    const confirmedDel = analysis.deliverables.filter((d) => d.type === 'confirmed');
    const pendingDel = analysis.deliverables.filter((d) => d.type === 'pending_decision');

    const renderList = (items: typeof confirmedDel, emptyText: string, marker: string) =>
      items.length === 0
        ? `<p style="margin:0;font-size:13px;color:#64748b;">${escapeHtml(emptyText)}</p>`
        : `<ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.65;color:#334155;">${items
            .map((d) => `<li>${d.completed ? '&#9745;' : marker} ${escapeHtml(d.title)}</li>`)
            .join('')}</ul>`;

    sectionHtmlParts.push(`
      <div style="margin-top:24px;">
        <h2 style="margin:0 0 10px;font-size:15px;font-weight:700;color:#0f172a;">Deliverables Checklist</h2>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;background:#ffffff;">
          <tr>
            <td style="padding:14px 16px;border-bottom:1px solid #e2e8f0;">
              <div style="font-size:12px;font-weight:700;color:#065f46;margin-bottom:6px;">Confirmed Deliverables</div>
              ${renderList(confirmedDel, 'No confirmed deliverables yet.', '&#9744;')}
            </td>
          </tr>
          <tr>
            <td style="padding:14px 16px;">
              <div style="font-size:12px;font-weight:700;color:#92400e;margin-bottom:6px;">Pending Scope Decisions</div>
              ${renderList(pendingDel, 'No pending scope decisions.', '&#9744;')}
            </td>
          </tr>
        </table>
      </div>
    `);
  }

  if (options.includePendingClarifications) {
    const openUnclear = analysis.unclear.filter((u) => !u.resolved);
    const openMissing = analysis.missing.filter((m) => !m.resolved);
    const openScope = analysis.scopeCreepAlerts.filter((s) => !s.resolved);
    const openConflicts = analysis.contradictions.filter((c) => !c.resolved);

    const rows: string[] = [];
    for (const u of openUnclear) {
      rows.push(
        `<tr><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#334155;"><span style="display:inline-block;padding:1px 7px;margin-right:6px;font-size:11px;font-weight:600;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:4px;">Unclear</span><strong>&ldquo;${escapeHtml(u.phrase)}&rdquo;</strong> &mdash; ${escapeHtml(u.clarification)}</td></tr>`
      );
    }
    for (const m of openMissing) {
      rows.push(
        `<tr><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#334155;"><span style="display:inline-block;padding:1px 7px;margin-right:6px;font-size:11px;font-weight:600;color:#9f1239;background:#fff1f2;border:1px solid #fecdd3;border-radius:4px;">Missing</span><strong>${escapeHtml(m.decision)}</strong> &mdash; ${escapeHtml(m.reason)}</td></tr>`
      );
    }
    for (const s of openScope) {
      rows.push(
        `<tr><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#334155;"><span style="display:inline-block;padding:1px 7px;margin-right:6px;font-size:11px;font-weight:600;color:#9f1239;background:#fff1f2;border:1px solid #fecdd3;border-radius:4px;">Scope Boundary</span><strong>&ldquo;${escapeHtml(s.phrase)}&rdquo;</strong> &mdash; ${escapeHtml(s.riskExplanation)}</td></tr>`
      );
    }
    for (const c of openConflicts) {
      rows.push(
        `<tr><td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#334155;"><span style="display:inline-block;padding:1px 7px;margin-right:6px;font-size:11px;font-weight:600;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:4px;">Conflict</span><strong>${escapeHtml(c.topic)}</strong> &mdash; &ldquo;${escapeHtml(c.statementA)}&rdquo; vs. &ldquo;${escapeHtml(c.statementB)}&rdquo;</td></tr>`
      );
    }

    if (rows.length > 0) {
      sectionHtmlParts.push(`
        <div style="margin-top:24px;">
          <h2 style="margin:0 0 10px;font-size:15px;font-weight:700;color:#0f172a;">Pending Clarifications</h2>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#ffffff;">
            ${rows.join('')}
          </table>
        </div>
      `);
    }
  }

  if (options.includeQuestions) {
    const unanswered = analysis.questions.filter((q) => !q.answered);
    if (unanswered.length > 0) {
      const order: Array<'high' | 'medium' | 'low'> = ['high', 'medium', 'low'];
      const sorted = [...unanswered].sort(
        (a, b) => order.indexOf(a.priority) - order.indexOf(b.priority)
      );
      const listHtml = sorted
        .map(
          (q) =>
            `<li style="margin-bottom:8px;font-size:13px;line-height:1.55;color:#1e293b;"><strong>${escapeHtml(
              q.question
            )}</strong> <span style="font-size:11px;color:#64748b;">(${escapeHtml(
              q.priority.toUpperCase()
            )} priority &middot; ${escapeHtml(q.impactArea)})</span></li>`
        )
        .join('');

      sectionHtmlParts.push(`
        <div style="margin-top:24px;">
          <h2 style="margin:0 0 10px;font-size:15px;font-weight:700;color:#0f172a;">Questions to Confirm</h2>
          <div style="padding:14px 18px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;">
            <ol style="margin:0;padding-left:18px;">${listHtml}</ol>
          </div>
        </div>
      `);
    }
  }

  if (options.includeOriginalRequest) {
    sectionHtmlParts.push(`
      <div style="margin-top:24px;">
        <h2 style="margin:0 0 10px;font-size:15px;font-weight:700;color:#0f172a;">Original Request (For Reference)</h2>
        <div style="padding:14px 16px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;font-size:13px;line-height:1.6;color:#475569;">
          ${formatMultilineHtml(brief.originalRequest.trim())}
        </div>
      </div>
    `);
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(options.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellspacing="0" cellpadding="0" style="max-width:640px;width:100%;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:20px 28px;background-color:#4f46e5;color:#ffffff;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;opacity:0.9;">BriefReady &middot; Project Brief Review</div>
              <h1 style="margin:6px 0 4px;font-size:21px;font-weight:700;line-height:1.3;color:#ffffff;">${escapeHtml(brief.projectTitle)}</h1>
              <div style="font-size:12px;color:#e0e7ff;">Prepared ${dateLabel}</div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:24px 28px;">
              <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#0f172a;">${greeting}</p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">${formatMultilineHtml(options.introMessage.trim())}</p>

              ${
                hasUnresolved
                  ? `<div style="margin-top:18px;padding:12px 14px;background-color:#fffbeb;border:1px solid #fde68a;border-radius:8px;font-size:12.5px;line-height:1.5;color:#92400e;"><strong>Notice:</strong> ${escapeHtml(PENDING_CLARIFICATION_NOTICE)}</div>`
                  : ''
              }

              ${sectionHtmlParts.join('')}

              ${
                options.closingMessage.trim()
                  ? `<p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:#334155;">${formatMultilineHtml(options.closingMessage.trim())}</p>`
                  : ''
              }

              <p style="margin:18px 0 0;font-size:14px;line-height:1.6;color:#0f172a;">
                Best regards,<br />
                <strong>${senderLabel}</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:14px 28px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
              Prepared with BriefReady &middot; Every confirmed requirement links directly to an exact quote from the original request.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function formatEmlContent(brief: SavedBrief, options: EmailTemplateOptions): string {
  const boundary = `----=_BriefReady_${Date.now()}`;
  const subject = sanitizeHeaderValue(options.subject || `Project Brief: ${brief.projectTitle}`);
  const toHeader = sanitizeHeaderValue(
    options.recipientEmail
      ? options.recipientName
        ? `"${options.recipientName.replace(/"/g, '')}" <${options.recipientEmail}>`
        : options.recipientEmail
      : ''
  );
  const plainText = formatEmailTemplatePlainText(brief, options).replace(/\r?\n/g, '\r\n');
  const html = formatEmailTemplateHtml(brief, options).replace(/\r?\n/g, '\r\n');

  const headers = [
    `Subject: ${subject}`,
    ...(toHeader ? [`To: ${toHeader}`] : []),
    `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0',
    `X-Unsent: 1`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];

  return [
    ...headers,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="utf-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    plainText,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="utf-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    html,
    '',
    `--${boundary}--`,
    '',
  ].join('\r\n');
}

export function buildMailtoHref(
  brief: SavedBrief,
  options: EmailTemplateOptions
): { href: string; truncated: boolean } {
  const to = encodeURIComponent(sanitizeHeaderValue(options.recipientEmail));
  const subject = encodeURIComponent(
    sanitizeHeaderValue(options.subject || `Project Brief: ${brief.projectTitle}`)
  );
  const fullBody = formatEmailTemplatePlainText(brief, options);
  const maxBodyLen = 1750;
  const truncated = fullBody.length > maxBodyLen;
  const body = truncated
    ? `${fullBody.slice(0, maxBodyLen).trim()}\n\n[Truncated for mail app URL limit — use Copy Formatted Email or Download .eml for the full brief.]`
    : fullBody;
  return {
    href: `mailto:${to}?subject=${subject}&body=${encodeURIComponent(body)}`,
    truncated,
  };
}

export async function copyRichEmailToClipboard(
  html: string,
  plainText: string
): Promise<'rich' | 'plain' | 'failed'> {
  try {
    if (
      typeof ClipboardItem !== 'undefined' &&
      navigator.clipboard &&
      navigator.clipboard.write &&
      window.isSecureContext
    ) {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([item]);
      return 'rich';
    }
  } catch {
    // Fall back to plain text clipboard copy
  }
  const ok = await copyTextToClipboard(plainText);
  return ok ? 'plain' : 'failed';
}

export function downloadEmailHtmlFile(brief: SavedBrief, options: EmailTemplateOptions): void {
  const html = formatEmailTemplateHtml(brief, options);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, `${safeFileSlug(brief.projectTitle)}-email-template.html`);
}

export function downloadEmailEmlFile(brief: SavedBrief, options: EmailTemplateOptions): void {
  const eml = formatEmlContent(brief, options);
  const blob = new Blob([eml], { type: 'message/rfc822;charset=utf-8' });
  triggerDownload(blob, `${safeFileSlug(brief.projectTitle)}-email-draft.eml`);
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
