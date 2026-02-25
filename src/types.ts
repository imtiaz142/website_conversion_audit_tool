/**
 * Type definitions derived directly from SPEC/SPEC.md — Data Models / API Contract.
 *
 * Every interface, enum, and field name maps 1:1 to the spec's data model
 * definitions. Changes here must be reflected in the spec and vice versa.
 */

// --- Enums ---

/** Question category identifiers (SPEC: Category.id) */
export type CategoryId =
  | 'layout_design'
  | 'cta'
  | 'trust_signals'
  | 'performance'
  | 'user_flow';

/** Question input types (SPEC: Question.inputType — FR-03) */
export type InputType = 'yes_no' | 'rating' | 'multiple_choice';

/** Score tier identifiers (SPEC: AuditResult.tier — FR-10) */
export type Tier = 'critical' | 'poor' | 'fair' | 'good';

/** Audit session states (SPEC: State Model) */
export enum AuditState {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

// --- Question Definition (static configuration) ---

/** A single answer option within a question (SPEC: Question.options[]) */
export interface QuestionOption {
  /** Display text */
  readonly label: string;
  /** Numeric score value (0 or higher) */
  readonly value: number;
}

/** Feedback text associated with a question (SPEC: Question.feedback) */
export interface QuestionFeedback {
  /** Text shown if the answer is a strength */
  readonly strength: string;
  /** Text shown if the answer is a risk */
  readonly risk: string;
  /** Suggestion shown if the answer scores below threshold */
  readonly suggestion: {
    /** One-sentence issue description */
    readonly issue: string;
    /** One-sentence recommended action */
    readonly action: string;
  };
}

/** A single audit question (SPEC: Question Definition) */
export interface Question {
  /** Unique identifier, e.g., "cta-03" */
  readonly id: string;
  /** Category this question belongs to */
  readonly category: CategoryId;
  /** The question displayed to the user */
  readonly text: string;
  /** Optional tooltip or explanation */
  readonly helpText: string | null;
  /** Input type for this question */
  readonly inputType: InputType;
  /** Available answer choices */
  readonly options: readonly QuestionOption[];
  /** Positive number, relative importance within category */
  readonly weight: number;
  /** Computed: max option value * weight */
  readonly maxValue: number;
  /** Feedback text for different score ranges */
  readonly feedback: QuestionFeedback;
}

// --- Category Definition (static configuration) ---

/** A category of audit questions (SPEC: Category Definition) */
export interface Category {
  /** e.g., "cta" */
  readonly id: CategoryId;
  /** Display name, e.g., "Call-to-Actions" */
  readonly name: string;
  /** One-sentence description of the category */
  readonly description: string;
  /** Percentage weight for total score (all categories sum to 100) */
  readonly weight: number;
  /** Array of 4–8 questions (FR-02) */
  readonly questions: readonly Question[];
}

// --- User Response (session state) ---

/** A user's answer to a single question (SPEC: AuditResponse) */
export interface AuditResponse {
  /** References Question.id */
  readonly questionId: string;
  /** The numeric value of the chosen option */
  readonly selectedValue: number;
  /** ISO 8601 timestamp */
  readonly answeredAt: string;
}

// --- Draft (localStorage schema) ---

/** Autosaved draft stored in localStorage (SPEC: AuditDraft) */
export interface AuditDraft {
  /** Application version, e.g., "1.0.0" */
  readonly version: string;
  /** Optional URL entered by user */
  readonly websiteUrl: string | null;
  /** ISO 8601 timestamp of last save */
  readonly savedAt: string;
  /** Array of user responses */
  readonly responses: readonly AuditResponse[];
}

// --- Audit Result (computed) ---

/** Per-category score breakdown (SPEC: AuditResult.categoryScores[]) */
export interface CategoryScore {
  readonly categoryId: string;
  readonly categoryName: string;
  /** 0–100 */
  readonly score: number;
  readonly maxPossible: number;
  readonly rawScore: number;
}

/** A strength feedback item (SPEC: AuditResult.strengths[]) */
export interface StrengthItem {
  readonly questionId: string;
  readonly category: string;
  /** Strength feedback text */
  readonly text: string;
}

/** A risk feedback item (SPEC: AuditResult.risks[]) */
export interface RiskItem {
  readonly questionId: string;
  readonly category: string;
  /** Risk feedback text */
  readonly text: string;
}

/** A suggestion feedback item (SPEC: AuditResult.suggestions[]) */
export interface SuggestionItem {
  readonly questionId: string;
  readonly category: string;
  /** One-sentence issue */
  readonly issue: string;
  /** One-sentence recommended action */
  readonly action: string;
}

/** Complete audit result (SPEC: AuditResult) */
export interface AuditResult {
  /** Application version */
  readonly version: string;
  readonly websiteUrl: string | null;
  /** ISO 8601 timestamp */
  readonly completedAt: string;
  /** 0–100 */
  readonly totalScore: number;
  readonly tier: Tier;
  /** Human-readable tier label */
  readonly tierLabel: string;
  readonly categoryScores: readonly CategoryScore[];
  readonly strengths: readonly StrengthItem[];
  readonly risks: readonly RiskItem[];
  readonly suggestions: readonly SuggestionItem[];
  /** Full set of user responses */
  readonly responses: readonly AuditResponse[];
}

// --- Internal types (not in spec, used by implementation) ---

/** Result of a tier classification */
export interface TierClassification {
  readonly tier: Tier;
  readonly tierLabel: string;
}

/** Scoring engine output */
export interface ScoringResult {
  readonly totalScore: number;
  readonly tier: Tier;
  readonly tierLabel: string;
  readonly categoryScores: readonly CategoryScore[];
}

/** Feedback engine output */
export interface FeedbackResult {
  readonly strengths: readonly StrengthItem[];
  readonly risks: readonly RiskItem[];
  readonly suggestions: readonly SuggestionItem[];
}

/** Draft save result */
export interface DraftSaveResult {
  readonly success: boolean;
  readonly error?: 'unavailable' | 'quota_exceeded' | 'unknown';
}

/** Draft load result — null if no draft, or includes versionMismatch flag */
export type DraftLoadResult = AuditDraft | { readonly versionMismatch: true } | null;

/** Export operation result */
export interface ExportResult {
  readonly success: boolean;
  readonly error?: string;
}

/** Observability event names (SPEC: Metrics / Events) */
export type AuditEventName =
  | 'audit.started'
  | 'audit.completed'
  | 'audit.draft_restored'
  | 'audit.export'
  | 'question.answered';

/** Log event names (SPEC: Logs) */
export type LogEventName =
  | 'audit.session_started'
  | 'audit.draft_restored'
  | 'audit.draft_saved'
  | 'audit.draft_save_failed'
  | 'audit.submitted'
  | 'audit.export_initiated'
  | 'audit.export_failed'
  | 'scoring.engine_invoked';
