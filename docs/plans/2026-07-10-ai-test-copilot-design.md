# AI Test Copilot for Playwright — Design

**Date:** 2026-07-10  
**Status:** Validated (brainstorming complete)  
**Author:** Binfeng Ke (with agent facilitation)

## Skills used

- `brainstorming` — intent, alternatives, sectional design validation
- Next: `writing-plans` → implementation

## Problem

SDET/QA roles increasingly ask for **AI-assisted test authoring** with engineering judgment. Existing portfolio covers:

- E2E samples (`qa-admin-portal-automation`, Web3 E2E)
- Release decision layer (`qa-release-cockpit`)
- Support → regression candidate (`support-to-regression-bot`)

Missing: a **reviewable Playwright drafting layer** that can sit after s2r (or after a user story) and produce stronger drafts than a TODO skeleton—without requiring an LLM for CI demos.

## Goals

1. CLI that drafts Playwright tests from:
   - `support-to-regression-bot` `regression-candidate.json` (`--from`)
   - User story Markdown (`--story`)
   - Free-text file (`--input`)
2. **Default local rules engine** (deterministic, offline).
3. **Optional LLM provider** (OpenAI-compatible HTTP) with automatic fallback to local.
4. Pipeline composition with s2r — **not** embedding s2r as a module.
5. Portfolio narrative: “AI-assisted test authoring infrastructure with human review gates.”

## Non-goals (YAGNI)

- Running Playwright against a real app
- Embedding or depending on `support-to-regression-bot` package
- Flake radar / release cockpit features
- Multi-agent code edit loops
- Shipping a hard dependency on any commercial AI API

## Approach decision

| Option | Verdict |
|---|---|
| A. Local rules only | Good, but weaker MaintainX/CodeHire “AI tooling” signal |
| **B. Local default + optional LLM plugin** | **Chosen** |
| C. LLM-first | Rejected for CI/privacy/determinism |

**Architecture pattern:** Strategy interface + resolve (`local` | `llm` | `auto`) + fallback.

```text
Input → Normalize (DraftInput) → Planner (always local base plan)
      → DraftProvider.enhance (local | llm)
      → Generator + Review → files + summary
```

## CLI

```bash
atc draft --from <candidate.json> [--output-dir dir]
atc draft --story <story.md> ...
atc draft --input <file> ...
  --provider local|llm|auto     # default: local
  --base-url <url>
  --model <name>
  --timeout-ms <n>
```

Env (llm/auto only):

- `ATC_LLM_API_KEY` or `OPENAI_API_KEY`
- `ATC_LLM_BASE_URL` (default OpenAI-compatible endpoint)
- `ATC_LLM_MODEL`

Input priority if multiple flags: `--from` > `--story` > `--input` (warn on stderr).

## Module layout

```text
ai-test-copilot/
  src/
    domain.ts
    input.ts
    planner.ts
    providers/types.ts
    providers/local.ts
    providers/llm.ts
    providers/resolve.ts
    generator.ts
    review.ts
    reporters.ts
    cli.ts
  examples/
  tests/
  sample-output/
  docs/plans/
```

## Data model (core)

- `RegressionCandidateInput` — compatible with s2r `regression-candidate.json`
- `DraftInput` — normalized intermediate
- `PlannedAction` — kind, description, suggested code, confidence, reviewNotes
- `DraftPlan` — actions, assertions, fixtures, selectorStrategy, stabilityNotes, provider metadata
- `DraftResult` / `DraftSummary` — outputs for files and stdout

`DraftProvider`:

```ts
interface DraftProvider {
  readonly name: "local" | "llm";
  enhance(input: DraftInput, basePlan: DraftPlan): Promise<DraftPlan>;
}
```

## Outputs

| File | Purpose |
|---|---|
| `draft.spec.ts` | Reviewable Playwright draft |
| `draft-plan.json` | Plan + providerUsed + fallback |
| `review-checklist.md` | Human-required review items |
| `fixtures.suggested.ts` | Helper stubs (login/seed) |

Stdout: compact JSON summary.

## Error handling

- Missing all inputs → exit 1
- Malformed JSON → exit 1
- Partial candidate → degrade with defaults when safe
- Non-`product_bug` category → warn, still draft
- `--provider llm` without key → exit 1
- `--provider auto` without key → local, no error
- LLM failure/timeout/bad JSON → fallback local, `fallback: true`
- Unwritable output dir → exit 1

## Testing

- Unit tests with `node:test` + `tsx`, no network
- Mock `fetch` for LLM success and failure/fallback
- `npm run sample` uses local provider only

## Privacy

- Default path never uploads data
- LLM path sends structured `DraftInput` + base plan only
- Docs: run s2r redaction before `--from` when source is customer tickets
- Generated code sanitizes quotes/HTML from free text

## Success criteria

1. `npm run check` green offline
2. `npm run sample` produces all four artifacts from s2r-shaped JSON
3. Documented pipeline: `s2r analyze` → `atc draft --from ...`
4. README states provider modes and privacy clearly

## Validation log

- Engine choice: B (user)
- Architecture: Scheme 1 strategy + fallback (user)
- Modules/CLI/outputs: OK (user)
- Errors/tests/types: OK (user)
