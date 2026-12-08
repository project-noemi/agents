/**
 * Shared utility for building agent context from a Blueprint IR.
 * All providers send this as the system context, so every rule the persona
 * states must reach the runtime here. REQUIREMENTS.md: "The runtime must
 * honor them, not strip them."
 *
 * Carried in full: Role, Rules & Constraints (its own text and every ###
 * subsection, Refusal Criteria included), and Boundaries (its own text and
 * every ### subsection). Empty text is left out.
 *
 * @param {import("../ir.js").BlueprintIR} ir
 * @returns {string}
 */
export function buildAgentContext(ir) {
  const sections = ir.sections;
  const role = (sections.Role ?? "").trim();

  const parts = [
    `You are compiling and running the NoéMI persona "${ir.title}".`,
    `Role: ${role}`,
    `Skills: ${ir.skills.join(", ") || "(none)"}`,
  ];

  for (const heading of ["Rules & Constraints", "Boundaries"]) {
    pushText(parts, heading, sections[heading]);
    const subsections = sections[`${heading}:subsections`];
    if (subsections && typeof subsections === "object") {
      for (const [name, text] of Object.entries(subsections)) {
        pushText(parts, name, text);
      }
    }
  }

  return parts.join("\n");
}

function pushText(parts, label, text) {
  const body = typeof text === "string" ? text.trim() : "";
  if (body) {
    parts.push(`${label}: ${body}`);
  }
}
