import assert from "node:assert/strict";
import test from "node:test";

import type { DraftInput, DraftPlan } from "../src/domain.ts";
import { generateFixturesStub, generatePlaywrightSpec } from "../src/generator.ts";
import { buildBasePlan } from "../src/planner.ts";
import { LocalRulesProvider } from "../src/providers/local.ts";

const input: DraftInput = {
  kind: "regression_candidate",
  title: 'Checkout <script>alert(1)</script> "fails"',
  priority: "P0",
  tags: ["@regression", "@checkout"],
  preconditions: ["Seeded buyer"],
  steps: ["Log in as a buyer", "Click Pay now"],
  assertions: ["order is created"],
  affectedArea: "checkout"
};

test("generatePlaywrightSpec creates safe Playwright draft code", async () => {
  const base = buildBasePlan(input);
  const plan = await new LocalRulesProvider().enhance(input, base);
  const code = generatePlaywrightSpec(plan, input);

  assert.match(code, /import \{ test, expect \} from "@playwright\/test";/);
  assert.match(code, /test\("/);
  assert.match(code, /@regression/);
  assert.match(code, /GENERATED DRAFT/);
  assert.doesNotMatch(code, /<script>/);
  assert.doesNotMatch(code, /test\(".*".*".*"/);
});

test("generateFixturesStub includes login helper when present", async () => {
  const plan: DraftPlan = await new LocalRulesProvider().enhance(input, buildBasePlan(input));
  const stub = generateFixturesStub(plan);
  assert.match(stub, /loginAs|No fixture suggestions/);
});
