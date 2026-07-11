import assert from "node:assert/strict";
import test from "node:test";

import type { DraftInput } from "../src/domain.ts";
import { buildBasePlan } from "../src/planner.ts";

const sampleDraftInput: DraftInput = {
  kind: "regression_candidate",
  title: "Checkout fails after coupon is applied does not regress",
  priority: "P0",
  tags: ["@regression", "@checkout"],
  preconditions: ["Seeded buyer account"],
  steps: [
    "Log in as a buyer",
    "Add a subscription plan to cart",
    "Apply coupon SUMMER20",
    "Click Pay now"
  ],
  assertions: ["payment page opens and the order is created."],
  affectedArea: "checkout"
};

test("maps login/click/coupon steps to planned actions", () => {
  const plan = buildBasePlan(sampleDraftInput);
  assert.ok(plan.actions.some((a) => a.kind === "login"));
  assert.ok(plan.actions.some((a) => a.kind === "fill"));
  assert.ok(plan.actions.some((a) => a.kind === "click"));
  assert.ok(plan.assertions.length >= 1);
  assert.equal(plan.entryUrl, "/checkout");
  assert.equal(plan.engine, "local-rules-v1");
});

test("suggests fixtures for auth flows", () => {
  const loginHeavyInput: DraftInput = {
    ...sampleDraftInput,
    affectedArea: "auth",
    steps: ["Log in as a buyer", "Open the login page"]
  };
  const plan = buildBasePlan(loginHeavyInput);
  assert.ok(plan.fixtures.some((f) => /login|auth/i.test(f.name)));
});
