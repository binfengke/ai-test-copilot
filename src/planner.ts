import type {
  ActionKind,
  DraftInput,
  DraftPlan,
  FixtureSuggestion,
  PlannedAction
} from "./domain.js";

export function buildBasePlan(input: DraftInput): DraftPlan {
  const entryUrl = entryUrlFor(input.affectedArea);
  const actions = input.steps.map((step) => planStep(step, entryUrl));
  const assertions = input.assertions.map((assertion) => planAssertion(assertion));
  const fixtures = suggestFixtures(input, actions);
  return {
    title: input.title,
    priority: input.priority,
    tags: input.tags,
    affectedArea: input.affectedArea,
    entryUrl,
    actions: ensureLeadingGoto(actions, entryUrl),
    assertions,
    fixtures,
    selectorStrategy: [
      "Prefer getByRole / getByLabel / getByText over CSS selectors",
      "Use data-testid only when role/label is unavailable",
      "Keep one user-intent action per step for easier review"
    ],
    stabilityNotes: [
      "Avoid page.waitForTimeout; wait on locators or navigation instead",
      "Assert URL or visible confirmation after critical mutations",
      "Seed deterministic test data before coupon/payment flows"
    ],
    engine: "local-rules-v1"
  };
}

function ensureLeadingGoto(actions: PlannedAction[], entryUrl: string): PlannedAction[] {
  if (actions.some((action) => action.kind === "goto" || action.kind === "login")) {
    return actions;
  }
  return [
    {
      kind: "goto",
      description: `Open ${entryUrl}`,
      code: `await page.goto('${entryUrl}');`,
      confidence: 0.7,
      reviewNotes: ["Confirm the real route for this flow."]
    },
    ...actions
  ];
}

function planStep(step: string, entryUrl: string): PlannedAction {
  const lower = step.toLowerCase();
  if (hasAny(lower, ["log in", "login", "sign in"])) {
    return action(
      "login",
      step,
      "await loginAs(page, 'buyer');",
      0.75,
      ["Replace loginAs with your app auth fixture.", "Use a non-production seeded user."]
    );
  }
  if (hasAny(lower, ["go to", "open ", "navigate", "visit"])) {
    const path = extractPath(step) ?? entryUrl;
    return action("goto", step, `await page.goto('${path}');`, 0.7, ["Verify path matches the app router."]);
  }
  if (hasAny(lower, ["apply coupon", "coupon", "enter ", "type ", "fill ", "input "])) {
    const value = extractQuotedOrToken(step) ?? "VALUE";
    const label = hasAny(lower, ["coupon"]) ? "Coupon code" : guessFieldLabel(step);
    return action(
      "fill",
      step,
      `await page.getByLabel(${jsString(label)}).fill(${jsString(value)});`,
      0.65,
      ["Confirm accessible name of the field.", "Move secrets/tokens into fixtures, not hard-coded strings."]
    );
  }
  if (hasAny(lower, ["select ", "choose "])) {
    return action(
      "select",
      step,
      `await page.getByRole('combobox').selectOption({ label: ${jsString(extractQuotedOrToken(step) ?? "Option")} });`,
      0.55,
      ["Confirm control is a native select vs custom listbox."]
    );
  }
  if (hasAny(lower, ["click", "press", "submit", "pay now", "add ", "continue"])) {
    const name = extractButtonName(step);
    return action(
      "click",
      step,
      `await page.getByRole('button', { name: ${jsString(name)} }).click();`,
      0.7,
      ["Confirm button accessible name and disabled states."]
    );
  }
  if (hasAny(lower, ["wait", "loading"])) {
    return action(
      "wait",
      step,
      "await expect(page.getByRole('status')).toBeHidden();",
      0.4,
      ["Replace generic wait with a domain-specific ready signal."]
    );
  }
  return action(
    "unknown",
    step,
    `// TODO act: ${sanitizeComment(step)}`,
    0.35,
    ["No high-confidence mapping; implement this step manually."]
  );
}

