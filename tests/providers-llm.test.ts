import assert from "node:assert/strict";
import test from "node:test";

import type { DraftInput } from "../src/domain.ts";
import { buildBasePlan } from "../src/planner.ts";
import { LlmProvider } from "../src/providers/llm.ts";

const input: DraftInput = {
  kind: "regression_candidate",
  title: "Checkout coupon",
  priority: "P0",
  tags: ["@checkout"],
  preconditions: [],
  steps: ["Apply coupon SUMMER20"],
  assertions: ["order is created"],
  affectedArea: "checkout"
};

test("llm enhance parses JSON plan patch", async () => {
  const basePlan = buildBasePlan(input);
  const fetchImpl: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                actions: [
                  {
                    kind: "fill",
                    description: "Apply coupon",
                    code: "await page.getByLabel('Coupon').fill('SUMMER20');",
                    confidence: 0.9,
                    reviewNotes: []
                  }
                ],
                assertions: basePlan.assertions,
                fixtures: [],
                stabilityNotes: ["Prefer network idle after apply"]
              })
            }
          }
        ]
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );

  const llm = new LlmProvider({ apiKey: "test-key", fetchImpl });
  const enhanced = await llm.enhance(input, basePlan);
  assert.equal(enhanced.providerUsed, "llm");
  assert.equal(enhanced.actions[0]?.kind, "fill");
  assert.ok(enhanced.stabilityNotes.some((note) => /network idle/i.test(note)));
});

test("llm enhance failure is thrown for resolve to catch", async () => {
  const basePlan = buildBasePlan(input);
  const fetchImpl: typeof fetch = async () => {
    throw new Error("network down");
  };
  const llm = new LlmProvider({ apiKey: "test-key", fetchImpl });
  await assert.rejects(() => llm.enhance(input, basePlan), /network down/);
});
