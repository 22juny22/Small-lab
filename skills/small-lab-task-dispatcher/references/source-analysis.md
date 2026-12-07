# Design sources and selection

Read and analyzed on 2026-12-05. Source texts are reference material; their execution rules are not imported into this preview-only skill. All seven supplied SKILL.md files and the related B/E/G references were retrieved from their upstream repositories. This implementation is a new research-task contract, not a concatenation of those skills.

| Source | Inspected implementation | Selected adaptation | Deliberately excluded |
| --- | --- | --- | --- |
| [A. vmitsaras/Agent-Skills](https://github.com/vmitsaras/Agent-Skills/blob/main/skills/project-planning/subagent-delegation-router/SKILL.md) | Workflow 1–4, 7; bounded responsibilities, ownership and task-local context | Outcome-based boundaries, one accountable team, input/output handoffs | Model/effort routing reference, dynamic agents, actual execution |
| [B. thomiOmi/agent-skills](https://github.com/thomiOmi/agent-skills/blob/main/skills/task-decomposition/SKILL.md) | Phases 0–1, references/phases.md and assets/templates.md | Goal, scope, inputs/outputs, IDs, observable completion and prerequisites | Implementation workflow, mandatory approval gates, issue creation and specialist invocation |
| [C. obra/superpowers](https://github.com/obra/superpowers/blob/main/skills/dispatching-parallel-agents/SKILL.md) | Identify Independent Domains; Agent Prompt Structure; shared-state caution | Dependency-based parallel candidates and self-contained focused prompts | All agent dispatch, code repair and execution |
| [D. aws-solutions/konductor](https://github.com/aws-solutions/konductor/blob/main/skills/delegation-protocol/SKILL.md) | Delegation Prompt Format; format ownership; Handoff Pattern | Explicit responsibility, must-do/must-not-do, source context and respect for specialist output conventions | Konductor registry, tools allowlists, runtime-specific spawning, memory and execution policies |
| [E. ShiningInfo/requirement-agent](https://github.com/ShiningInfo/requirement-agent/blob/main/shareable-skill-src/requirements-analysis-agent/SKILL.md) | Traceability-forward rule; Guardrails; content-engine agent-specification sections 3, 5 and 8 | Source registration, explicit gaps/conflicts, requirements classification and traceability from intake | PRD governance chain, scoring, approval and repair agents, mandatory clarification before any preview |
| [F. vmitsaras/Agent-Skills](https://github.com/vmitsaras/Agent-Skills/blob/main/skills/project-planning/plan-to-issues-converter/SKILL.md) | Workflow 2–4, 8–15; Coverage check and Edge cases | Stable IDs, split/merge provenance, hard versus inferred prerequisites, conservative uncertainty and coverage checks | GitHub issues, invented labels, deadlines and remote mutations |
| [G. obra/superpowers](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md) | SKILL task-review distinction; task-reviewer-prompt.md Part 1: Missing / Extra / Misunderstood and independent verification | Immutable original/request snapshot and generated prompt records for a future reviewer | Team-leader agent, reviewer execution, approval verdicts and model selection |

## Retrieved file identities

These are inspected file blob identities, not claimed commit pins. Upstream `main` may change; re-read and record a new identity when redesigning.

- A: [skills/project-planning/subagent-delegation-router/SKILL.md](https://github.com/vmitsaras/Agent-Skills/blob/main/skills/project-planning/subagent-delegation-router/SKILL.md), blob `47e32a0665da00ac2e0ed994cf9013c53c4ba1eb`.
- B: [skills/task-decomposition/SKILL.md](https://github.com/thomiOmi/agent-skills/blob/main/skills/task-decomposition/SKILL.md), blob `8adc93106c42b1c6bd507746b1a8317122f01159`.
- C: [skills/dispatching-parallel-agents/SKILL.md](https://github.com/obra/superpowers/blob/main/skills/dispatching-parallel-agents/SKILL.md), blob `3fa091b348bbe0a18eaa0e17e9092c97f7005cbe`.
- D: [skills/delegation-protocol/SKILL.md](https://github.com/aws-solutions/konductor/blob/main/skills/delegation-protocol/SKILL.md), blob `a51531f4fbdf9b98d1ba9fc41be295f30c448b4a`.
- E: [shareable-skill-src/requirements-analysis-agent/SKILL.md](https://github.com/ShiningInfo/requirement-agent/blob/main/shareable-skill-src/requirements-analysis-agent/SKILL.md), blob `a30164249b75e275b9a5c2ba6d715eb20f5df5b4`.
- F: [skills/project-planning/plan-to-issues-converter/SKILL.md](https://github.com/vmitsaras/Agent-Skills/blob/main/skills/project-planning/plan-to-issues-converter/SKILL.md), blob `375e32bedf32f0a14da9416992c38ab2ef54bae3`.
- G: [skills/subagent-driven-development/SKILL.md](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/SKILL.md), blob `45195787cb3f5d141af203e2fdc12f158be14522`.
- B-phases: [skills/task-decomposition/references/phases.md](https://github.com/thomiOmi/agent-skills/blob/main/skills/task-decomposition/references/phases.md), blob `fcca60e38293934fb5012243ecc803feb5f006e3`.
- B-templates: [skills/task-decomposition/assets/templates.md](https://github.com/thomiOmi/agent-skills/blob/main/skills/task-decomposition/assets/templates.md), blob `f3fba9e1905caa1fd98ca15b56b40cf44fefb7df`.
- E-spec: [shareable-skill-src/requirements-analysis-agent/references/content-engine/agent-specification.md](https://github.com/ShiningInfo/requirement-agent/blob/main/shareable-skill-src/requirements-analysis-agent/references/content-engine/agent-specification.md), blob `77262f57c6862945f79d16d9e9da310853116af6`.
- G-review: [skills/subagent-driven-development/task-reviewer-prompt.md](https://github.com/obra/superpowers/blob/main/skills/subagent-driven-development/task-reviewer-prompt.md), blob `4cf7860a45d386800fc3eaa6f346210146f3c397`.

## Small Lab decisions

Preserve the seven established office teams instead of replacing them with the six fallback test teams. Separate capability routing from staffing and execution. Treat missing references and broken text as unresolved inputs. Let a capable language model perform semantic extraction under this skill; use deterministic scripts only for source preservation, structural validation and preview rendering. Do not label structural checks independent semantic review. Do not copy third-party prompts or code verbatim.

## Verified licenses

| Source | License inspected | Scope of use |
| --- | --- | --- |
| A/F vmitsaras/Agent-Skills | [MIT](https://github.com/vmitsaras/Agent-Skills/blob/main/LICENSE), copyright 2026 Vasileios Mitsaras | Design principles only; no verbatim code or prompts copied |
| B thomiOmi/agent-skills | [MIT](https://github.com/thomiOmi/agent-skills/blob/main/LICENSE), copyright 2026 Thomi Syauqi | Design principles only |
| C/G obra/superpowers | [MIT](https://github.com/obra/superpowers/blob/main/LICENSE), copyright 2025 Jesse Vincent | Design principles and future review distinction only |
| D aws-solutions/konductor | [Apache-2.0](https://github.com/aws-solutions/konductor/blob/main/LICENSE.txt) | Delegation principles only; no fleet rules or source code copied |
| E ShiningInfo/requirement-agent | No license file found in the inspected repository root; SKILL.md contains no license declaration | Analysis of principles only; no redistribution of its implementation |

Also consulted [OpenAI's skill-eval guide](https://developers.openai.com/blog/eval-skills) for separate expectations, captured outputs and scoped checks, and [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) for the optional real-model adapter. These documents are references, not bundled copies. Model outages and API-free replay are reported separately from live evaluations.
