import { REQUIRED_HEADINGS } from "./ir.js";

/**
 * The text of the Refusal Criteria subsection under Rules & Constraints, or
 * "" when it is absent. A heading with nothing under it yields "": the
 * runtime (providers/context.js) drops an empty refusal, so an empty
 * subsection must fail validation exactly like a missing one.
 */
function refusalText(sections) {
  const subsections = sections["Rules & Constraints:subsections"];
  if (subsections && Object.hasOwn(subsections, "Refusal Criteria")) {
    return String(subsections["Refusal Criteria"] ?? "").trim();
  }
  // An IR built without the parser may keep the H3 inside the Rules body.
  // Take the text from the heading to the next heading or the end.
  const rules = sections["Rules & Constraints"] ?? "";
  const match = rules.match(/^###\s+Refusal Criteria\s*$([\s\S]*?)(?=^#{1,3}\s|(?![\s\S]))/im);
  return match ? match[1].trim() : "";
}

/**
 * @param {import("./ir.js").BlueprintIR} ir
 * @returns {import("./ir.js").CompileError[]}
 */
export function validateBlueprint(ir) {
  const errors = [];

  for (const heading of REQUIRED_HEADINGS) {
    const body = ir.sections[heading];
    const subsections = ir.sections[`${heading}:subsections`];
    const hasContent = (body && body.trim()) || (subsections && Object.keys(subsections).length > 0);
    if (!hasContent) {
      errors.push({
        code: "MISSING_HEADING",
        message: `Required heading "${heading}" is missing or empty.`,
        path: heading,
      });
    }
  }

  if (!refusalText(ir.sections)) {
    errors.push({
      code: "MISSING_REFUSAL",
      message: 'Required subsection "Refusal Criteria" is missing or empty under Rules & Constraints.',
      path: "Refusal Criteria",
    });
  }

  if (!ir.title) {
    errors.push({
      code: "PARSE",
      message: "Blueprint is missing an H1 title.",
    });
  }

  return errors;
}
