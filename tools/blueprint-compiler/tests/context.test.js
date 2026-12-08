import assert from "node:assert/strict";
import test from "node:test";
import { parseBlueprint } from "../src/parse.js";
import { buildAgentContext } from "../src/providers/context.js";

const persona = [
  "# Sentinel — Agent",
  "",
  "## Role",
  "Keep structure sound.",
  "Review diffs for drift.",
  "",
  "## Rules & Constraints",
  "Never commit failing tests.",
  "",
  "### Escalation",
  "Ask a human before touching CI.",
  "",
  "### Refusal Criteria",
  "1. Will not override safety checks.",
  "",
  "## Boundaries",
  "Never: push to main.",
  "",
  "### Data Handling",
  "Never: log a credential.",
  "",
  "## Tone",
  "Plain.",
].join("\n");

const context = () => buildAgentContext(parseBlueprint(persona, { source: { kind: "file", ref: "test.md" } }));

test("context carries the full Role, not only its first line", () => {
  assert.match(context(), /Role: Keep structure sound\.\nReview diffs for drift\./);
});

test("context carries every Rules & Constraints subsection, not only Refusal Criteria", () => {
  const text = context();
  assert.match(text, /Rules & Constraints: Never commit failing tests\./);
  assert.match(text, /Escalation: Ask a human before touching CI\./);
  assert.match(text, /Refusal Criteria: 1\. Will not override safety checks\./);
});

test("context carries Boundaries and its subsections", () => {
  const text = context();
  assert.match(text, /Boundaries: Never: push to main\./);
  assert.match(text, /Data Handling: Never: log a credential\./);
});

test("context leaves out empty sections instead of emitting bare labels", () => {
  const ir = parseBlueprint("# Empty — Agent\n\n## Role\nOnly a role.\n\n## Boundaries\n\n", {
    source: { kind: "file", ref: "test.md" },
  });
  const text = buildAgentContext(ir);
  assert.doesNotMatch(text, /Boundaries:/);
  assert.doesNotMatch(text, /Rules & Constraints:/);
});