function planAssertion(assertion: string): PlannedAction {
  const lower = assertion.toLowerCase();
  if (hasAny(lower, ["url", "page opens", "navigat"])) {
    return action(
      "assert",
      assertion,
      "await expect(page).toHaveURL(/checkout|payment|success|orders?/i);",
      0.6,
      ["Tighten URL pattern to the real success route."]
    );
  }
  if (hasAny(lower, ["order is created", "confirmation", "success", "created"])) {
    return action(
      "assert",
      assertion,
      `await expect(page.getByText(${jsString(pickVisibleText(assertion))})).toBeVisible();`,
      0.55,
      ["Prefer role+name assertions over raw text when possible."]
    );
  }
  if (hasAny(lower, ["error", "500", "fail"])) {
    return action(
      "assert",
      assertion,
      "await expect(page.getByRole('alert')).toHaveCount(0);\n  await expect(page).not.toHaveURL(/error|500/i);",
      0.65,
      ["Also assert the positive outcome, not only absence of errors."]
    );
  }
  return action(
    "assert",
    assertion,
    `await expect(page.getByText(${jsString(pickVisibleText(assertion))})).toBeVisible();`,
    0.45,
    ["Rewrite assertion to a stable locator contract."]
  );
}

function suggestFixtures(input: DraftInput, actions: PlannedAction[]): FixtureSuggestion[] {
  const fixtures: FixtureSuggestion[] = [];
  if (actions.some((item) => item.kind === "login") || input.affectedArea === "auth") {
    fixtures.push({
      name: "loginAs",
      purpose: "Authenticate a seeded user without UI flakiness when possible",
      stub: [
        "export async function loginAs(page: import('@playwright/test').Page, role: string) {",
        "  // TODO: API login or storageState for role",
        "  await page.goto('/login');",
        "  await page.getByLabel('Email').fill(`${role}@example.test`);",
        "  await page.getByLabel('Password').fill(process.env.E2E_PASSWORD ?? 'change-me');",
        "  await page.getByRole('button', { name: 'Sign in' }).click();",
        "}"
      ].join("\n")
    });
  }
  if (input.affectedArea === "checkout" || actions.some((item) => /coupon|cart|pay/i.test(item.description))) {
    fixtures.push({
      name: "seedCheckoutCart",
      purpose: "Create deterministic cart/subscription state before payment assertions",
      stub: [
        "export async function seedCheckoutCart(request: import('@playwright/test').APIRequestContext) {",
        "  // TODO: call test-only seed API or factory",
        "  return { cartId: 'seed-cart-1', coupon: 'SUMMER20' };",
        "}"
      ].join("\n")
    });
  }
  return fixtures;
}

function entryUrlFor(area: string): string {
  if (area === "checkout") return "/checkout";
  if (area === "auth") return "/login";
  if (area === "reports") return "/reports";
  return "/";
}

function action(
  kind: ActionKind,
  description: string,
  code: string,
  confidence: number,
  reviewNotes: string[]
): PlannedAction {
  return { kind, description, code, confidence, reviewNotes };
}

function extractButtonName(step: string): string {
  const clickMatch = step.match(/click\s+(.+)$/i);
  if (clickMatch) return titleCase(clickMatch[1].replace(/[.]+$/, "").trim());
  if (/pay now/i.test(step)) return "Pay now";
  if (/forgot password/i.test(step)) return "Forgot password";
  if (/add .*cart/i.test(step)) return "Add to cart";
  return "Continue";
}

function guessFieldLabel(step: string): string {
  if (/email/i.test(step)) return "Email";
  if (/password/i.test(step)) return "Password";
  if (/coupon/i.test(step)) return "Coupon code";
  return "Value";
}

function extractQuotedOrToken(step: string): string | undefined {
  const quoted = step.match(/['"]([^'"]+)['"]/);
  if (quoted) return quoted[1];
  const token = step.match(/\b([A-Z][A-Z0-9]{3,})\b/);
  return token?.[1];
}

function extractPath(step: string): string | undefined {
  const match = step.match(/(\/[a-z0-9\-_/]+)/i);
  return match?.[1];
}

function pickVisibleText(assertion: string): string {
  const cleaned = assertion.replace(/[.]+$/, "").trim();
  if (cleaned.length <= 48) return cleaned;
  return cleaned.slice(0, 48).trim();
}

function jsString(value: string): string {
  return JSON.stringify(value);
}

function sanitizeComment(value: string): string {
  return value.replace(/<[^>]+>/g, "").replace(/\*\//g, "* /").replace(/\s+/g, " ").trim();
}

function titleCase(value: string): string {
  return value
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function hasAny(text: string, keywords: string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}
