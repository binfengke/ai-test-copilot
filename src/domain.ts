export type IssueCategory = "product_bug" | "configuration_issue" | "user_error" | "unclear";
export type Priority = "P0" | "P1" | "P2" | "P3";
export type InputKind = "regression_candidate" | "user_story" | "free_text";
export type ProviderName = "local" | "llm";
export type ProviderChoice = "local" | "llm" | "auto";
export type ActionKind =
  | "goto"
  | "login"
  | "fill"
  | "click"
  | "select"
  | "assert"
  | "wait"
  | "unknown";

/** Compatible with support-to-regression-bot regression-candidate.json */
export interface RegressionCandidateInput {
  category?: IssueCategory;
  confidence?: number;
  severity?: string;
  testTitle: string;
  priority?: Priority;
  tags?: string[];
  preconditions?: string[];
  steps: string[];
  assertions: string[];
  expected?: string;
  actual?: string;
  environment?: string;
  affectedArea?: string;
}

export interface DraftInput {
  kind: InputKind;
  sourcePath?: string;
  title: string;
  priority: Priority;
  tags: string[];
  preconditions: string[];
  steps: string[];
  assertions: string[];
  category?: IssueCategory;
  confidence?: number;
  severity?: string;
  expected?: string;
  actual?: string;
  environment?: string;
  affectedArea: string;
  rawNotes?: string;
}

export interface PlannedAction {
  kind: ActionKind;
  description: string;
  /** Suggested Playwright locator or helper call (human must verify). */
  code: string;
  confidence: number;
  reviewNotes: string[];
}

export interface FixtureSuggestion {
  name: string;
  purpose: string;
  stub: string;
}

export interface DraftPlan {
  title: string;
  priority: Priority;
  tags: string[];
  affectedArea: string;
  entryUrl: string;
  actions: PlannedAction[];
  assertions: PlannedAction[];
  fixtures: FixtureSuggestion[];
  selectorStrategy: string[];
  stabilityNotes: string[];
  engine: "local-rules-v1";
  providerUsed?: ProviderName;
  fallback?: boolean;
  fallbackReason?: string;
}

export interface DraftResult {
  input: DraftInput;
  plan: DraftPlan;
  playwrightSpec: string;
  reviewChecklist: string;
  fixturesStub: string;
}

export interface DraftSummary {
  title: string;
  priority: Priority;
  affectedArea: string;
  actionCount: number;
  assertionCount: number;
  reviewItemCount: number;
  providerUsed: ProviderName;
  fallback: boolean;
  fallbackReason?: string;
  outputDir: string;
  files: Record<string, string>;
  warnings: string[];
}

export interface LoadDraftOptions {
  from?: string;
  story?: string;
  input?: string;
}

export interface ProviderConfig {
  provider: ProviderChoice;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  timeoutMs?: number;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}
