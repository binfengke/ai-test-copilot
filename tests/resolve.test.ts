import assert from "node:assert/strict";
import test from "node:test";

import type { DraftInput } from "../src/domain.ts";
import { buildBasePlan } from "../src/planner.ts";
import { enhanceWithFallback, resolveProvider } from "../src/providers/resolve.ts";

const input: DraftInput = {
  kind: "regression_candidate",
  title: "Checkout coupon",
  priority: "P0",
  tags: ["@checkout"],
  preconditions: [],
  steps: ["Click Pay now"],
  assertions: ["order is created"],
  affectedArea: "checkout"
};

test("resolve auto without key returns local", () => {
  const { provider } = resolveProvider({ provider: "auto", env: {} });
  assert.equal(provider.name, "local");
});

test("resolve llm without key throws", () => {
  assert.throws(() => resolveProvider({ provider: "llm", env: {} }), /ATC_LLM_API_KEY|OPENAI_API_KEY/);
});

test("enhanceWithFallback falls back to local when llm fails", async () => {
  const basePlan = buildBasePlan(input);
  const fetchImpl: typeof fetch = async () => {
    throw new Error("boom");
  };
  const plan = await enhanceWithFallback(input, basePlan, {
    provider: "auto",
    env: { ATC_LLM_API_KEY: "k" },
    fetchImpl
  });
  assert.equal(plan.providerUsed, "local");
  assert.equal(plan.fallback, true);
  assert.match(plan.fallbackReason ?? "", /boom/);
});
