import type {
  AnalysisResult,
  ClarificationQuestion,
  ConfirmedRequirement,
  ContradictionAlert,
  MissingDecision,
  RequirementCategory,
  ScopeCreepAlert,
  UnclearRequirement,
  VaguePhraseItem,
} from '../src/types/brief.ts';
import { normalizeAndValidateAnalysis } from './briefBuilder.ts';

interface VagueRule {
  pattern: RegExp;
  label: string;
  whyVague: string;
  clarification: string;
  question: string;
  impactArea: ClarificationQuestion['impactArea'];
  priority: ClarificationQuestion['priority'];
}

const VAGUE_RULES: VagueRule[] = [
  {
    pattern: /\b(modern|modren|sleek|trendy|cutting[- ]edge)\b/i,
    label: 'Modern design',
    whyVague: 'No specific visual direction, aesthetic style, or reference websites are defined.',
    clarification:
      'Does the client prefer minimalist, editorial, corporate, bold/colorful, or another specific style?',
    question:
      'Do you have 2–3 reference websites whose visual style aligns with what you mean by "modern"?',
    impactArea: 'Design',
    priority: 'medium',
  },
  {
    pattern: /\b(simple|clean|minimal|basic)\b/i,
    label: 'Simple interface',
    whyVague: 'Visual and functional complexity limits are undefined.',
    clarification:
      'Clarify whether "simple" refers to visual styling, fewer pages, or minimal feature complexity.',
    question:
      'When you mention a simple/clean design, does that apply to visual layout only or also keeping features minimal?',
    impactArea: 'Design',
    priority: 'medium',
  },
  {
    pattern: /\b(professional|polished|high[- ]end|premium)\b/i,
    label: 'Professional appearance',
    whyVague: 'No concrete brand standards, typography, or design quality criteria are specified.',
    clarification: 'Confirm existing brand guidelines, logos, color palette, or industry benchmarks.',
    question: 'Do you already have brand guidelines (logo, colors, fonts) that the design should follow?',
    impactArea: 'Design',
    priority: 'medium',
  },
  {
    pattern: /\b(fast|quick|quickly|speedy|high[- ]performance)\b/i,
    label: 'Fast performance / delivery',
    whyVague: 'Ambiguous whether this refers to page load performance targets or delivery turnaround.',
    clarification: 'Clarify if "fast" means page-speed benchmarks or a tight launch schedule.',
    question:
      'Are there specific page-speed targets (e.g., Core Web Vitals) or a concrete target launch date you are aiming for?',
    impactArea: 'Timeline',
    priority: 'high',
  },
  {
    pattern: /\b(asap|as soon as possible|urgent|urgently|right away|immediately)\b/i,
    label: 'ASAP delivery',
    whyVague: 'No exact calendar date or milestone deadline is specified.',
    clarification: 'Obtain a concrete target date and identify if there is a fixed launch event.',
    question:
      'What exact calendar date do you need the project launched by, and is that date tied to an event?',
    impactArea: 'Timeline',
    priority: 'high',
  },
  {
    pattern: /\b(user[- ]friendly|intuitive|easy to use)\b/i,
    label: 'User-friendly experience',
    whyVague: 'No usability criteria, target user personas, or accessibility expectations are defined.',
    clarification: 'Identify the primary user audience and any specific accessibility or workflow needs.',
    question:
      'Who are the primary users of this product, and are there specific usability or accessibility standards (e.g., WCAG) required?',
    impactArea: 'Design',
    priority: 'medium',
  },
  {
    pattern: /\b(responsive|mobile[- ]friendly|all devices)\b/i,
    label: 'Responsive / Mobile-friendly',
    whyVague: 'Supported device breakpoints, tablet support, and mobile-specific behaviors are unspecified.',
    clarification: 'Confirm target devices (phones, tablets, desktop) and whether mobile requires tailored layouts.',
    question:
      'Which devices and screen sizes are highest priority for your users (desktop, mobile phones, tablets)?',
    impactArea: 'Design',
    priority: 'low',
  },
  {
    pattern: /\b(complete website|full website|end[- ]to[- ]end|turnkey)\b/i,
    label: 'Complete website',
    whyVague: 'Exact page count, modules, and post-launch operational boundaries are undefined.',
    clarification: 'Define the exact list of pages and features included in the initial release.',
    question: 'Could you list the exact pages or modules you expect to be included in the initial launch?',
    impactArea: 'Scope',
    priority: 'high',
  },
  {
    pattern: /\b(all (?:the )?necessary features|all features|standard features|everything needed)\b/i,
    label: 'All necessary features',
    whyVague: 'The required feature list is left completely open to interpretation.',
    clarification: 'Enumerate every essential feature explicitly so nothing is assumed.',
    question: 'Which specific features are must-haves for day one versus nice-to-have later?',
    impactArea: 'Scope',
    priority: 'high',
  },
  {
    pattern: /\b(affordable|reasonable budget|cheap|budget[- ]friendly|low cost)\b/i,
    label: 'Affordable / Reasonable budget',
    whyVague: 'No numerical budget range or currency limit is provided.',
    clarification: 'Confirm a target budget range to align architecture and scope.',
    question: 'What budget range have you allocated for this project?',
    impactArea: 'Cost',
    priority: 'high',
  },
  {
    pattern: /\b(secure|security|safe|protected)\b/i,
    label: 'Secure system',
    whyVague: 'No specific authentication, compliance, encryption, or data-protection standards are defined.',
    clarification: 'Clarify whether user login, role permissions, or compliance standards (GDPR/HIPAA/PCI) apply.',
    question:
      'What level of security or compliance is required (e.g., user login/roles, SSL, GDPR, payment security)?',
    impactArea: 'Architecture',
    priority: 'high',
  },
  {
    pattern: /\b(rank well on google|seo[- ]friendly|good seo)\b/i,
    label: 'Rank well on Google',
    whyVague: 'SEO scope (technical metadata vs. ongoing content/keyword strategy) is unspecified.',
    clarification: 'Separate technical on-page SEO setup from ongoing content writing or SEO campaigns.',
    question:
      'Are you looking for technical on-page SEO setup (metadata, sitemap) only, or keyword research and copywriting as well?',
    impactArea: 'Scope',
    priority: 'medium',
  },
];

