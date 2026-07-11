import type { DraftInput, DraftPlan } from "./domain.js";

export function generatePlaywrightSpec(plan: DraftPlan, input: DraftInput): string {
  const title = safeTestTitle(plan.title);
  const tags = plan.tags.join(" ");
  const preconditions = input.preconditions.map(
    (item) => `  // precondition: ${sanitizeComment(item)}`
  );
  const actionLines = plan.actions.flatMap((action) => [
    `  // ${action.kind}: ${sanitizeComment(action.description)}`,
    ...indentCode(action.code)
  ]);
  const assertionLines = plan.assertions.flatMap((action) => [
    `  // assert: ${sanitizeComment(action.description)}`,
    ...indentCode(action.code)
  ]);
  const fixtureImport =
    plan.fixtures.length > 0
      ? [
          "// Suggested helpers live in fixtures.suggested.ts — wire them into your Playwright setup.",
          ""
        ]
      : [];

  return [
    'import { test, expect } from "@playwright/test";',
    ...fixtureImport,
    `test("${title} ${tags}", async ({ page }) => {`,
    "  // GENERATED DRAFT — complete review-checklist.md before merging.",
    ...preconditions,
    ...actionLines,
    ...assertionLines,
    "});",
    ""
  ].join("\n");
}

export function generateFixturesStub(plan: DraftPlan): string {
  if (plan.fixtures.length === 0) {
    return [
      "// No fixture suggestions for this draft.",
      "export {};",
      ""
    ].join("\n");
  }
  return [
    "// Suggested fixtures for the generated draft. Review before use.",
    ...plan.fixtures.flatMap((fixture) => [
      "",
      `// ${fixture.name}: ${sanitizeComment(fixture.purpose)}`,
      fixture.stub
    ]),
    ""
  ].join("\n");
}

function indentCode(code: string): string[] {
  return code
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line) => (line.startsWith("  ") ? line : `  ${line}`));
}

function safeTestTitle(value: string): string {
  return value.replace(/<[^>]+>/g, "").replace(/["\\]/g, "").replace(/\s+/g, " ").trim();
}

function sanitizeComment(value: string): string {
  return value.replace(/<[^>]+>/g, "").replace(/\*\//g, "* /").replace(/\s+/g, " ").trim();
}
