import assert from "node:assert/strict";
import test from "node:test";

import type { DraftInput } from "../src/domain.ts";
import { buildBasePlan } from "../src/planner.ts";
import { LocalRulesProvider } from "../src/providers/local.ts";

test("local provider marks providerUsed and is deterministic", async () => {
  const input: DraftInput = {
    kind: "free_text",
    title: "Login works",
    priority: "P2",
    tags: ["@draft"],
    preconditions: [],
    steps: ["Log in as a buyer"],
    assertions: ["dashboard is visible"],
    affectedArea: "auth"
  };
  const base = buildBasePlan(input);
  const provider = new LocalRulesProvider();
  const first = await provider.enhance(input, base);
  const second = await provider.enhance(input, base);

  assert.equal(first.providerUsed, "local");
  assert.equal(first.fallback, false);
  assert.deepEqual(first.actions, second.actions);
  assert.ok(first.selectorStrategy.length > 0);
});