interface ScopeCreepRule {
  pattern: RegExp;
  label: string;
  risk: string;
  question: string;
}

const SCOPE_CREEP_RULES: ScopeCreepRule[] = [
  {
    pattern: /\b(any additional features|extra features we think of|anything else we need)\b/i,
    label: 'Any additional features',
    risk: 'Open-ended commitment to unspecified future features can cause unbounded scope expansion.',
    question:
      'How should new feature ideas that emerge during development be prioritized, priced, or scheduled as a Phase 2?',
  },
  {
    pattern: /\b(everything should be included|all included|everything included)\b/i,
    label: 'Everything should be included',
    risk: 'Implies hidden deliverables (hosting, copywriting, domain, maintenance) without explicit agreement.',
    question:
      'Can we agree on an explicit checklist of what is included versus excluded (such as hosting, domain, and ongoing maintenance)?',
  },
  {
    pattern: /\b(unlimited revisions|revise until (?:we )?sign off|endless changes)\b/i,
    label: 'Unlimited revisions',
    risk: 'Uncapped revision cycles create schedule risk and undefined completion criteria.',
    question:
      'Would you agree to a structured review process (for example, two rounds of consolidated revisions per milestone)?',
  },
  {
    pattern: /\b(make changes whenever required|changes anytime|ongoing tweaks)\b/i,
    label: 'Make changes whenever required',
    risk: 'Blurs the boundary between initial build delivery and post-launch maintenance.',
    question:
      'Should ongoing updates after launch be covered under a separate maintenance retainer or per-request estimate?',
  },
];

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function findSentenceContaining(sentences: string[], matchText: string): string {
  const lower = matchText.toLowerCase();
  return sentences.find((s) => s.toLowerCase().includes(lower)) || matchText;
}

