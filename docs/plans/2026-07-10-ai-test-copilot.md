# AI Test Copilot Implementation Plan

> **For the implementer:** Execute task-by-task with TDD. Prefer small commits if a git repo exists.

**Goal:** Build a local-first CLI that drafts reviewable Playwright tests from user stories or `support-to-regression-bot` regression candidates, with optional OpenAI-compatible LLM enhancement and automatic local fallback.

**Architecture:** Normalize inputs to `DraftInput`, always build a base `DraftPlan` with local planner rules, enhance via `DraftProvider` (`local` | `llm`), then generate Playwright/fixtures/review artifacts. LLM is optional; default provider is `local` for offline CI.

**Tech Stack:** Node.js 20+, TypeScript (NodeNext), Commander, node:test, tsx. No runtime Playwright dependency (generated code only).

**Design reference:** `docs/plans/2026-07-10-ai-test-copilot-design.md`

**Skills:** `@brainstorming` (done) → `@writing-plans` (this doc) → implement here or via `@executing-plans` / `@subagent-driven-development`

---

### Task 1: Project scaffold + domain types

**Files:**
- Keep/adjust: `package.json`, `tsconfig.json`, `LICENSE`
- Create/extend: `src/domain.ts`
- Create: `examples/regression-candidate.json`, `examples/user-story.md`

**Step 1: Ensure package scripts**

`package.json` must include:

```json
{
  "name": "ai-test-copilot",
  "bin": {
    "ai-test-copilot": "dist/cli.js",
    "atc": "dist/cli.js"
  },
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "test": "node --import tsx --test tests/*.test.ts",
    "check": "npm run build && npm test",
    "sample": "tsx src/cli.ts draft --from examples/regression-candidate.json --output-dir sample-output --provider local"
  }
}
```

Dependencies: `commander`. Dev: `typescript`, `tsx`, `@types/node`.

**Step 2: Extend domain for provider metadata**

On `DraftPlan` add:

```ts
providerUsed?: "local" | "llm";
fallback?: boolean;
fallbackReason?: string;
```

On `DraftSummary` add:

```ts
providerUsed: "local" | "llm";
fallback: boolean;
fallbackReason?: string;
```

Keep existing `DraftInput`, `PlannedAction`, `RegressionCandidateInput`, etc.

**Step 3: Add examples**

Copy s2r-compatible candidate (checkout coupon failure) into `examples/regression-candidate.json`.

Add `examples/user-story.md` with title, acceptance criteria, steps.

**Step 4: Commit (if git exists)**

```bash
git add package.json tsconfig.json LICENSE src/domain.ts examples
git commit -m "chore(ai-test-copilot): scaffold package and domain types"
```

---

### Task 2: Input loader (TDD)

**Files:**
- Create: `tests/input.test.ts`
- Create: `src/input.ts`

**Step 1: Write failing tests**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { loadDraftInput } from "../src/input.ts";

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
});
```

**Step 2: Run tests — expect FAIL**

```bash
npm test
```

**Step 3: Implement `src/input.ts`**

- `loadDraftInput(options: { from?: string; story?: string; input?: string })`
- Priority: `from` > `story` > `input`
- Parse candidate JSON fields: `testTitle`, `steps`, `assertions`, `tags`, `priority`, `preconditions`, `category`, `severity`, `confidence`
- Story parser: first `#` heading = title; bullet/numbered lines under Steps or Acceptance = steps/assertions heuristics
- Free text: first line title; numbered lines steps
- `inferAffectedArea(text)`: checkout/auth/reports/workflow keywords
- Default priority `P2`, tags include `@draft` + area

**Step 4: Run tests — expect PASS**

```bash
npm test
```

**Step 5: Commit**

```bash
git commit -am "feat(ai-test-copilot): load s2r candidate and story inputs"
```

---

### Task 3: Local planner (TDD)

**Files:**
- Create: `tests/planner.test.ts`
- Create: `src/planner.ts`

**Step 1: Write failing tests**

