import { readFile } from "node:fs/promises";

import type {
  DraftInput,
  IssueCategory,
  LoadDraftOptions,
  Priority,
  RegressionCandidateInput
} from "./domain.js";

export async function loadDraftInput(options: LoadDraftOptions): Promise<DraftInput> {
  const selected = selectSource(options);
  if (selected.kind === "from") {
    const raw = await readFile(selected.path, "utf8");
    return fromCandidate(JSON.parse(raw) as RegressionCandidateInput, selected.path);
  }
  if (selected.kind === "story") {
    const raw = await readFile(selected.path, "utf8");
    return fromStory(raw, selected.path);
  }
  const raw = await readFile(selected.path, "utf8");
  return fromFreeText(raw, selected.path);
}

function selectSource(options: LoadDraftOptions): { kind: "from" | "story" | "input"; path: string } {
  const present = [options.from && "from", options.story && "story", options.input && "input"].filter(
    Boolean
  ) as string[];
  if (present.length === 0) {
    throw new Error("Provide one of --from, --story, or --input.");
  }
  if (present.length > 1) {
    process.stderr.write(
      `Warning: multiple inputs provided; using priority --from > --story > --input (selected: ${present.includes("from") ? "from" : present.includes("story") ? "story" : "input"}).\n`
    );
  }
  if (options.from) return { kind: "from", path: options.from };
  if (options.story) return { kind: "story", path: options.story };
  return { kind: "input", path: options.input as string };
}

function fromCandidate(candidate: RegressionCandidateInput, sourcePath: string): DraftInput {
  if (!candidate || typeof candidate !== "object") {
    throw new Error("Invalid regression candidate JSON.");
  }
  const title = clean(candidate.testTitle || "Untitled draft");
  const steps = Array.isArray(candidate.steps) ? candidate.steps.map(clean).filter(Boolean) : [];
  const assertions = Array.isArray(candidate.assertions)
    ? candidate.assertions.map(clean).filter(Boolean)
    : [];
  const body = [title, ...steps, ...assertions].join("\n");
  const affectedArea = candidate.affectedArea || inferAffectedArea(body);
  return {
    kind: "regression_candidate",
    sourcePath,
    title,
    priority: normalizePriority(candidate.priority),
    tags: uniqueTags(candidate.tags, affectedArea, candidate.category),
    preconditions: candidate.preconditions?.map(clean).filter(Boolean) ?? [],
    steps: steps.length ? steps : ["Recreate the reported workflow."],
    assertions: assertions.length ? assertions : ["The workflow completes without the reported failure."],
    category: candidate.category,
    confidence: candidate.confidence,
    severity: candidate.severity,
    expected: candidate.expected,
    actual: candidate.actual,
    environment: candidate.environment,
    affectedArea
  };
}

function fromStory(text: string, sourcePath: string): DraftInput {
  const lines = text.split(/\r?\n/).map((line) => line.trim());
  const title =
    clean(lines.find((line) => /^#\s+/.test(line))?.replace(/^#\s+/, "") ?? "") ||
    firstMeaningful(lines) ||
    "Untitled user story";
  const steps = extractSectionList(lines, ["steps", "step"]) || extractNumbered(lines);
  const assertions =
    extractSectionList(lines, ["acceptance criteria", "expected", "acceptance"]) ||
    extractBullets(lines).slice(0, 4);
  const affectedArea = inferAffectedArea([title, ...steps, ...assertions].join("\n"));
  return {
    kind: "user_story",
    sourcePath,
    title,
    priority: "P2",
    tags: uniqueTags(["@story"], affectedArea),
    preconditions: ["Use a seeded test account."],
    steps: steps.length ? steps : ["Walk through the user story happy path."],
    assertions: assertions.length ? assertions : ["Acceptance criteria are met."],
    affectedArea,
    rawNotes: text
  };
}

function fromFreeText(text: string, sourcePath: string): DraftInput {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const title = clean(lines[0] ?? "Untitled free text");
  const steps = extractNumbered(lines);
  const affectedArea = inferAffectedArea(text);
  return {
    kind: "free_text",
    sourcePath,
    title,
    priority: "P2",
    tags: uniqueTags(["@free_text"], affectedArea),
    preconditions: ["Use a seeded test account."],
    steps: steps.length ? steps : ["Recreate the described workflow."],
    assertions: ["The workflow completes without the reported failure."],
    affectedArea,
    rawNotes: text
  };
}

export function inferAffectedArea(text: string): string {
  const lower = text.toLowerCase();
  if (hasAny(lower, ["checkout", "payment", "cart", "coupon", "order", "pay now"])) return "checkout";
  if (hasAny(lower, ["login", "password", "sign in", "auth", "forgot"])) return "auth";
  if (hasAny(lower, ["report", "export", "dashboard"])) return "reports";
  return "workflow";
}

function extractSectionList(lines: string[], headers: string[]): string[] {
  const items: string[] = [];
  let inSection = false;
  for (const line of lines) {
    if (/^#{1,3}\s+/.test(line) || /^[A-Za-z].*:$/.test(line)) {
      const heading = line.replace(/^#{1,3}\s+/, "").replace(/:$/, "").trim().toLowerCase();
      inSection = headers.some((header) => heading.includes(header));
      continue;
    }
    if (!inSection) continue;
    if (/^[-*]\s+/.test(line)) items.push(clean(line.replace(/^[-*]\s+/, "")));
    else if (/^\d+[\).]\s+/.test(line)) items.push(clean(line.replace(/^\d+[\).]\s+/, "")));
  }
  return items.filter(Boolean);
}

function extractNumbered(lines: string[]): string[] {
  return lines
    .filter((line) => /^\d+[\).]\s+/.test(line))
    .map((line) => clean(line.replace(/^\d+[\).]\s+/, "")));
}

function extractBullets(lines: string[]): string[] {
  return lines
    .filter((line) => /^[-*]\s+/.test(line))
    .map((line) => clean(line.replace(/^[-*]\s+/, "")));
}

function uniqueTags(tags: string[] | undefined, area: string, category?: IssueCategory): string[] {
  const base = [...(tags ?? []), "@draft", `@${area}`];
  if (category) base.push(`@${category}`);
  return [...new Set(base.map(clean).filter(Boolean))];
}

function normalizePriority(value?: Priority): Priority {
  if (value === "P0" || value === "P1" || value === "P2" || value === "P3") return value;
  return "P2";
}

function firstMeaningful(lines: string[]): string {
  return lines.find((line) => line && !line.startsWith("#")) ?? "";
}

function clean(value: string): string {
  return value.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

function hasAny(text: string, keywords: string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}