export function analyzeRequestRuleBased(
  originalText: string,
  requestedTitle?: string
): AnalysisResult {
  const sentences = splitSentences(originalText);
  const confirmed: ConfirmedRequirement[] = [];
  const unclear: UnclearRequirement[] = [];
  const missing: MissingDecision[] = [];
  const vaguePhrases: VaguePhraseItem[] = [];
  const scopeCreepAlerts: ScopeCreepAlert[] = [];
  const contradictions: ContradictionAlert[] = [];
  const questions: ClarificationQuestion[] = [];

  const seenConf = new Set<string>();
  const addConfirmed = (
    category: RequirementCategory,
    requirement: string,
    details: string,
    match: RegExpMatchArray | null
  ) => {
    if (!match || !match[0]) return;
    const key = `${category}:${requirement.toLowerCase()}`;
    if (seenConf.has(key)) return;
    seenConf.add(key);
    const quote = findSentenceContaining(sentences, match[0]);
    confirmed.push({
      id: `req-${confirmed.length + 1}`,
      category,
      requirement,
      details,
      sourceQuote: quote,
      sourceType: 'original',
      status: 'confirmed',
    });
  };

  const projectTypePatterns: Array<[RegExp, string, string]> = [
    [/\bportfolio\s+website\b|\bportfolio\s+site\b/i, 'Portfolio Website', 'Portfolio website project.'],
    [
      /\be-?commerce\s+(?:website|store|platform|site)\b|\bonline\s+store\b|\bselling\s+products\s+online\b/i,
      'E-commerce Website',
      'Online store / e-commerce website for selling products.',
    ],
    [
      /\bcollege\s+management\s+system\b|\bschool\s+management\b/i,
      'College Management System',
      'Management system for a college (students and faculty).',
    ],
    [
      /\bfitness\s+(?:tracking\s+)?(?:app|application|platform)\b/i,
      'Fitness Application',
      'Fitness tracking application.',
    ],
    [
      /\bfood\s+delivery\s+(?:app|application|platform)\b/i,
      'Food Delivery Application',
      'Food ordering and delivery application.',
    ],
    [/\blanding\s+page\b/i, 'Landing Page', 'Marketing / business landing page.'],
    [/\bmobile\s+(?:app|application)\b/i, 'Mobile Application', 'Mobile application project.'],
    [
      /\b(?:website|web\s*app|web\s*application|portal|platform|dashboard)\b/i,
      'Web Application / Website',
      'Web-based website or application.',
    ],
  ];

  let detectedTypeLabel = '';
  for (const [regex, label, desc] of projectTypePatterns) {
    const m = originalText.match(regex);
    if (m) {
      detectedTypeLabel = label;
      addConfirmed('Project Type', label, desc, m);
      break;
    }
  }

  const pagePatterns: Array<[RegExp, string, string]> = [
    [/\bhome\s*page\b/i, 'Homepage', 'Include a dedicated homepage.'],
    [/\babout\s*(?:section|page|us)\b/i, 'About section', 'Include an about section or page.'],
    [
      /\b(?:projects?|work)\s*(?:gallery|showcase|page|section)\b/i,
      'Projects gallery',
      'Include a projects gallery / showcase.',
    ],
    [/\bcontact\s*(?:form|page|section)\b/i, 'Contact form', 'Include a contact form for inquiries.'],
    [/\bblog\b|\barticles?\b/i, 'Blog / Articles', 'Include a blog or articles section.'],
    [/\bpricing\s*(?:page|section|table)\b/i, 'Pricing section', 'Include a pricing section or page.'],
    [/\bfaq\b/i, 'FAQ section', 'Include frequently asked questions.'],
    [/\bnotice\s*board\b/i, 'Notice board', 'Include a notice board module.'],
  ];
  for (const [regex, label, desc] of pagePatterns) {
    const m = originalText.match(regex);
    if (m) addConfirmed('Pages', label, desc, m);
  }

  const featurePatterns: Array<[RegExp, RequirementCategory, string, string]> = [
    [
      /\battendance\s+tracking\b/i,
      'Functionalities',
      'Attendance tracking',
      'Track student/faculty attendance records.',
    ],
    [/\bcourse\s+schedules?\b/i, 'Features', 'Course schedules', 'Manage and display course schedules.'],
    [/\bworkout\s+logging\b/i, 'Functionalities', 'Daily workout logging', 'Log daily workouts.'],
    [/\bcalorie\s+counter\b/i, 'Functionalities', 'Calorie counter', 'Track daily calorie intake.'],
    [/\bprogress\s+charts?\b/i, 'Features', 'Progress charts', 'Visualize user progress with charts.'],
    [
      /\b(?:browse\s+)?restaurant\s+menus?\b/i,
      'Features',
      'Restaurant menu browsing',
      'Browse available restaurant menus.',
    ],
    [
      /\bplace\s+orders?\b/i,
      'Functionalities',
      'Order placement',
      'Allow customers to place food orders.',
    ],
    [
      /\btrack\s+delivery\s+status\b/i,
      'Functionalities',
      'Delivery status tracking',
      'Track live or updated delivery status.',
    ],
    [
      /\bqr\s*code\s+scanning\b/i,
      'Functionalities',
      'QR code scanning',
      'Scan attendee QR codes for check-in.',
    ],
    [
      /\battendee\s+list\s+search\b/i,
      'Functionalities',
      'Attendee list search',
      'Search the attendee roster.',
    ],
    [
      /\b(?:instant\s+)?badge\s+printing\b/i,
      'Functionalities',
      'Badge printing support',
      'Support printing attendee badges upon check-in.',
    ],
    [
      /\bconvert\s+visitors\s+into\s+leads\b|\blead\s+(?:capture|generation)\b/i,
      'Objectives',
      'Lead generation',
      'Convert website visitors into business leads.',
    ],
    [
      /\bmobile[- ]friendly\b|\bresponsive\b/i,
      'Design Preferences',
      'Mobile-friendly layout',
      'Layout should adapt cleanly for mobile devices.',
    ],
  ];
  for (const [regex, cat, label, desc] of featurePatterns) {
    const m = originalText.match(regex);
    if (m) addConfirmed(cat, label, desc, m);
  }

  const techMatches: Array<[RegExp, RequirementCategory, string, string]> = [
    [/\breact\s*native\b/i, 'Technologies', 'React Native', 'Use React Native for the mobile application.'],
    [/\bnode\.?js\b/i, 'Technologies', 'Node.js', 'Use Node.js for the backend service.'],
    [/\breact\b(?!\s*native)/i, 'Technologies', 'React', 'Use React for the frontend.'],
    [/\bnext\.?js\b/i, 'Technologies', 'Next.js', 'Use Next.js framework.'],
    [/\bwordpress\b/i, 'Technologies', 'WordPress', 'Build using WordPress.'],
    [/\bshopify\b/i, 'Technologies', 'Shopify', 'Build using Shopify.'],
    [/\bfigma\b/i, 'Design Preferences', 'Figma designs provided', 'Design screens will be supplied via Figma.'],
    [/\bios[- ]only\b|\bios\b/i, 'Platforms', 'iOS support', 'Application targets iOS devices.'],
    [/\bandroid\b/i, 'Platforms', 'Android support', 'Application targets Android devices.'],
  ];
  for (const [regex, cat, label, desc] of techMatches) {
    const m = originalText.match(regex);
    if (m) addConfirmed(cat, label, desc, m);
  }

  const dateMatch =
    originalText.match(
      /\b(?:by|before|until|on|for)\s+((?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|\d+\s+(?:weeks?|months?|days?))\b/i
    ) || originalText.match(/\bin\s+(\d+\s+(?:weeks?|months?|days?))\b/i);
  if (dateMatch && dateMatch[1]) {
    addConfirmed(
      'Deadline',
      `Target timeline: ${dateMatch[1]}`,
      `Explicitly requested completion timeframe of ${dateMatch[1]}.`,
      dateMatch
    );
  }

  const budgetMatch = originalText.match(
    /(\$\s?\d[\d,]*(?:\.\d{2})?|\d[\d,]*\s*(?:usd|eur|gbp|inr))/i
  );
  if (budgetMatch) {
    addConfirmed('Budget', `Stated budget: ${budgetMatch[1]}`, `Client specified a budget of ${budgetMatch[1]}.`, budgetMatch);
  }

  const clientRespPatterns: Array<[RegExp, RequirementCategory, string, string]> = [
    [
      /\bi\s+will\s+provide\s+(?:the\s+)?content(?:\s+and\s+images)?\b|\bwe\s+will\s+provide\s+(?:the\s+)?content\b/i,
      'Client Responsibilities',
      'Client provides content & images',
      'Client explicitly stated they will supply content and/or images.',
    ],
    [
      /\bour\s+designer\s+will\s+supply\s+figma\s+screens\b/i,
      'Client Responsibilities',
      'Client supplies Figma designs',
      'Client designer will supply Figma screens.',
    ],
  ];
  for (const [regex, cat, label, desc] of clientRespPatterns) {
    const m = originalText.match(regex);
    if (m) {
      addConfirmed(cat, label, desc, m);
      if (/content|images/i.test(m[0])) {
        addConfirmed(
          'Content Requirements',
          'Client-supplied content & assets',
          'Content and images are supplied by the client.',
          m
        );
      }
    }
  }

  for (const rule of VAGUE_RULES) {
    const m = originalText.match(rule.pattern);
    if (m && m[0]) {
      const sentence = findSentenceContaining(sentences, m[0]);
      vaguePhrases.push({
        id: `vague-${vaguePhrases.length + 1}`,
        phrase: m[0],
        sourceQuote: sentence,
        whyVague: rule.whyVague,
        clarificationNeeded: rule.clarification,
        suggestedQuestion: rule.question,
        resolved: false,
      });

      unclear.push({
        id: `unc-${unclear.length + 1}`,
        phrase: rule.label,
        reason: rule.whyVague,
        clarification: rule.clarification,
        sourceQuote: sentence,
        resolved: false,
        status: 'unclear',
      });

      questions.push({
        id: `q-${questions.length + 1}`,
        priority: rule.priority,
        impactArea: rule.impactArea,
        question: rule.question,
        rationale: `Clarifies vague phrasing "${m[0]}" found in the request.`,
        answered: false,
      });
    }
  }

  for (const rule of SCOPE_CREEP_RULES) {
    const m = originalText.match(rule.pattern);
    if (m && m[0]) {
      const sentence = findSentenceContaining(sentences, m[0]);
      scopeCreepAlerts.push({
        id: `scope-${scopeCreepAlerts.length + 1}`,
        phrase: m[0],
        sourceQuote: sentence,
        riskExplanation: rule.risk,
        suggestedQuestion: rule.question,
        resolved: false,
      });
      questions.push({
        id: `q-${questions.length + 1}`,
        priority: 'high',
        impactArea: 'Scope',
        question: rule.question,
        rationale: `Prevents uncontrolled scope expansion from "${m[0]}".`,
        answered: false,
      });
    }
  }

  const iosOnlyMatch = originalText.match(/\bios[- ]only\b/i);
  const androidOrWebMatch = originalText.match(/\b(?:android\s+and\s+web|android|web\s+on\s+day\s+one)\b/i);
  if (iosOnlyMatch && androidOrWebMatch && !/ios[- ]only.*not/i.test(originalText)) {
    const qA = findSentenceContaining(sentences, iosOnlyMatch[0]);
    const qB = findSentenceContaining(sentences, androidOrWebMatch[0]);
    contradictions.push({
      id: `conf-${contradictions.length + 1}`,
      topic: 'Target Platforms',
      statementA: qA,
      statementB: qB,
      explanation:
        'The request mentions iOS-only for launch while also expecting Android/web availability on day one.',
      suggestedQuestion:
        'Should the initial launch be strictly iOS-only, or do iOS, Android, and Web all need to launch simultaneously?',
      resolved: false,
    });
    questions.push({
      id: `q-${questions.length + 1}`,
      priority: 'high',
      impactArea: 'Architecture',
      question:
        'Should the initial launch be strictly iOS-only, or do iOS, Android, and Web all need to launch simultaneously?',
      rationale: 'Resolves conflicting platform expectations in the request.',
      answered: false,
    });
  }

  const asapMatch = originalText.match(/\b(?:asap|as soon as possible)\b/i);
  if (dateMatch && asapMatch) {
    contradictions.push({
      id: `conf-${contradictions.length + 1}`,
      topic: 'Launch Timeline',
      statementA: findSentenceContaining(sentences, dateMatch[0]),
      statementB: findSentenceContaining(sentences, asapMatch[0]),
      explanation: `The request gives both a specific timeframe (${dateMatch[1]}) and "ASAP".`,
      suggestedQuestion: `Is ${dateMatch[1]} your firm target date, or are you aiming to launch earlier if possible?`,
      resolved: false,
    });
  }

  const hasCat = (cat: RequirementCategory) => confirmed.some((c) => c.category === cat);
  const lowerAll = originalText.toLowerCase();

  const addMissing = (
    category: string,
    decision: string,
    reason: string,
    priority: MissingDecision['priority'],
    questionText: string,
    impactArea: ClarificationQuestion['impactArea']
  ) => {
    missing.push({
      id: `miss-${missing.length + 1}`,
      category,
      decision,
      reason,
      priority,
      resolved: false,
      status: 'missing',
    });
    questions.push({
      id: `q-${questions.length + 1}`,
      priority,
      impactArea,
      question: questionText,
      rationale: reason,
      answered: false,
    });
  };

  if (/e-?commerce|online\s+store|selling\s+products/i.test(lowerAll)) {
    if (!/product\s+catalog|how\s+many\s+products|\d+\s+products|sku/i.test(lowerAll)) {
      addMissing(
        'Scope',
        'Product catalog size & categories',
        'The request mentions selling products online without specifying the number of products or categories.',
        'high',
        'How many products and product categories should the store initially support?',
        'Scope'
      );
    }
    if (!/stripe|paypal|razorpay|payment\s+(?:gateway|integration|method)/i.test(lowerAll)) {
      addMissing(
        'Integrations',
        'Payment gateway integration',
        'An e-commerce website is requested, but no payment provider or checkout flow is specified.',
        'high',
        'Which payment gateways or checkout methods (e.g., Stripe, PayPal, cash on delivery) do you require?',
        'Architecture'
      );
    }
    if (!/customer\s+account|guest\s+checkout|login/i.test(lowerAll)) {
      addMissing(
        'Authentication',
        'Customer accounts vs. guest checkout',
        'The request does not specify whether customers need individual accounts or guest checkout.',
        'high',
        'Do customers need individual accounts to manage orders, or should guest checkout be supported?',
        'Architecture'
      );
    }
  }

  if (/college|management\s+system|food\s+delivery|fitness/i.test(lowerAll)) {
    if (!/admin|role|permission|auth|login|sign\s*in/i.test(lowerAll)) {
      addMissing(
        'Authentication & Roles',
        'User roles and authentication method',
        'The system involves distinct user groups, but login requirements and role permissions are unspecified.',
        'high',
        'Which user roles need separate logins and permissions (e.g., Admin, Staff, End User), and how should they authenticate?',
        'Architecture'
      );
    }
  }

  if (/food\s+delivery/i.test(lowerAll)) {
    if (!/payment|stripe|checkout/i.test(lowerAll)) {
      addMissing(
        'Integrations',
        'Online payment & payout flow',
        'No payment gateway or restaurant payout process is specified for food orders.',
        'high',
        'Do customers pay online inside the app, and how are restaurant payouts handled?',
        'Architecture'
      );
    }
    if (!/driver|courier|map|gps/i.test(lowerAll)) {
      addMissing(
        'Scope',
        'Driver / courier tracking interface',
        'Delivery tracking is requested, but whether drivers use a separate app or manual status updates is missing.',
        'high',
        'Do delivery drivers need their own mobile app with GPS tracking, or will restaurants update order status manually?',
        'Scope'
      );
    }
  }

  if (!hasCat('Pages') && !/mobile\s+app/i.test(lowerAll)) {
    addMissing(
      'Scope',
      'Number of pages & site map',
      'No specific pages or total page count were specified in the request.',
      'high',
      'Which specific pages or views need to be included in the initial scope?',
      'Scope'
    );
  }

  if (!hasCat('Content Requirements') && !hasCat('Client Responsibilities')) {
    addMissing(
      'Content & Assets',
      'Content and image provider',
      'The request does not state who will write copy and supply images or brand assets.',
      'medium',
      'Will you provide all copy, images, and brand assets, or is content creation expected as part of the project?',
      'Content'
    );
  }

  if (!hasCat('Deadline') && !asapMatch) {
    addMissing(
      'Timeline',
      'Target delivery deadline',
      'No target launch date or timeline milestone was mentioned.',
      'high',
      'What is your target launch date or preferred project timeline?',
      'Timeline'
    );
  }

  if (!hasCat('Budget')) {
    addMissing(
      'Budget',
      'Project budget range',
      'No budget range or pricing constraint was specified in the request.',
      'high',
      'Do you have a target budget range in mind for this initial release?',
      'Cost'
    );
  }

  if (!/hosting|aws|vercel|netlify|server|domain|app\s*store|play\s*store/i.test(lowerAll)) {
    addMissing(
      'Hosting & Deployment',
      'Hosting, domain & deployment ownership',
      'The request does not specify hosting infrastructure, domain ownership, or store publishing responsibilities.',
      'medium',
      'Do you already have hosting and a domain (or developer store accounts), or should deployment setup be included?',
      'Operations'
    );
  }

  if (!/acceptance|sign[- ]off|criteria|testing\s+complete/i.test(lowerAll)) {
    addMissing(
      'Acceptance Criteria',
      'Final delivery & sign-off criteria',
      'No completion or acceptance criteria were stated to define when the project is ready for handoff.',
      'low',
      'What key milestones or sign-off checks will confirm that the project is ready for final delivery?',
      'Operations'
    );
  }

  const inferredTitle =
    requestedTitle?.trim() ||
    detectedTypeLabel ||
    (confirmed[0]?.requirement ? `${confirmed[0].requirement} Project` : 'Client Project Request');

  return normalizeAndValidateAnalysis(
    originalText,
    {
      projectTitle: inferredTitle,
      confirmed,
      unclear,
      missing: missing.slice(0, 8),
      vaguePhrases,
      scopeCreepAlerts,
      contradictions,
      questions,
    },
    'rule-based',
    requestedTitle
  );
}