```ts
test("maps login/click/coupon steps to planned actions", () => {
  const plan = buildBasePlan(sampleDraftInput);
  assert.ok(plan.actions.some((a) => a.kind === "login" || a.kind === "click" || a.kind === "fill"));
  assert.ok(plan.assertions.length >= 1);
  assert.ok(plan.entryUrl.startsWith("/"));
  assert.equal(plan.engine, "local-rules-v1");
});

test("suggests fixtures for auth flows", () => {
  const plan = buildBasePlan(loginHeavyInput);
  assert.ok(plan.fixtures.some((f) => /login|auth/i.test(f.name)));
});
```

**Step 2: Run — FAIL**

**Step 3: Implement `buildBasePlan(input: DraftInput): DraftPlan`**

Heuristic map (case-insensitive):

| Step signal | kind | suggested code pattern |
|---|---|---|
| log in / login / sign in | login | `await loginAs(page, 'buyer');` |
| go to / open / navigate | goto | `await page.goto('...');` |
| apply coupon / enter / type / fill | fill | `getByLabel` / `getByPlaceholder` |
| click / press / submit / pay | click | `getByRole('button', { name: '...' })` |
| select / choose | select | `getByRole('combobox'...)` |
| else | unknown | comment + `// TODO` |

- `entryUrl` from area: checkout → `/checkout`, auth → `/login`, else `/`
- `selectorStrategy`: prefer role/label/text; avoid brittle CSS
- `stabilityNotes`: no hard `waitForTimeout`; assert URL/network where relevant
- Every action gets `reviewNotes` when confidence < 0.8

**Step 4: Run — PASS**

**Step 5: Commit**

```bash
git commit -am "feat(ai-test-copilot): local base plan heuristics"
```

---

### Task 4: Local provider + generator + review (TDD)

**Files:**
- Create: `tests/generator.test.ts`, `tests/review.test.ts`, `tests/providers-local.test.ts`
- Create: `src/providers/types.ts`, `src/providers/local.ts`
- Create: `src/generator.ts`, `src/review.ts`

**Step 1: Failing tests**

- Local provider sets `providerUsed: "local"`, enriches `selectorStrategy` if empty
- Generator output includes `import { test, expect } from "@playwright/test"`, test title, tags, no raw `<script>`
- Generator emits action codes as lines inside `test(...)`
- Review checklist includes sections: Selectors, Test data, Assertions, Stability, Human sign-off

**Step 2: Run — FAIL**

**Step 3: Implement**

`LocalRulesProvider.enhance`: mark provider, ensure fixtures for login, bump stability notes.

`generatePlaywrightSpec(plan, input)`:

```ts
// structure
import { test, expect } from "@playwright/test";
// optional import fixtures comment
test("title tags", async ({ page }) => {
  // arrange preconditions as comments
  // actions
  // assertions with expect(...)
});
```

Sanitize titles/strings: strip tags, escape `"`, kill `*/` in comments.

`renderReviewChecklist(plan, input)`: markdown checklist from low-confidence actions + standard gates.

`generateFixturesStub(plan)`: concatenate fixture stubs.

**Step 4: Run — PASS**

**Step 5: Commit**

```bash
git commit -am "feat(ai-test-copilot): local provider, generator, review checklist"
```

---

### Task 5: LLM provider + resolve (TDD, mocked fetch)

**Files:**
- Create: `tests/providers-llm.test.ts`, `tests/resolve.test.ts`
- Create: `src/providers/llm.ts`, `src/providers/resolve.ts`

**Step 1: Failing tests**

```ts
test("resolve auto without key returns local", async () => {
  const { provider } = resolveProvider({ provider: "auto", env: {} });
  assert.equal(provider.name, "local");
});

test("resolve llm without key throws", () => {
  assert.throws(() => resolveProvider({ provider: "llm", env: {} }));
});

test("llm enhance parses JSON plan patch", async () => {
  // mock global fetch → choices[0].message.content = JSON plan
  const enhanced = await llm.enhance(input, basePlan);
  assert.equal(enhanced.providerUsed, "llm");
});

test("llm enhance failure is thrown for resolve to catch", async () => {
  // mock fetch reject
});
```

