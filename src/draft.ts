import type { DraftResult, LoadDraftOptions, ProviderChoice, ProviderConfig } from "./domain.js";
import { generateFixturesStub, generatePlaywrightSpec } from "./generator.js";
import { loadDraftInput } from "./input.js";
import { buildBasePlan } from "./planner.js";
import { enhanceWithFallback } from "./providers/resolve.js";
import { renderReviewChecklist } from "./review.js";
import { writeDraftOutputs } from "./reporters.js";

export interface DraftCommandOptions extends LoadDraftOptions {
  outputDir: string;
  provider?: ProviderChoice;
  baseUrl?: string;
  model?: string;
  timeoutMs?: number;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}

export async function createDraft(options: DraftCommandOptions) {
  const input = await loadDraftInput(options);
  const basePlan = buildBasePlan(input);
  const providerConfig: ProviderConfig = {
    provider: options.provider ?? "local",
    baseUrl: options.baseUrl,
    model: options.model,
    timeoutMs: options.timeoutMs,
    env: options.env,
    fetchImpl: options.fetchImpl
  };
  const plan = await enhanceWithFallback(input, basePlan, providerConfig);
  const result: DraftResult = {
    input,
    plan,
    playwrightSpec: generatePlaywrightSpec(plan, input),
    reviewChecklist: renderReviewChecklist(plan, input),
    fixturesStub: generateFixturesStub(plan)
  };
  const summary = await writeDraftOutputs(options.outputDir, result);
  return { result, summary };
}
