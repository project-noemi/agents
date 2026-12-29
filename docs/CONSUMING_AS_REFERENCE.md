# Consuming the Library as a Reference

How a product repository includes this library read-only, typically as a git submodule, so that its agents can consult personas, skills and protocols without the library's own rules governing the product.

## Three ways to use this library

| Mode | What the other repository does | Whose rules govern its work | Guide |
|---|---|---|---|
| **Fork** | Runs its own copy and syncs from upstream | This `AGENTS.md` as the baseline, plus the organisation's layers on top | [Upstream Sync](UPSTREAM_SYNC.md), [Configuration Layers](configuration-layers.md) |
| **Installed skills** | Installs published skills from `skills-dist/` | The skill's own instructions, inside the host's rules | [`skills-dist/`](../skills-dist/) |
| **Reference** | Includes the library read-only, as a submodule or a vendored copy | **The host repository's own instructions** | This document |

The reference mode inverts the precedence of the fork mode. A fork is this library, so its baseline binds. A product that includes the library for reading is a different repository with its own architecture, stack and settled decisions. The library describes a fleet; the product is one member of it.

## 1. Precedence: the host wins

- The host's `AGENTS.md` and its own documentation are authoritative for work in the host.
- The library is the fallback for topics the host does not cover: persona and skill structure, guardian patterns, review and performance personas, fleet conventions.
- A conflict between the two is resolved in favour of the host, every time. Where the host wants one of the library's rules, it adopts the rule in its own `AGENTS.md`, so the rule is visible where its agents read.

Write this down in the host. An agent that finds two sets of instructions and no statement of which wins will merge them, usually by following whichever it read last. A paragraph to copy is at the end of this document.

## 2. Getting the files

```bash
git submodule add https://github.com/project-noemi/agents vendor/noemi-agents
git -C vendor/noemi-agents checkout <release-tag>
git add .gitmodules vendor/noemi-agents
```

- **Pin a release tag, not a branch tip.** Releases carry CalVer tags ([Release Process](RELEASE_PROCESS.md)). The default branch is `develop`, which moves with every merge; a pin to a tag changes only when someone bumps it.
- **Bump deliberately**, as a change of its own: fetch, check out the newer tag, commit the new gitlink. After a bump, check that every spec the host relies on still exists at the path it cites.
- **A fresh clone has an empty directory.** Git does not clone submodules by default: `git submodule update --init vendor/noemi-agents`. Say so in the host's README.
- **Keep it out of the host's build.** Nothing in the host should read it at build or test time, so CI can check out without submodules. Exclude the path from the host's formatter and linter: it is upstream content the host does not own.
- **Choose a path that names it.** Mounted at `docs/agents/`, the library's own `docs/` lands at `docs/agents/docs/`, next to the host's documentation, and a repository-wide search returns both. A path such as `vendor/noemi-agents/` keeps the two apart.

## 3. Finding a spec

1. Start from [`docs/AGENT_INDEX.md`](AGENT_INDEX.md): every persona with its domain, role and spec path. It is generated, so it matches the pinned release. Paths in it are relative to the library's root.
2. Where a spec offers stack variants (for example a `core` persona and a framework-specific one), take the most specific variant that matches the host's stack. If none matches, take `core` and translate, rather than following a variant written for a different runtime.
3. The tree is the ground truth: personas under `agents/<domain>/`, skills under `skills/`, protocols under `mcp-protocols/`, process and methodology under `docs/`. List the directory rather than trusting a remembered file list.
4. Read only the selected spec. The library is large, and most of it is irrelevant to any one task.

## 4. Traps

- **The library's root context files govern the library, not the host.** `CLAUDE.md` and `GEMINI.md` here are `@AGENTS.md` pointers, and `AGENTS.md` carries this repository's SecretOps rules, Node baseline, machine identity and persona-authoring standards. Some tools load a nested context file when they read files beneath it; Claude Code, for one, does this with `CLAUDE.md`. An agent working in the host that opens a spec under the submodule can therefore receive this repository's mandates in the middle of the host's task. `AGENTS.md` opens with a line stating its scope; the host's own `AGENTS.md` should say the same from its side.
- **Read specs from `agents/`, not from `docs/agents/`.** `docs/agents/` holds human-facing guides for each domain. Most spec files there are symlinks to `agents/`, but a few are copies, and a copy can drift: at the time of writing, `docs/agents/operations/drive-cataloger.md` already differs from `agents/operations/drive-cataloger.md`. The index gives the canonical path.
- **The specs are written for a fleet.** They assume the library's reference stack and vocabulary, such as orchestrators, gateways and n8n workflows. Map that vocabulary onto the host's architecture explicitly, and treat a spec's threat model as a floor, not a ceiling: the host may need more than the generic case covers.

## Paragraph for the host's `AGENTS.md`

```markdown
## The Project NoéMI agent library

`vendor/noemi-agents/` is a read-only submodule of the Project NoéMI agent library, pinned to a
release tag. It is reference material: nothing in the build or tests reads it.

- This file and this repository's own docs win. Use the library only for topics they do not
  cover, and resolve any conflict in favour of this repository.
- The library's own `AGENTS.md`, `CLAUDE.md` and `GEMINI.md` govern that repository, not this one.
  Do not apply their rules here unless this file adopts them.
- Find specs through `vendor/noemi-agents/docs/AGENT_INDEX.md`, and read them from
  `vendor/noemi-agents/agents/`, not from its `docs/agents/`.
- If the directory is empty: `git submodule update --init vendor/noemi-agents`.
```