**Step 2: Implement LLM**

- POST `{baseUrl}/chat/completions` with system prompt: return **only JSON** matching a slim plan schema (actions/assertions/fixtures/stabilityNotes)
- Parse content; on invalid shape throw
- `timeout-ms` via `AbortSignal`
- Never log API key

**Step 3: Implement resolve + runDraft pipeline helper**

```ts
async function enhanceWithFallback(input, basePlan, choice, config): Promise<DraftPlan> {
  // try provider; on failure if not forced-local path for llm-only already thrown at resolve for missing key
  // llm runtime failure → local enhance + fallback flags
}
```

Rules:

- `local` → local only
- `llm` → require key; on runtime failure → fallback local (still succeed) OR fail? **Design says fallback local** even for llm mode on runtime errors; only missing key fails at start for `llm`
- `auto` → key? try llm : local; runtime fail → local

**Step 4: Run — PASS**

**Step 5: Commit**

```bash
git commit -am "feat(ai-test-copilot): optional LLM provider with fallback"
```

---

### Task 6: Reporters + CLI

**Files:**
- Create: `src/reporters.ts`, `src/cli.ts`
- Create: `tests/cli-smoke.test.ts` (optional: call analyze helper without spawning)

**Step 1: `writeDraftOutputs(outputDir, result)`**

Write:

- `draft.spec.ts`
- `draft-plan.json`
- `review-checklist.md`
- `fixtures.suggested.ts`

**Step 2: CLI `draft` command**

Commander program name `ai-test-copilot`, version `0.1.0`.

Action:

1. loadDraftInput  
2. buildBasePlan  
3. resolve + enhanceWithFallback  
4. generate + review  
5. write outputs  
6. print summary JSON to stdout  
7. progress to stderr  

Shebang `#!/usr/bin/env node` on `cli.ts`; run guard like s2r.

**Step 3: Manual**

```bash
npm run sample
```

Expect files under `sample-output/`.

**Step 4: Commit**

```bash
git commit -am "feat(ai-test-copilot): CLI draft command and reporters"
```

---

### Task 7: README + pipeline docs + full check

**Files:**
- Create: `README.md`
- Optional: `.github/workflows/ci.yml` (node 20, `npm ci` or `npm i`, `npm run check`)
- Optional: `docs/pipeline-with-s2r.md` short example

**README sections:**

- Why it exists (portfolio signal)
- Quick start
- CLI flags
- Provider modes + env vars
- Pipeline with s2r
- Privacy
- What it does not do

**Step 1: Write README**

**Step 2: Run full verification**

```bash
npm install
npm run check
npm run sample
npm run sample:story   # if script exists
```

Expected: build OK, all tests pass, sample artifacts present.

**Step 3: Commit**

```bash
git commit -am "docs(ai-test-copilot): README and CI"
```

---

### Task 8: Final packaging polish

**Files:**
- Ensure `sample-output/` either gitignored or committed as demo (prefer **commit sample-output** like s2r for portfolio)
- Add `sample-output/` generation already done
- Double-check no secrets in repo

**Verification checklist**

- [x] `npm run check` offline green
- [x] `sample-output/draft.spec.ts` has Playwright import and actions
- [x] `draft-plan.json` has `providerUsed: "local"`
- [x] `review-checklist.md` non-empty
- [x] LLM tests use mock only
- [x] Design + plan docs present under `docs/plans/`
- [x] `docs/pipeline-with-s2r.md` present
- [x] free-text example + `sample:input` script
- [x] `.gitignore` + CI workflow present

---

## Execution notes

- Work directory: `H:\旧电脑\2\找工作\ai-test-copilot`
- Sibling tools for contract reference: `../support-to-regression-bot`
- If no git repo: skip commit steps; still run tests after each task
- Do not add real API keys to files or examples
