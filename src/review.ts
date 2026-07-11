import type { DraftInput, DraftPlan } from "./domain.js";

export function renderReviewChecklist(plan: DraftPlan, input: DraftInput): string {
  const lowConfidence = [...plan.actions, ...plan.assertions].filter(
    (action) => action.confidence < 0.8
  );

  return [
    "# Playwright Draft Review Checklist",
    "",
    `Title: ${plan.title}`,
    `Priority: ${plan.priority}`,
    `Area: ${plan.affectedArea}`,
    `Provider: ${plan.providerUsed ?? "unknown"}${plan.fallback ? " (fallback)" : ""}`,
    "",
    "## Selectors",
    ...plan.selectorStrategy.map((item) => `- [ ] ${item}`),
    ...lowConfidence
      .filter((item) => item.kind !== "assert")
      .map((item) => `- [ ] Verify locator for: ${item.description}`),
    "",
    "## Test data",
    "- [ ] Replace seeded users, coupons, and IDs with environment-safe fixtures",
    "- [ ] Confirm no production customer PII remains in the draft",
    ...input.preconditions.map((item) => `- [ ] Precondition still valid: ${item}`),
    "",
    "## Assertions",
    ...plan.assertions.map((item) => `- [ ] Confirm assertion matches product contract: ${item.description}`),
    "- [ ] Assert both positive outcome and absence of critical errors where relevant",
    "",
    "## Stability",
    ...plan.stabilityNotes.map((item) => `- [ ] ${item}`),
    ...lowConfidence.flatMap((item) => item.reviewNotes.map((note) => `- [ ] ${note}`)),
    "",
    "## Human sign-off",
    "- [ ] Draft runs locally against a non-prod environment (or is marked blocked with reason)",
    "- [ ] Flaky waits and brittle selectors removed",
    "- [ ] Ready for PR / regression suite",
    ""
  ].join("\n");
}

export function countReviewItems(checklist: string): number {
  return checklist.split(/\r?\n/).filter((line) => line.trim().startsWith("- [ ]")).length;
}
