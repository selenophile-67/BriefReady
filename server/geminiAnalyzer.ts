import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AnalysisResult,
  ClarificationQuestion,
  ConfirmedRequirement,
  MissingDecision,
  UnclearRequirement,
} from '../src/types/brief.ts';
import { normalizeAndValidateAnalysis } from './briefBuilder.ts';
import { analyzeRequestRuleBased } from './ruleBasedAnalyzer.ts';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function isAiAvailable(): boolean {
  return getGeminiClient() !== null;
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    projectTitle: {
      type: Type.STRING,
      description: 'Concise project title derived strictly from the client request.',
    },
    summary: {
      type: Type.STRING,
      description:
        'Objective 1-2 sentence summary stating only what the client explicitly requested and noting what remains unspecified.',
    },
    confirmed: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description:
              'One of: Project Type, Objectives, Pages, Features, Functionalities, Design Preferences, Technologies, Platforms, Content Requirements, Deadline, Budget, Client Responsibilities, Developer Responsibilities, Technical Constraints, Delivery Requirements, Acceptance Criteria.',
          },
          requirement: { type: Type.STRING },
          details: { type: Type.STRING },
          sourceQuote: {
            type: Type.STRING,
            description:
              'EXACT verbatim substring copied from the original client request that proves this requirement.',
          },
        },
        required: ['category', 'requirement', 'details', 'sourceQuote'],
      },
    },
    unclear: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phrase: { type: Type.STRING },
          reason: { type: Type.STRING },
          clarification: { type: Type.STRING },
          sourceQuote: {
            type: Type.STRING,
            description: 'EXACT verbatim substring from the original client request.',
          },
        },
        required: ['phrase', 'reason', 'clarification', 'sourceQuote'],
      },
    },
    missing: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          decision: { type: Type.STRING },
          reason: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            description: 'One of: high, medium, low',
          },
        },
        required: ['category', 'decision', 'reason', 'priority'],
      },
    },
    vaguePhrases: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phrase: { type: Type.STRING },
          sourceQuote: {
            type: Type.STRING,
            description: 'EXACT verbatim substring from the original client request.',
          },
          whyVague: { type: Type.STRING },
          clarificationNeeded: { type: Type.STRING },
          suggestedQuestion: { type: Type.STRING },
        },
        required: ['phrase', 'sourceQuote', 'whyVague', 'clarificationNeeded', 'suggestedQuestion'],
      },
    },
    scopeCreepAlerts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phrase: { type: Type.STRING },
          sourceQuote: { type: Type.STRING },
          riskExplanation: { type: Type.STRING },
          suggestedQuestion: { type: Type.STRING },
        },
        required: ['phrase', 'sourceQuote', 'riskExplanation', 'suggestedQuestion'],
      },
    },
    contradictions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          statementA: {
            type: Type.STRING,
            description: 'EXACT verbatim quote of first conflicting statement.',
          },
          statementB: {
            type: Type.STRING,
            description: 'EXACT verbatim quote of second conflicting statement.',
          },
          explanation: { type: Type.STRING },
          suggestedQuestion: { type: Type.STRING },
        },
        required: ['topic', 'statementA', 'statementB', 'explanation', 'suggestedQuestion'],
      },
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          priority: {
            type: Type.STRING,
            description: 'One of: high, medium, low',
          },
          impactArea: {
            type: Type.STRING,
            description: 'One of: Scope, Cost, Timeline, Architecture, Design, Content, Operations',
          },
          question: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ['priority', 'impactArea', 'question', 'rationale'],
      },
    },
  },
  required: [
    'projectTitle',
    'summary',
    'confirmed',
    'unclear',
    'missing',
    'vaguePhrases',
    'scopeCreepAlerts',
    'contradictions',
    'questions',
  ],
};

const SYSTEM_INSTRUCTION = `You are BriefReady, a precision requirements analyst for software and design teams.
Your core principle: NEVER present an assumption as a confirmed requirement.

STRICT RULES:
1. Extract ONLY requirements explicitly stated in the client's request into "confirmed".
2. Every item in "confirmed", "unclear", "vaguePhrases", "scopeCreepAlerts", and "contradictions" MUST include an exact verbatim substring copied character-for-character from the client's original text in "sourceQuote" (or statementA/statementB). Never fabricate or paraphrase quotes.
3. Subjective or unquantified terms (e.g. "modern", "simple", "professional", "fast", "ASAP", "user-friendly", "all necessary features", "reasonable budget", "secure") MUST be placed in "unclear" AND "vaguePhrases", NOT treated as concrete confirmed technical specs.
4. Important unstated project decisions relevant to the request (e.g., payment gateway for e-commerce, user roles, page count, hosting/domain, content provider, budget, target deadline, acceptance criteria) MUST go into "missing", NEVER into "confirmed". Limit "missing" to the 5–8 most relevant decisions so users aren't overwhelmed.
5. Flag open-ended phrases like "any additional features", "unlimited revisions", "everything should be included", or "make changes whenever required" in "scopeCreepAlerts".
6. If the request contains contradictory statements (e.g., "iOS-only" alongside "Android and web on day one", or two conflicting deadlines), highlight the conflict in "contradictions" without picking a side.
7. Generate concise, non-duplicate clarification questions prioritized by impact:
   - "high": Scope, Cost, Architecture, or Timeline blockers.
   - "medium": Design direction, content ownership, or implementation details.
   - "low": Optional polish and post-launch refinements.
   Never ask questions already clearly answered in the request.`;

