# Pipeline: support-to-regression-bot → AI Test Copilot

These tools stay independent and share a **file contract** only.
`support-to-regression-bot` (s2r) produces a regression candidate;
`ai-test-copilot` (atc) turns that candidate into a stronger Playwright draft.

## Flow

```text
customer ticket
    │
    ▼
s2r analyze  ──►  redacted bug report
                  regression-candidate.json
                  playwright skeleton (optional)
    │
    ▼
atc draft --from regression-candidate.json
    │
    ▼
draft.spec.ts
draft-plan.json
fixtures.suggested.ts
review-checklist.md
    │
    ▼
human review + wire fixtures into real Playwright project
```

## Commands

```bash
# 1) Triage + redact + candidate (in support-to-regression-bot)
npx support-to-regression-bot analyze \
  --input ticket.md \
  --output-dir s2r-out

# 2) Draft a reviewable Playwright candidate (this repo)
npx ai-test-copilot draft \
  --from s2r-out/regression-candidate.json \
  --output-dir draft-out \
  --provider local
```

Offline CI demo for this repo alone:

```bash
npm run sample
```

## Contract fields used from s2r

`atc` reads a JSON object shaped like:

| Field | Use |
|---|---|
| `testTitle` | Draft title |
| `steps` | Planned Playwright actions |
| `assertions` | Planned expects |
| `tags` / `priority` | Metadata on the draft |
| `preconditions` | Comments in the generated test |
| `category` / `severity` / `confidence` | Warnings + tags |
| `affectedArea` | Entry URL + fixture suggestions (inferred if missing) |

Missing fields degrade safely (defaults / inference). Non-`product_bug` categories still draft, with a warning.

## Privacy

1. Prefer s2r redaction before feeding tickets into any pipeline.
2. Keep `--provider local` for offline demos and sensitive data.
3. Only use `llm` / `auto` when you accept sending structured draft input + base plan to an OpenAI-compatible endpoint.
4. Treat generated code as untrusted until `review-checklist.md` is completed.

## Why not one mega-agent?

Composition keeps each tool small, testable, and portfolio-clear:

- s2r = support triage + redaction + candidate extraction
- atc = test drafting infrastructure (providers, fallback, review gates)
- human = selector ownership, fixtures, merge decision
