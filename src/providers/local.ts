import type { DraftInput, DraftPlan } from "../domain.js";
import type { DraftProvider } from "./types.js";

export class LocalRulesProvider implements DraftProvider {
  readonly name = "local" as const;

  async enhance(input: DraftInput, basePlan: DraftPlan): Promise<DraftPlan> {
    const fixtures = [...basePlan.fixtures];
    if (
      input.steps.some((step) => /log in|login|sign in/i.test(step)) &&
      !fixtures.some((fixture) => fixture.name === "loginAs")
    ) {
      fixtures.push({
        name: "loginAs",
        purpose: "Shared auth helper for drafted flows",
        stub: [
          "export async function loginAs(page: import('@playwright/test').Page, role: string) {",
          "  await page.goto('/login');",
          "  // TODO complete auth fixture",
          "}"
        ].join("\n")
      });
    }

    return {
      ...basePlan,
      fixtures,
      selectorStrategy:
        basePlan.selectorStrategy.length > 0
          ? basePlan.selectorStrategy
          : ["Prefer getByRole and getByLabel"],
      stabilityNotes: unique([
        ...basePlan.stabilityNotes,
        "Treat generated code as a draft until review checklist is signed off"
      ]),
      providerUsed: "local",
      fallback: false,
      fallbackReason: undefined
    };
  }
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
