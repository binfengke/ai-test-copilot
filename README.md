# AI Test Copilot

[![ci](https://github.com/binfengke/ai-test-copilot/actions/workflows/ci.yml/badge.svg)](https://github.com/binfengke/ai-test-copilot/actions/workflows/ci.yml)

Local-first Playwright **test drafting** for SDET/QA workflows.

AI Test Copilot turns a user story or a `support-to-regression-bot` regression candidate into:

- a reviewable Playwright draft (`draft.spec.ts`)
- an explicit action plan (`draft-plan.json`)
- fixture suggestions (`fixtures.suggested.ts`)
- a human review checklist (`review-checklist.md`)

**Default engine is local rules (offline, deterministic).**  
Optional OpenAI-compatible LLM enhancement is available with automatic fallback to local.

## Why this exists

Hiring signals increasingly ask for AI-assisted test authoring **with engineering judgment**.

This project demonstrates:

- a provider strategy (`local` | `llm` | `auto`)
- review gates instead of blind generation
- composition with support triage tools (not a black-box mega-agent)

## Quick start

```bash
npm install
npm run check
npm run sample
```

Sample output:

```text
sample-output/
  draft.spec.ts
  draft-plan.json
  review-checklist.md
  fixtures.suggested.ts
```

## CLI

```bash
npx ai-test-copilot draft --from examples/regression-candidate.json --output-dir out
npx atc draft --story examples/user-story.md --output-dir out
npx atc draft --input path/to/notes.md --output-dir out
```

Options:

| Flag | Default | Meaning |
|---|---|---|
| `--from` | — | s2r `regression-candidate.json` |
| `--story` | — | user story markdown |
| `--input` | — | free-text file |
| `--output-dir` | `ai-test-copilot-output` | output directory |
| `--provider` | `local` | `local` \| `llm` \| `auto` |
| `--base-url` | OpenAI-compatible default | LLM base URL |
| `--model` | `gpt-4o-mini` (llm path) | model name |
| `--timeout-ms` | `30000` | LLM timeout |

If multiple inputs are provided, priority is `--from` > `--story` > `--input`.

## Provider modes

| Mode | Behavior |
|---|---|
| `local` | Rules-only. No network. Recommended for CI demos. |
| `llm` | Requires API key. On runtime failure, falls back to local. Missing key fails fast. |
| `auto` | Uses LLM when a key is present; otherwise local. Runtime LLM failure → local fallback. |

Environment variables (llm/auto only):

- `ATC_LLM_API_KEY` or `OPENAI_API_KEY`
- `ATC_LLM_BASE_URL`
- `ATC_LLM_MODEL`

## Pipeline with support-to-regression-bot

```bash
# 1) triage + redact + candidate
npx support-to-regression-bot analyze \
  --input ticket.md \
  --output-dir s2r-out

# 2) draft a stronger Playwright candidate
npx ai-test-copilot draft \
  --from s2r-out/regression-candidate.json \
  --output-dir draft-out \
  --provider local
```

These tools stay independent and share a file contract only.  
Longer walkthrough: [`docs/pipeline-with-s2r.md`](docs/pipeline-with-s2r.md).

## Privacy

- Default `local` path never uploads data.
- `llm`/`auto` send structured draft input + base plan only.
- Prefer running s2r redaction before `--from` when the source is a customer ticket.
- Treat generated code as untrusted until the review checklist is completed.

## What it does not do

- Run Playwright against your app
- Guarantee production-ready selectors
- Replace human review or domain fixtures
- Embed support-to-regression-bot as a module

## Portfolio signal

Useful for conversations about:

- AI-assisted test authoring infrastructure
- quality platform thinking (providers, fallback, review gates)
- CI-safe tooling design

## License

MIT