export async function analyzeProjectRequest(
  requestText: string,
  requestedTitle?: string,
  mode: 'auto' | 'demo' = 'auto'
): Promise<AnalysisResult> {
  if (mode === 'demo') {
    return analyzeRequestRuleBased(requestText, requestedTitle);
  }

  const ai = getGeminiClient();
  if (!ai) {
    return analyzeRequestRuleBased(requestText, requestedTitle);
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze the following client project request strictly following all evidence-based rules:\n\n"""\n${requestText}\n"""`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: ANALYSIS_RESPONSE_SCHEMA,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return analyzeRequestRuleBased(requestText, requestedTitle);
    }

    const parsed = JSON.parse(rawText) as Partial<AnalysisResult>;
    const normalized = normalizeAndValidateAnalysis(
      requestText,
      parsed,
      'ai',
      requestedTitle
    );

    // Ensure rule-based catchers also augment any missed scope-creep/contradictions if AI missed them
    if (
      normalized.confirmed.length === 0 &&
      normalized.unclear.length === 0 &&
      normalized.missing.length === 0
    ) {
      return analyzeRequestRuleBased(requestText, requestedTitle);
    }

    return normalized;
  } catch (error) {
    console.warn('Gemini analysis unavailable, using rule-based fallback:', error);
    return analyzeRequestRuleBased(requestText, requestedTitle);
  }
}

export async function regenerateClarificationQuestions(
  originalText: string,
  confirmed: ConfirmedRequirement[],
  unclear: UnclearRequirement[],
  missing: MissingDecision[],
  mode: 'auto' | 'demo' = 'auto'
): Promise<{ questions: ClarificationQuestion[]; engineMode: 'ai' | 'rule-based' }> {
  if (mode === 'demo') {
    const fallback = analyzeRequestRuleBased(originalText);
    return { questions: fallback.questions, engineMode: 'rule-based' };
  }

  const ai = getGeminiClient();
  if (!ai) {
    const fallback = analyzeRequestRuleBased(originalText);
    return { questions: fallback.questions, engineMode: 'rule-based' };
  }

  try {
    const contextPayload = JSON.stringify({
      originalText,
      confirmed: confirmed.map((c) => c.requirement),
      unclear: unclear.filter((u) => !u.resolved).map((u) => u.phrase),
      missing: missing.filter((m) => !m.resolved).map((m) => m.decision),
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate a refined, concise, non-duplicate set of prioritized client clarification questions for the unresolved items in this project analysis:\n${contextPayload}`,
      config: {
        systemInstruction:
          'Generate practical, polite, concise client clarification questions prioritized into high, medium, and low. Do not ask about already confirmed requirements.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  priority: { type: Type.STRING },
                  impactArea: { type: Type.STRING },
                  question: { type: Type.STRING },
                  rationale: { type: Type.STRING },
                },
                required: ['priority', 'impactArea', 'question', 'rationale'],
              },
            },
          },
          required: ['questions'],
        },
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      questions?: Array<Partial<ClarificationQuestion>>;
    };
    const questions: ClarificationQuestion[] = (parsed.questions || [])
      .filter((q) => q && q.question)
      .map((q, idx) => ({
        id: `q-regen-${Date.now()}-${idx + 1}`,
        priority: q.priority === 'high' || q.priority === 'low' ? q.priority : 'medium',
        impactArea: q.impactArea || 'Scope',
        question: String(q.question).trim(),
        rationale: String(q.rationale || 'Clarifies remaining project ambiguity.').trim(),
        answered: false,
      }));

    if (questions.length === 0) {
      const fallback = analyzeRequestRuleBased(originalText);
      return { questions: fallback.questions, engineMode: 'rule-based' };
    }

    return { questions, engineMode: 'ai' };
  } catch (error) {
    console.warn('Gemini question regeneration failed, falling back:', error);
    const fallback = analyzeRequestRuleBased(originalText);
    return { questions: fallback.questions, engineMode: 'rule-based' };
  }
}
