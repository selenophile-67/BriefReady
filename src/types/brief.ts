export type RequirementCategory =
  | 'Project Type'
  | 'Objectives'
  | 'Pages'
  | 'Features'
  | 'Functionalities'
  | 'Design Preferences'
  | 'Technologies'
  | 'Platforms'
  | 'Content Requirements'
  | 'Deadline'
  | 'Budget'
  | 'Client Responsibilities'
  | 'Developer Responsibilities'
  | 'Technical Constraints'
  | 'Delivery Requirements'
  | 'Acceptance Criteria';

export interface ConfirmedRequirement {
  id: string;
  category: RequirementCategory;
  requirement: string;
  details: string;
  sourceQuote: string;
  sourceType: 'original' | 'manual';
  manualSourceNote?: string;
  status: 'confirmed';
}

export interface UnclearRequirement {
  id: string;
  phrase: string;
  reason: string;
  clarification: string;
  sourceQuote: string;
  resolved: boolean;
  resolutionNote?: string;
  status: 'unclear';
}

export interface MissingDecision {
  id: string;
  category: string;
  decision: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  resolved: boolean;
  resolutionNote?: string;
  status: 'missing';
}

export interface VaguePhraseItem {
  id: string;
  phrase: string;
  sourceQuote: string;
  whyVague: string;
  clarificationNeeded: string;
  suggestedQuestion: string;
  resolved: boolean;
  resolutionNote?: string;
}

export interface ScopeCreepAlert {
  id: string;
  phrase: string;
  sourceQuote: string;
  riskExplanation: string;
  suggestedQuestion: string;
  resolved: boolean;
}

export interface ContradictionAlert {
  id: string;
  topic: string;
  statementA: string;
  statementB: string;
  explanation: string;
  suggestedQuestion: string;
  resolved: boolean;
}

export interface DeliverableItem {
  id: string;
  title: string;
  type: 'confirmed' | 'pending_decision';
  completed: boolean;
  sourceQuote?: string;
  category?: string;
}

export type QuestionPriority = 'high' | 'medium' | 'low';

export type QuestionImpactArea =
  | 'Scope'
  | 'Cost'
  | 'Timeline'
  | 'Architecture'
  | 'Design'
  | 'Content'
  | 'Operations';

export interface ClarificationQuestion {
  id: string;
  priority: QuestionPriority;
  impactArea: QuestionImpactArea;
  question: string;
  rationale: string;
  answered: boolean;
  answerNote?: string;
  relatedItemId?: string;
}

export interface BriefSection {
  id: string;
  key: string;
  title: string;
  content: string;
  isConfirmedBasis: boolean;
  notes?: string;
}

export type ReadinessState = 'Defined' | 'Partially Defined' | 'Needs Clarification' | 'Missing';

export interface ReadinessCategory {
  area: string;
  state: ReadinessState;
}

export interface ReadinessAssessment {
  score: number;
  breakdown: ReadinessCategory[];
  disclaimer: string;
}

export interface AnalysisResult {
  projectTitle: string;
  summary: string;
  engineMode: 'ai' | 'rule-based';
  confirmed: ConfirmedRequirement[];
  unclear: UnclearRequirement[];
  missing: MissingDecision[];
  vaguePhrases: VaguePhraseItem[];
  scopeCreepAlerts: ScopeCreepAlert[];
  contradictions: ContradictionAlert[];
  deliverables: DeliverableItem[];
  questions: ClarificationQuestion[];
  pendingClarifications: string[];
  briefSections: BriefSection[];
  readiness: ReadinessAssessment;
}

export interface PreviousBriefVersion {
  timestamp: string;
  originalRequest: string;
  analysis: AnalysisResult;
}

export type BriefCompletionStatus = 'Draft' | 'Awaiting Client' | 'Ready';

export type SectionApprovalStatus = 'pending' | 'approved' | 'changes_requested';

export interface SectionApproval {
  status: SectionApprovalStatus;
  approvedBy?: string;
  updatedAt: string;
  note?: string;
}

export interface SectionComment {
  id: string;
  sectionId: string;
  author: string;
  role: 'Stakeholder' | 'Project Team';
  text: string;
  createdAt: string;
  resolved: boolean;
}

export interface SavedBrief {
  id: string;
  projectTitle: string;
  originalRequest: string;
  createdAt: string;
  updatedAt: string;
  analysis: AnalysisResult;
  originalAnalysisSnapshot: AnalysisResult;
  previousVersions: PreviousBriefVersion[];
  status: BriefCompletionStatus;
  sectionApprovals?: Record<string, SectionApproval>;
  comments?: SectionComment[];
}

export interface SampleRequest {
  id: string;
  label: string;
  category: string;
  projectTitle: string;
  text: string;
  note: string;
}
