import assert from "node:assert/strict";
import test from "node:test";

import type { DraftInput } from "../src/domain.ts";
import { buildBasePlan } from "../src/planner.ts";
import { LocalRulesProvider } from "../src/providers/local.ts";
import { countReviewItems, renderReviewChecklist } from "../src/review.ts";

test("review checklist includes core gates", async () => {
  const input: DraftInput = {
    kind: "user_story",
    title: "Reset password",
    priority: "P2",
    tags: ["@story", "@auth"],
    preconditions: ["Seeded user"],
    steps: ["Open the login page", "Click Forgot password"],
    assertions: ["confirmation message is shown"],
    affectedArea: "auth"
  };
  const plan = await new LocalRulesProvider().enhance(input, buildBasePlan(input));
  const checklist = renderReviewChecklist(plan, input);

  assert.match(checklist, /## Selectors/);
  assert.match(checklist, /## Test data/);
  assert.match(checklist, /## Assertions/);
  assert.match(checklist, /## Stability/);
  assert.match(checklist, /## Human sign-off/);
  assert.ok(countReviewItems(checklist) >= 5);
});
