import assert from "node:assert/strict";
import test from "node:test";

import { inferAffectedArea, loadDraftInput } from "../src/input.ts";

test("loads regression candidate json from s2r shape", async () => {
  const input = await loadDraftInput({ from: "examples/regression-candidate.json" });
  assert.equal(input.kind, "regression_candidate");
  assert.match(input.title, /checkout/i);
  assert.ok(input.steps.length >= 3);
  assert.ok(input.assertions.length >= 1);
});

test("loads user story markdown", async () => {
  const input = await loadDraftInput({ story: "examples/user-story.md" });
  assert.equal(input.kind, "user_story");
  assert.ok(input.title.length > 0);
  assert.ok(input.steps.length >= 1);
});

test("infers affectedArea for checkout flows", async () => {
  const input = await loadDraftInput({ from: "examples/regression-candidate.json" });
  assert.equal(input.affectedArea, "checkout");
  assert.equal(inferAffectedArea("reset password login"), "auth");
});

test("loads free-text notes", async () => {
  const input = await loadDraftInput({ input: "examples/free-text-notes.md" });
  assert.equal(input.kind, "free_text");
  assert.match(input.title, /export/i);
  assert.ok(input.steps.length >= 3);
  assert.equal(input.affectedArea, "reports");
});
