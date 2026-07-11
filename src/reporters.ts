import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { DraftResult, DraftSummary } from "./domain.js";
import { countReviewItems } from "./review.js";

export async function writeDraftOutputs(
  outputDir: string,
  result: DraftResult
): Promise<DraftSummary> {
  await mkdir(outputDir, { recursive: true });
  const files = {
    playwright: path.join(outputDir, "draft.spec.ts"),
    plan: path.join(outputDir, "draft-plan.json"),
    review: path.join(outputDir, "review-checklist.md"),
    fixtures: path.join(outputDir, "fixtures.suggested.ts")
  };

  await writeFile(files.playwright, result.playwrightSpec, "utf8");
  await writeFile(files.plan, `${JSON.stringify(result.plan, null, 2)}\n`, "utf8");
  await writeFile(files.review, result.reviewChecklist, "utf8");
  await writeFile(files.fixtures, result.fixturesStub, "utf8");

  const warnings: string[] = [];
  if (result.input.category && result.input.category !== "product_bug") {
    warnings.push(
      `Input category is ${result.input.category}; automation draft may be lower value than for product_bug.`
    );
  }
  if (result.plan.fallback) {
    warnings.push(result.plan.fallbackReason ?? "Fell back to local provider.");
  }

  return {
    title: result.plan.title,
    priority: result.plan.priority,
    affectedArea: result.plan.affectedArea,
    actionCount: result.plan.actions.length,
    assertionCount: result.plan.assertions.length,
    reviewItemCount: countReviewItems(result.reviewChecklist),
    providerUsed: result.plan.providerUsed ?? "local",
    fallback: Boolean(result.plan.fallback),
    fallbackReason: result.plan.fallbackReason,
    outputDir,
    files,
    warnings
  };
}
