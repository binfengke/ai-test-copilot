import type { DraftInput, DraftPlan, PlannedAction } from "../domain.js";
import type { DraftProvider } from "./types.js";

export interface LlmProviderOptions {
  apiKey: string;
  baseUrl?: string;
  model?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export class LlmProvider implements DraftProvider {
  readonly name = "llm" as const;

  constructor(private readonly options: LlmProviderOptions) {}

  async enhance(input: DraftInput, basePlan: DraftPlan): Promise<DraftPlan> {
    const fetchImpl = this.options.fetchImpl ?? fetch;
    const baseUrl = (this.options.baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, "");
    const model = this.options.model ?? "gpt-4o-mini";
    const timeoutMs = this.options.timeoutMs ?? 30_000;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${this.options.apiKey}`
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You enhance Playwright draft plans. Return ONLY JSON with keys: actions, assertions, fixtures, stabilityNotes. actions/assertions items: {kind,description,code,confidence,reviewNotes}. fixtures: {name,purpose,stub}."
            },
            {
              role: "user",
              content: JSON.stringify({
                title: input.title,
                steps: input.steps,
                assertions: input.assertions,
                affectedArea: input.affectedArea,
                basePlan
              })
            }
          ]
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`LLM HTTP ${response.status}`);
      }
      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = payload.choices?.[0]?.message?.content;
      if (!content) throw new Error("LLM response missing content");
      const patch = JSON.parse(content) as Partial<DraftPlan>;
      return mergePlan(basePlan, patch);
    } finally {
      clearTimeout(timer);
    }
  }
}

function mergePlan(basePlan: DraftPlan, patch: Partial<DraftPlan>): DraftPlan {
  return {
    ...basePlan,
    actions: isActionArray(patch.actions) ? patch.actions : basePlan.actions,
    assertions: isActionArray(patch.assertions) ? patch.assertions : basePlan.assertions,
    fixtures: Array.isArray(patch.fixtures) ? patch.fixtures : basePlan.fixtures,
    stabilityNotes: Array.isArray(patch.stabilityNotes)
      ? [...new Set([...basePlan.stabilityNotes, ...patch.stabilityNotes.map(String)])]
      : basePlan.stabilityNotes,
    providerUsed: "llm",
    fallback: false,
    fallbackReason: undefined
  };
}

function isActionArray(value: unknown): value is PlannedAction[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof (item as PlannedAction).kind === "string" &&
        typeof (item as PlannedAction).code === "string"
    )
  );
}
