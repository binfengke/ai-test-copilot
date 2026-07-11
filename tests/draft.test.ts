import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { createDraft } from "../src/draft.ts";

test("createDraft writes all artifacts with local provider", async () => {
  const outputDir = await mkdtemp(path.join(os.tmpdir(), "atc-"));
  const { summary } = await createDraft({
    from: "examples/regression-candidate.json",
    outputDir,
    provider: "local"
  });

  assert.equal(summary.providerUsed, "local");
  assert.equal(summary.fallback, false);
  assert.ok(summary.actionCount >= 1);

  const spec = await readFile(path.join(outputDir, "draft.spec.ts"), "utf8");
  const plan = await readFile(path.join(outputDir, "draft-plan.json"), "utf8");
  const review = await readFile(path.join(outputDir, "review-checklist.md"), "utf8");
  const fixtures = await readFile(path.join(outputDir, "fixtures.suggested.ts"), "utf8");

  assert.match(spec, /@playwright\/test/);
  assert.match(plan, /"providerUsed": "local"/);
  assert.match(review, /Human sign-off/);
  assert.ok(fixtures.length > 0);
});
