import type {
  AnalysisResult,
  BriefSection,
  ClarificationQuestion,
  ConfirmedRequirement,
  ContradictionAlert,
  DeliverableItem,
  MissingDecision,
  ReadinessAssessment,
  ReadinessCategory,
  ReadinessState,
  ScopeCreepAlert,
  UnclearRequirement,
  VaguePhraseItem,
} from '../src/types/brief.ts';

export function findExactQuoteSpan(originalText: string, quote: string): string | null {
  if (!quote || !originalText) return null;
  const trimmed = quote.trim().replace(/^["'“”]+|["'“”]+$/g, '');
  if (!trimmed) return null;

  const exactIdx = originalText.indexOf(trimmed);
  if (exactIdx !== -1) {
    return originalText.slice(exactIdx, exactIdx + trimmed.length);
  }

  const lowerOrig = originalText.toLowerCase();
  const lowerQuote = trimmed.toLowerCase();
  const ciIdx = lowerOrig.indexOf(lowerQuote);
  if (ciIdx !== -1) {
    return originalText.slice(ciIdx, ciIdx + trimmed.length);
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2) {
    const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
    try {
      const regex = new RegExp(escaped, 'i');
      const match = originalText.match(regex);
      if (match && match[0]) {
        return match[0];
      }
    } catch {
      // Ignore regex edge errors
    }
  }

  return null;
}

export function buildDeliverablesFromAnalysis(
  confirmed: ConfirmedRequirement[],
  unclear: UnclearRequirement[],
  missing: MissingDecision[],
  scopeCreepAlerts: ScopeCreepAlert[],
  contradictions: ContradictionAlert[]
): DeliverableItem[] {
  const deliverables: DeliverableItem[] = [];
  const seenTitles = new Set<string>();

  const deliverableCategories = new Set([
    'Project Type',
    'Pages',
    'Features',
    'Functionalities',
    'Design Preferences',
    'Platforms',
    'Delivery Requirements',
  ]);

  for (const item of confirmed) {
    if (!deliverableCategories.has(item.category)) continue;
    const key = item.requirement.toLowerCase().trim();
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);

    deliverables.push({
      id: `del-conf-${deliverables.length + 1}`,
      title: item.requirement,
      type: 'confirmed',
      completed: false,
      sourceQuote: item.sourceQuote,
      category: item.category,
    });
  }

  for (const item of unclear) {
    const title = `Clarify "${item.phrase}": ${item.clarification.replace(/\.$/, '')}`;
    const key = title.toLowerCase();
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    deliverables.push({
      id: `del-pend-${deliverables.length + 1}`,
      title,
      type: 'pending_decision',
      completed: item.resolved,
      sourceQuote: item.sourceQuote,
      category: 'Unclear',
    });
  }

  for (const item of missing) {
    const title = `Confirm ${item.decision.toLowerCase()}`;
    const key = title.toLowerCase();
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    deliverables.push({
      id: `del-pend-${deliverables.length + 1}`,
      title,
      type: 'pending_decision',
      completed: item.resolved,
      category: item.category,
    });
  }

  for (const alert of scopeCreepAlerts) {
    deliverables.push({
      id: `del-pend-${deliverables.length + 1}`,
      title: `Define scope boundary for "${alert.phrase}"`,
      type: 'pending_decision',
      completed: alert.resolved,
      sourceQuote: alert.sourceQuote,
      category: 'Scope Boundary',
    });
  }

  for (const conflict of contradictions) {
    deliverables.push({
      id: `del-pend-${deliverables.length + 1}`,
      title: `Resolve conflicting statements regarding ${conflict.topic.toLowerCase()}`,
      type: 'pending_decision',
      completed: conflict.resolved,
      category: 'Conflict',
    });
  }

  return deliverables;
}

export function buildBriefSections(
  summary: string,
  confirmed: ConfirmedRequirement[],
  unclear: UnclearRequirement[],
  missing: MissingDecision[],
  scopeCreepAlerts: ScopeCreepAlert[],
  contradictions: ContradictionAlert[]
): BriefSection[] {
  const byCategory = (cats: string[]) => confirmed.filter((c) => cats.includes(c.category));

  const formatList = (items: ConfirmedRequirement[], emptyFallback: string) => {
    if (items.length === 0) return emptyFallback;
    return items
      .map(
        (item) =>
          `- ${item.requirement}: ${item.details} (Evidence: "${item.sourceQuote}"${
            item.sourceType === 'manual' ? ' · Added manually' : ''
          })`
      )
      .join('\n');
  };

  const projectTypes = byCategory(['Project Type']);
  const objectives = byCategory(['Objectives']);
  const scopeItems = byCategory(['Pages', 'Features', 'Platforms', 'Delivery Requirements']);
  const functionalItems = byCategory(['Functionalities']);
  const designItems = byCategory(['Design Preferences']);
  const techItems = byCategory(['Technologies', 'Technical Constraints']);
  const contentItems = byCategory(['Content Requirements']);
  const timelineItems = byCategory(['Deadline', 'Budget']);
  const clientResp = byCategory(['Client Responsibilities']);
  const devResp = byCategory(['Developer Responsibilities']);
  const acceptanceItems = byCategory(['Acceptance Criteria']);

  const pendingLines: string[] = [];
  for (const u of unclear) {
    pendingLines.push(`- [Unclear] "${u.phrase}" — ${u.clarification}`);
  }
  for (const m of missing) {
    pendingLines.push(`- [Missing] ${m.decision} — ${m.reason}`);
  }
  for (const s of scopeCreepAlerts) {
    pendingLines.push(`- [Scope Risk] "${s.phrase}" — ${s.riskExplanation}`);
  }
  for (const c of contradictions) {
    pendingLines.push(`- [Conflict] ${c.topic}: "${c.statementA}" vs "${c.statementB}"`);
  }

  const responsibilitiesLines: string[] = [];
  if (clientResp.length > 0) {
    responsibilitiesLines.push('Confirmed Client Responsibilities:');
    for (const item of clientResp) {
      responsibilitiesLines.push(`- ${item.details} (Evidence: "${item.sourceQuote}")`);
    }
  } else {
    responsibilitiesLines.push('Confirmed Client Responsibilities: To Be Confirmed.');
  }
  if (devResp.length > 0) {
    responsibilitiesLines.push('\nConfirmed Developer Responsibilities:');
    for (const item of devResp) {
      responsibilitiesLines.push(`- ${item.details} (Evidence: "${item.sourceQuote}")`);
    }
  } else {
    responsibilitiesLines.push('\nConfirmed Developer Responsibilities: To Be Confirmed.');
  }

  return [
    {
      id: 'sec-overview',
      key: 'overview',
      title: '1. Project Overview',
      content:
        summary ||
        (projectTypes.length > 0
          ? projectTypes.map((p) => `${p.details} (Evidence: "${p.sourceQuote}")`).join(' ')
          : 'Project overview requires clarification — no explicit project scope was fully defined in the original request.'),
      isConfirmedBasis: projectTypes.length > 0 || confirmed.length > 0,
    },
    {
      id: 'sec-objectives',
      key: 'objectives',
      title: '2. Project Objectives',
      content: formatList(
        objectives,
        'To Be Confirmed — no explicit business goals or project objectives were stated in the client request.'
      ),
      isConfirmedBasis: objectives.length > 0,
    },
    {
      id: 'sec-scope',
      key: 'scope',
      title: '3. Project Scope',
      content: formatList(
        scopeItems,
        'To Be Confirmed — specific pages, modules, or platform deliverables were not explicitly listed.'
      ),
      isConfirmedBasis: scopeItems.length > 0,
    },
    {
      id: 'sec-functional',
      key: 'functional',
      title: '4. Functional Requirements',
      content: formatList(
        functionalItems,
        'To Be Confirmed — no specific functional workflows or interactive behaviors were explicitly defined.'
      ),
      isConfirmedBasis: functionalItems.length > 0,
    },
    {
      id: 'sec-design',
      key: 'design',
      title: '5. Design Requirements',
      content: formatList(
        designItems,
        'To Be Confirmed — visual direction, layout references, and brand styling remain unspecified.'
      ),
      isConfirmedBasis: designItems.length > 0,
    },
    {
      id: 'sec-technical',
      key: 'technical',
      title: '6. Technical Requirements',
      content: formatList(
        techItems,
        'To Be Confirmed — no technologies, frameworks, hosting environments, or integrations were explicitly specified.'
      ),
      isConfirmedBasis: techItems.length > 0,
    },
    {
      id: 'sec-content',
      key: 'content',
      title: '7. Content and Assets',
      content: formatList(
        contentItems,
        'To Be Confirmed — copywriting, photography, icons, and asset ownership were not specified.'
      ),
      isConfirmedBasis: contentItems.length > 0,
    },
    {
      id: 'sec-timeline',
      key: 'timeline',
      title: '8. Timeline & Budget',
      content: formatList(
        timelineItems,
        'To Be Confirmed — no fixed delivery date, milestone schedule, or budget was explicitly stated.'
      ),
      isConfirmedBasis: timelineItems.length > 0,
    },
    {
      id: 'sec-responsibilities',
      key: 'responsibilities',
      title: '9. Responsibilities',
      content: responsibilitiesLines.join('\n'),
      isConfirmedBasis: clientResp.length > 0 || devResp.length > 0,
    },
    {
      id: 'sec-acceptance',
      key: 'acceptance',
      title: '10. Acceptance Criteria',
      content: formatList(
        acceptanceItems,
        'To Be Confirmed — final sign-off criteria, testing expectations, and launch definition were not specified.'
      ),
      isConfirmedBasis: acceptanceItems.length > 0,
    },
    {
      id: 'sec-pending',
      key: 'pending',
      title: '11. Pending Clarifications',
      content:
        pendingLines.length > 0
          ? pendingLines.join('\n')
          : 'No open clarifications detected in the current brief.',
      isConfirmedBasis: false,
    },
  ];
}

export function computeReadiness(
  confirmed: ConfirmedRequirement[],
  unclear: UnclearRequirement[],
  missing: MissingDecision[],
  vaguePhrases: VaguePhraseItem[],
  contradictions: ContradictionAlert[]
): ReadinessAssessment {
  const hasCat = (cats: string[]) => confirmed.some((c) => cats.includes(c.category));

  const projectTypeState: ReadinessState = hasCat(['Project Type']) ? 'Defined' : 'Missing';

  const deliverablesCount = confirmed.filter((c) =>
    ['Pages', 'Features', 'Functionalities', 'Platforms'].includes(c.category)
  ).length;
  const deliverablesState: ReadinessState =
    deliverablesCount >= 3
      ? 'Defined'
      : deliverablesCount > 0
      ? 'Partially Defined'
      : unclear.length > 0
      ? 'Needs Clarification'
      : 'Missing';

  const hasDesignConf = hasCat(['Design Preferences']);
  const hasDesignUnclear = unclear.some((u) =>
    /modern|clean|simple|professional|design|style|look|ui|ux/i.test(u.phrase)
  );
  const designState: ReadinessState = hasDesignConf
    ? hasDesignUnclear
      ? 'Needs Clarification'
      : 'Defined'
    : hasDesignUnclear
    ? 'Needs Clarification'
    : 'Missing';

  const hasDeadline = hasCat(['Deadline']);
  const hasUnclearTimeline =
    unclear.some((u) => /asap|quickly|soon|fast|timeline|deadline/i.test(u.phrase)) ||
    contradictions.some((c) => /timeline|deadline|launch/i.test(c.topic));
  const timelineState: ReadinessState = hasDeadline
    ? hasUnclearTimeline
      ? 'Needs Clarification'
      : 'Defined'
    : hasUnclearTimeline
    ? 'Needs Clarification'
    : 'Missing';

  const hasResp = hasCat(['Client Responsibilities', 'Developer Responsibilities', 'Content Requirements']);
  const respState: ReadinessState = hasResp ? 'Partially Defined' : 'Missing';

  const hasAcceptance = hasCat(['Acceptance Criteria']);
  const acceptanceState: ReadinessState = hasAcceptance ? 'Defined' : 'Missing';

  const breakdown: ReadinessCategory[] = [
    { area: 'Project Type', state: projectTypeState },
    { area: 'Deliverables', state: deliverablesState },
    { area: 'Design', state: designState },
    { area: 'Timeline', state: timelineState },
    { area: 'Responsibilities', state: respState },
    { area: 'Acceptance Criteria', state: acceptanceState },
  ];

  const weights: Record<ReadinessState, number> = {
    Defined: 1,
    'Partially Defined': 0.55,
    'Needs Clarification': 0.3,
    Missing: 0,
  };

  const baseSum = breakdown.reduce((acc, item) => acc + weights[item.state], 0);
  const rawPct = Math.round((baseSum / breakdown.length) * 100);
  const penalty = Math.min(
    20,
    vaguePhrases.filter((v) => !v.resolved).length * 3 +
      contradictions.filter((c) => !c.resolved).length * 8
  );
  const score = Math.max(5, Math.min(98, rawPct - Math.round(penalty * 0.4)));

  return {
    score,
    breakdown,
    disclaimer:
      'Heuristic readiness indicator based on explicitly stated scope, timeline, design, and responsibility details. This score estimates clarity and is not a guarantee of project completeness.',
  };
}

export function normalizeAndValidateAnalysis(
  originalText: string,
  partial: Partial<AnalysisResult>,
  engineMode: 'ai' | 'rule-based',
  requestedTitle?: string
): AnalysisResult {
  const confirmed: ConfirmedRequirement[] = [];
  const unclear: UnclearRequirement[] = [];
  const missing: MissingDecision[] = [];
  const vaguePhrases: VaguePhraseItem[] = [];
  const scopeCreepAlerts: ScopeCreepAlert[] = [];
  const contradictions: ContradictionAlert[] = [];
  const questions: ClarificationQuestion[] = [];

  if (Array.isArray(partial.confirmed)) {
    for (const raw of partial.confirmed) {
      if (!raw || !raw.requirement) continue;
      const verifiedQuote = findExactQuoteSpan(originalText, raw.sourceQuote || '');
      if (!verifiedQuote) {
        continue;
      }
      confirmed.push({
        id: raw.id || `req-${confirmed.length + 1}`,
        category: raw.category || 'Features',
        requirement: String(raw.requirement).trim(),
        details: String(raw.details || raw.requirement).trim(),
        sourceQuote: verifiedQuote,
        sourceType: raw.sourceType === 'manual' ? 'manual' : 'original',
        manualSourceNote: raw.manualSourceNote,
        status: 'confirmed',
      });
    }
  }

  if (Array.isArray(partial.unclear)) {
    for (const raw of partial.unclear) {
      if (!raw || !raw.phrase) continue;
      const verifiedQuote =
        findExactQuoteSpan(originalText, raw.sourceQuote || '') ||
        findExactQuoteSpan(originalText, raw.phrase || '');
      if (!verifiedQuote) continue;
      unclear.push({
        id: raw.id || `unc-${unclear.length + 1}`,
        phrase: String(raw.phrase).trim(),
        reason: String(raw.reason || 'Insufficiently defined in the request.').trim(),
        clarification: String(raw.clarification || 'Clarify exact expectations with the client.').trim(),
        sourceQuote: verifiedQuote,
        resolved: Boolean(raw.resolved),
        resolutionNote: raw.resolutionNote,
        status: 'unclear',
      });
    }
  }

  if (Array.isArray(partial.missing)) {
    for (const raw of partial.missing) {
      if (!raw || !raw.decision) continue;
      missing.push({
        id: raw.id || `miss-${missing.length + 1}`,
        category: String(raw.category || 'Scope').trim(),
        decision: String(raw.decision).trim(),
        reason: String(
          raw.reason || 'No supporting information was found in the original request.'
        ).trim(),
        priority: raw.priority === 'high' || raw.priority === 'low' ? raw.priority : 'medium',
        resolved: Boolean(raw.resolved),
        resolutionNote: raw.resolutionNote,
        status: 'missing',
      });
    }
  }

  if (Array.isArray(partial.vaguePhrases)) {
    for (const raw of partial.vaguePhrases) {
      if (!raw || !raw.phrase) continue;
      const verifiedQuote =
        findExactQuoteSpan(originalText, raw.sourceQuote || '') ||
        findExactQuoteSpan(originalText, raw.phrase || '');
      if (!verifiedQuote) continue;
      vaguePhrases.push({
        id: raw.id || `vague-${vaguePhrases.length + 1}`,
        phrase: String(raw.phrase).trim(),
        sourceQuote: verifiedQuote,
        whyVague: String(raw.whyVague || 'Subjective term without measurable criteria.').trim(),
        clarificationNeeded: String(
          raw.clarificationNeeded || 'Ask for concrete examples or targets.'
        ).trim(),
        suggestedQuestion: String(
          raw.suggestedQuestion || `Could you clarify what "${raw.phrase}" means for this project?`
        ).trim(),
        resolved: Boolean(raw.resolved),
        resolutionNote: raw.resolutionNote,
      });
    }
  }

  if (Array.isArray(partial.scopeCreepAlerts)) {
    for (const raw of partial.scopeCreepAlerts) {
      if (!raw || !raw.phrase) continue;
      const verifiedQuote =
        findExactQuoteSpan(originalText, raw.sourceQuote || '') ||
        findExactQuoteSpan(originalText, raw.phrase || '');
      if (!verifiedQuote) continue;
      scopeCreepAlerts.push({
        id: raw.id || `scope-${scopeCreepAlerts.length + 1}`,
        phrase: String(raw.phrase).trim(),
        sourceQuote: verifiedQuote,
        riskExplanation: String(
          raw.riskExplanation ||
            'Open-ended scope language can expand budget and timeline unexpectedly.'
        ).trim(),
        suggestedQuestion: String(
          raw.suggestedQuestion ||
            'How should additional requests or revisions beyond the initial scope be handled?'
        ).trim(),
        resolved: Boolean(raw.resolved),
      });
    }
  }

  if (Array.isArray(partial.contradictions)) {
    for (const raw of partial.contradictions) {
      if (!raw || !raw.topic) continue;
      const quoteA = findExactQuoteSpan(originalText, raw.statementA || '');
      const quoteB = findExactQuoteSpan(originalText, raw.statementB || '');
      if (!quoteA || !quoteB) continue;
      contradictions.push({
        id: raw.id || `conf-${contradictions.length + 1}`,
        topic: String(raw.topic).trim(),
        statementA: quoteA,
        statementB: quoteB,
        explanation: String(
          raw.explanation || 'These two statements conflict and require client confirmation.'
        ).trim(),
        suggestedQuestion: String(
          raw.suggestedQuestion || `Could you clarify your preference regarding ${raw.topic}?`
        ).trim(),
        resolved: Boolean(raw.resolved),
      });
    }
  }

  const seenQ = new Set<string>();
  if (Array.isArray(partial.questions)) {
    for (const raw of partial.questions) {
      if (!raw || !raw.question) continue;
      const qText = String(raw.question).trim();
      const norm = qText.toLowerCase();
      if (seenQ.has(norm)) continue;
      seenQ.add(norm);
      questions.push({
        id: raw.id || `q-${questions.length + 1}`,
        priority: raw.priority === 'high' || raw.priority === 'low' ? raw.priority : 'medium',
        impactArea: raw.impactArea || 'Scope',
        question: qText,
        rationale: String(
          raw.rationale || 'Needed to eliminate ambiguity before implementation.'
        ).trim(),
        answered: Boolean(raw.answered),
        answerNote: raw.answerNote,
        relatedItemId: raw.relatedItemId,
      });
    }
  }

  const projectTitle =
    (requestedTitle && requestedTitle.trim()) ||
    (partial.projectTitle && String(partial.projectTitle).trim()) ||
    'Untitled Project Brief';

  const summary =
    (partial.summary && String(partial.summary).trim()) ||
    (confirmed.length > 0
      ? `Analysis extracted ${confirmed.length} confirmed item${confirmed.length === 1 ? '' : 's'} with ${unclear.length + missing.length} item${unclear.length + missing.length === 1 ? '' : 's'} needing clarification.`
      : 'This request contains limited concrete details and requires clarification across core project decisions.');

  const deliverables = buildDeliverablesFromAnalysis(
    confirmed,
    unclear,
    missing,
    scopeCreepAlerts,
    contradictions
  );

  const pendingClarifications = [
    ...unclear.map((u) => `${u.phrase}: ${u.clarification}`),
    ...missing.map((m) => `${m.decision}: ${m.reason}`),
    ...scopeCreepAlerts.map((s) => `Scope boundary ("${s.phrase}"): ${s.riskExplanation}`),
    ...contradictions.map((c) => `Conflict (${c.topic}): ${c.explanation}`),
  ];

  const briefSections = buildBriefSections(
    summary,
    confirmed,
    unclear,
    missing,
    scopeCreepAlerts,
    contradictions
  );

  const readiness = computeReadiness(
    confirmed,
    unclear,
    missing,
    vaguePhrases,
    contradictions
  );

  return {
    projectTitle,
    summary,
    engineMode,
    confirmed,
    unclear,
    missing,
    vaguePhrases,
    scopeCreepAlerts,
    contradictions,
    deliverables,
    questions,
    pendingClarifications,
    briefSections,
    readiness,
  };
}
