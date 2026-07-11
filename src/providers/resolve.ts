import type { DraftInput, DraftPlan, ProviderChoice, ProviderConfig } from "../domain.js";
import { LocalRulesProvider } from "./local.js";
import { LlmProvider } from "./llm.js";
import type { DraftProvider } from "./types.js";

export interface ResolvedProvider {
  provider: DraftProvider;
  requested: ProviderChoice;
}

export function resolveProvider(config: ProviderConfig): ResolvedProvider {
  const env = config.env ?? process.env;
  const choice = config.provider;
  const apiKey = config.apiKey ?? env.ATC_LLM_API_KEY ?? env.OPENAI_API_KEY;

  if (choice === "local") {
    return { provider: new LocalRulesProvider(), requested: choice };
  }

  if (choice === "llm") {
    if (!apiKey) {
      throw new Error(
        "Provider llm requires ATC_LLM_API_KEY or OPENAI_API_KEY. Use --provider local|auto instead."
      );
    }
    return {
      provider: new LlmProvider({
        apiKey,
        baseUrl: config.baseUrl ?? env.ATC_LLM_BASE_URL,
        model: config.model ?? env.ATC_LLM_MODEL,
        timeoutMs: config.timeoutMs,
        fetchImpl: config.fetchImpl
      }),
      requested: choice
    };
  }

  // auto
  if (!apiKey) {
    return { provider: new LocalRulesProvider(), requested: choice };
  }
  return {
    provider: new LlmProvider({
      apiKey,
      baseUrl: config.baseUrl ?? env.ATC_LLM_BASE_URL,
      model: config.model ?? env.ATC_LLM_MODEL,
      timeoutMs: config.timeoutMs,
      fetchImpl: config.fetchImpl
    }),
    requested: choice
  };
}

export async function enhanceWithFallback(
  input: DraftInput,
  basePlan: DraftPlan,
  config: ProviderConfig
): Promise<DraftPlan> {
  const local = new LocalRulesProvider();
  const { provider, requested } = resolveProvider(config);

  if (provider.name === "local") {
    return local.enhance(input, basePlan);
  }

  try {
    return await provider.enhance(input, basePlan);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    const fallbackPlan = await local.enhance(input, basePlan);
    return {
      ...fallbackPlan,
      providerUsed: "local",
      fallback: true,
      fallbackReason: `llm failed (${requested}): ${reason}`
    };
  }
}
