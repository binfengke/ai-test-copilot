#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Command } from "commander";

import { createDraft } from "./draft.js";
import type { ProviderChoice } from "./domain.js";

interface DraftCliOptions {
  from?: string;
  story?: string;
  input?: string;
  outputDir: string;
  provider: ProviderChoice;
  baseUrl?: string;
  model?: string;
  timeoutMs?: string;
}

export async function runCli(argv = process.argv): Promise<void> {
  const program = new Command();
  program
    .name("ai-test-copilot")
    .description("Draft reviewable Playwright tests from stories or regression candidates.")
    .version("0.1.0");

  program
    .command("draft")
    .description("Create a Playwright draft, plan, fixtures stub, and review checklist.")
    .option("--from <path>", "support-to-regression-bot regression-candidate.json")
    .option("--story <path>", "User story markdown file")
    .option("--input <path>", "Free-text input file")
    .option("--output-dir <dir>", "Directory for generated outputs", "ai-test-copilot-output")
    .option("--provider <name>", "local | llm | auto", "local")
    .option("--base-url <url>", "OpenAI-compatible API base URL")
    .option("--model <name>", "LLM model name")
    .option("--timeout-ms <n>", "LLM timeout in milliseconds", "30000")
    .action(async (options: DraftCliOptions) => {
      const provider = parseProvider(options.provider);
      process.stderr.write(`[atc] loading input (provider=${provider})\n`);
      const summary = (
        await createDraft({
          from: options.from,
          story: options.story,
          input: options.input,
          outputDir: options.outputDir,
          provider,
          baseUrl: options.baseUrl,
          model: options.model,
          timeoutMs: Number(options.timeoutMs ?? 30_000)
        })
      ).summary;

      process.stderr.write(
        `[atc] wrote ${Object.keys(summary.files).length} files to ${summary.outputDir}\n`
      );
      if (summary.fallback) {
        process.stderr.write(`[atc] fallback: ${summary.fallbackReason ?? "local provider"}\n`);
      }
      for (const warning of summary.warnings) {
        process.stderr.write(`[atc] warning: ${warning}\n`);
      }
      process.stderr.write("AI Test Copilot draft complete.\n");
      process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
    });

  await program.parseAsync(argv);
}

function parseProvider(value: string): ProviderChoice {
  if (value === "local" || value === "llm" || value === "auto") return value;
  throw new Error(`Invalid --provider ${value}. Use local | llm | auto.`);
}

const thisFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === thisFile) {
  runCli().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  });
}
