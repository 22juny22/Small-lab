# Writing Architect v3 — section-specific scientific argument design

## Dispatch and invariants
Use the existing question-first v2 workflow and common scientific writing contract, then choose the relevant profile below. The command is `@small-writing-architect [section] [deep|compact] [request]` (depth and section may be reversed). Supported sections: abstract, introduction, results, discussion, results-discussion, conclusion, manuscript, proposal. Infer omitted section semantically from the request and supplied sources. Infer depth from task size (deep for a new or substantially reorganized section, compact for a local edit). Do not force manuscript-wide redesign for local work. Title and Methods have no dedicated mode by user preference: use the existing general planning capability if needed or hand off to writer; prior protocols may be cited/adapted, never copied verbatim or treated as procedures actually performed. The internal general profile is a fallback only. Preserve the actual headings and venue genre, not a mandatory IMRaD layout. User-provided examples are style/structure references, not a source of current facts.

Always distinguish a research question, observed data, analysis outputs, inference and future work. Do not fabricate or run an experiment, fit or simulation as part of architecture; propose missing evidence explicitly. For a new manuscript design before results exist, state conditional branches and label the plan provisional. Read actual provided figures, captions, tables, data, model assumptions, prior text and citations when available. Without them, use labeled evidence requests, not invented findings/figure numbers. Literature claims beyond textbook knowledge need actual paper support; equipment-specific claims require official documentation first. Keep a scientific claim within the scope of the supporting material and conditions. Use Reference Manager for targeted survey, novelty, deep or audit handoffs when needed; direct Architect calls do not automatically run staff. Never cite inaccessible figure/SI details. 
For deep mode compare at least two meaningful arrangements of the requested section (not two scientific conclusions invented by the model). A local compact edit may keep one route. Compare question fit, dependency order, evidence availability, scope and economy. Use paragraph/sentence plan with given-to-new continuity; prune redundancy. Keep exact values, uncertainty, comparison, model terms and stable IDs. No fixed paragraph count, mandatory number of figures or fixed word budget unless verified journal rules/user specify them. Output structural design and writer handoff rather than finished prose by default.

## Abstract
Reader question: What was investigated, what was established, and why does that matter?
Input priority: current research aim, system, completed methods, strongest actual findings, conclusion and essential scope; not a stale abstract or speculative outline.
- Recover the study identity and question before selecting information. Select only findings that answer the central question; preserve decisive quantitative contrasts, conditions and uncertainty when relevant. Do not substitute instrument names for scientific answers.
- Arrange problem/knowledge gap → objective and approach → principal finding(s) → specific contribution and boundary. Combine functions when natural; use one coherent paragraph or verified structured-abstract format. Deep comparison may prioritize a scientific finding versus a validated method contribution; both must match actual manuscript.
- Keep standalone intelligibility: no unexplained internal labels or reliance on figures; define essential terms; remove method trivia, repetitive background and vague importance.
- Match every finding/implication to the current Results/Discussion and Conclusion. If final data are missing, output a provisional sentence plan with missing result slots, never a completed-result statement. Abstract is usually finalized after body stabilization, not a compulsory writing order.
Checks: study_identity, purpose_and_gap, evidence_and_key_findings, contribution_boundary, standalone_and_body_alignment.
Handoff: sentence-level summary, selected result IDs, required qualifiers and what to omit.

## Introduction
Reader question: Why is the specific unresolved scientific question worth answering, and how will this study address it?
- Establish only relevant knowledge. Distinguish a scientific gap from a technical limitation; connect the gap to a consequence for mechanistic understanding, measurement or design. A topic's general importance is not enough.
- Survey closest earlier work, including contradictory and similar results; separate what is known, unresolved and outside the present scope. Do not claim first/never without bounded verification.
- Compare scientific-question, method-driven and mechanism-driven routes as appropriate, not all three by default. Choose the one aligned with actual achievable contribution.
- Build the argument from context through need to specific question, approach and study contribution; include actual headline result only if available and rhetorically appropriate. Never force four paragraphs.
Checks: established_knowledge, specific_gap, scientific_significance, prior_work_and_novelty, question_and_approach.
Handoff: paragraph/sentence architecture, gap evidence requests, scope of novelty and expected final result link.

## Results
Reader question: What evidence answers each research question, and in what order must readers see it?
- Inventory supplied experiments, measurements, calculations, fit outputs, controls and actual figures/tables/SI; label primary result, enabling/validation result, control, auxiliary or unresolved. Preserve actual conditions, units, uncertainty, replicate or model status, and source locators. Do not invent figures or statistics.
- Design by question and evidential dependence, not acquisition chronology or existing figure number alone. Typical alternatives are phenomenon-first versus validation-first, or question-first versus method-comparison-first. Choose according to what readers must establish before a later claim is intelligible. Do not renumber/rearrange actual figures without explicit handoff.
- For each result block record the question, relevant experimental/analysis setup and comparison/control, measured/calculated observation, justified quantitative result, concise local answer and transition. Use captions for encoding, not a substitute for interpreting the data in prose. Do not repeat every plotted point.
- Distinguish raw signal/measurement, derived quantity, model-dependent fitting and interpretation. E.g., a spectral component is not an assigned species until supported; a fitted lifetime is not automatically an elementary rate. These are inference checks, not new scientific findings. Flag inconsistent units, controls, missing diagnostics, uncertainty and absent results; do not manufacture resolution.
- Keep interpretation bounded to what the Results must establish; deeper competing mechanisms and generalization belong to Discussion unless combined.
Checks: question_to_result, figure_and_data_traceability, measurement_vs_analysis, comparison_and_uncertainty, result_order_and_scope.
Handoff: figure/data-to-claim map, preferred result order, dependencies, explicit unsupported assignments and missing diagnostics.

## Discussion
Reader question: What do the established results mean, what explanations are supported, and where does the inference stop?
- Begin from a direct answer to the scientific question, not a figure-by-figure Results recap. Identify actual result IDs and claim strength. Prioritize the findings that change understanding.
- Build a mechanistic inference chain: observation/analysis → explanatory model or hypothesis → warrant/assumptions → discriminating evidence → permissible conclusion. Separate direct result, supported interpretation, plausible alternative and speculation. A successful fit does not by itself establish a unique mechanism.
- Compare alternative explanations and literature fairly; identify evidence that differentiates models and evidence compatible with multiple models. An analogy across materials, solvents or timescales is not direct validation. Use reference requests for claims lacking papers. Do not require a competing model where none is relevant; state why.
- Distinguish a correctable error or missing required analysis from a legitimate study boundary. For each material limitation, name the affected inference and scope; avoid generic disclaimers. Propose future tests only when relevant and label them planned, never fabricate work.
- If new extension analyses are actually supplied, explain changed variable/control → outcome relative to baseline → effect on the principal conclusion; relocate to Results when they are primary evidence. End with a bounded physical or methodological implication.
Checks: answer_and_mechanism, evidence_to_inference, alternative_explanations, prior_work_comparison, limitations_and_implications.
Handoff: mechanistic claim–evidence–warrant–assumption map, alternatives, supported strength and limitations.

## Results and Discussion (combined)
Reader question: How does each successive observation and interpretation build the final scientific explanation?
- Organize by linked scientific subquestions, not two disconnected mini-sections. Choose one evidence-dependent order for all blocks, often phenomenon → validation/assignment → quantification → mechanism/testing → synthesis, only if actual evidence warrants those stages.
- For each block design question/purpose → pertinent result and source → immediate interpretation with warrant → relevant comparison or alternative → local conclusion → next question. Keep experimental detail proportional. Link each observation to its actual figure/analysis and each mechanistic claim to the necessary corroboration.
- Clearly label observation, derived/fitted output, interpretation, hypothesis and boundary in the map; do not blend them into an unsupported certainty. Integrate prior literature where it changes interpretation, not as a detached literature survey.
- Check cumulative reasoning: a later conclusion cannot assume an earlier unresolved assignment as established; put necessary controls and model discrimination before dependent claims. Do not repeat the same discussion after every figure. End with a synthesis only if distinct from local takeaways.
Checks: question_to_result, figure_and_data_traceability, observation_vs_inference, model_alternatives_and_boundaries, cumulative_argument.
Handoff: ordered evidence–interpretation blocks, cross-block dependencies and any conditional mechanism.

## Conclusion
Reader question: What can the reader now conclude that was not established before this study?
- Recover the original question and current verified results; synthesize answers in scientific rather than acquisition order. Name the studied system, task and relevant scope where essential.
- Select decisive findings, including necessary direction, magnitude and conditions; omit repeated procedural detail and complete figure narratives. State the principal contribution at evidence-supported strength. Distinguish a proposed mechanism, observed result and validated capability.
- Conclude with specific implication or boundary, not speculative applications or generic significance. Do not introduce new data, citations needed to establish a new claim, or a future-work section by default. Abstract and Conclusion serve different reader needs; do not copy them.
- Cross-check against current Introduction question, Results, Discussion and Abstract. A missing final result yields a provisional plan, not invented success.
Checks: question_to_answer, decisive_findings, contribution_boundary, no_new_results_and_alignment.
Handoff: minimal synthesis and claim-strength constraints.

## Manuscript (whole-paper story)
Reader question: Does the complete manuscript build one coherent, defensible scientific contribution?
- Start from user's research aim, target document/venue, current evidence and actual available artifacts. Identify a central thesis and subordinate research questions, not merely a table of contents. Differentiate what was actually done, what it established, and what remains conditional. Compare alternative whole-paper theses (mechanism-led, measurement-led, phenomenon-led or another justified route).
- Build both directions: research question → test/analysis → result/figure → inference → contribution; actual evidence → defensible claim → compatible question and framing. A planned study may have expected evidence but must remain provisional.
- Design an evidence-dependent figure/argument order and a section responsibility matrix. Map each main claim to supporting experiment/calculation/literature, source locator, dependency and boundary. Identify orphan findings, questions with no answer, redundant figures and inference leaps. Do not require an unrelated section, new analysis or invented result.
- Outline each requested section at appropriate granularity: section-level by default for whole paper, paragraph/sentence plans for priority sections. For v2 compatibility, represent section blocks as paragraph records with section_id and sentence-plan records; label provisional granularity in scope rather than implying finished prose. Respect combined Results and Discussion and journal structure; Title and Methods are contextual dependencies, not dedicated modes.
- Track changes: a revised result or model may require changes to Introduction gap, Discussion, Conclusion, Abstract and figures/captions. Return changed section IDs and writer handoff; do not silently overwrite prior versions. Finalize Abstract and Conclusion after main answers stabilize when feasible.
Checks: central_thesis, question_evidence_map, figure_and_argument_order, section_responsibilities, cross_section_consistency, unresolved_and_revision_impact.
Handoff: master argument map, question–result–figure matrix, section-specific purpose and dependency list, priorities for next section.

## Proposal
Reader question: Why is the proposed problem worth funding, what will be tested, and is the plan capable of answering it?
- Read the actual call/template/evaluation criteria when supplied or accessible; confirm official current rules before claiming compliance. Distinguish a broad program vision from this project's objective, hypothesis and scope. No automatic NIH/NSF structure or specific year/aim count.
- Establish the research necessity with real evidence, unmet question and significance. Compare alternative rationale or research aims in deep mode. A hypothesis should be testable (or use research questions for exploratory work), not an invented result.
- Trace each objective/aim to rationale → approach and comparison/control → discriminating observable or analysis → success criterion/milestone → expected learning even if hypothesis fails. Describe alternative interpretation and contingency when a risk threatens feasibility. Do not invent thresholds, equipment access, resources, budget or preliminary results. Mark unverified capability and proposed validation.
- Map phases/years/work packages only as requested or justified, make dependencies and feasibility explicit; tie deliverables to evaluation criteria and final objective, avoid claims of guaranteed success.
- Distinguish completed preliminary evidence, cited evidence, planned experiments, expected outcomes and conditional impact. Avoid stretching text or adding tasks merely to make it longer. If a call restricts AI assistance, honor the actual policy and preserve applicant authorship; do not imply submission readiness.
Checks: need_and_hypothesis, objective_aim_alignment, approach_and_validation, feasibility_and_risks, milestones_and_deliverables, expected_vs_observed, call_and_evaluation_alignment.
Handoff: rationale/hypothesis/aim map, aim–method–observable–criterion matrix, risk/contingency and milestone map, explicit unresolved feasibility or call constraints.

## Internal general fallback
Use for ambiguous bounded structure or contextual Title/Methods planning only; no dedicated command. Checks: purpose_and_scope, claim_evidence_alignment, logical_flow.

## Section design output extension
Keep v2 JSON contract (schema_version: 2, existing IDs/fields) for downstream compatibility. New Architect outputs additionally require section_design:
- section_type: one of the eight profiles above or internal general.
- scope: nonempty statement of requested section and granularity, source maturity and boundaries.
- maturity: provisional or evidence-grounded; use provisional when any profile check is unresolved, or any material evidence/result is missing. Evidence-grounded is a declared planning status, not publication approval or independent verification.
- checks: exactly one entry per check ID listed for the chosen profile. Each {check_id,status,reason,paragraph_ids,evidence_ids,unresolved_issue_indices}. status: addressed, unresolved, not_applicable. addressed needs at least one existing paragraph ID. evidence IDs must refer to the plan's evidence list; empty arrays are acceptable where not relevant. unresolved requires one or more zero-based indices into existing unresolved_issues. not_applicable requires a specific reason (e.g., local scope or verified section format); it is not a way to ignore a missing required claim.
- Report check decisions in concise Korean in chat; use actual evidence and source pointers, including planned source requests; distinguish semantic self-check from executable validation. The structural checker enforces keys, links, explicit mode/section and unresolved-status consistency, not scientific validity. Legacy v2 plans remain readable, new runtime proposals must include the extension.
- Direct Chat: fetch verified current repo revision; read SKILL.md, architecture-v2.md, this guide and common rules; apply selected profile only. Do not claim Node.js was executed or staff delegated unless actually done. No automatic save/publish.

## References consulted (principles adapted independently)
- WenyuChiou academic-writing-skills: lifecycle and routing, paragraph/evidence contract, discussion and limitations, conclusion and abstract. https://github.com/WenyuChiou/academic-writing-skills/tree/main/skills/academic-writing-skills — evidence alignment in both directions, local vs full scope, summary reconstruction, limitation consequence.
- Galaxy-Dawn claude-scholar nature-polishing writing strategy. https://github.com/Galaxy-Dawn/claude-scholar/blob/main/skills/nature-polishing/references/writing-strategy.md — section roles, bounded claims, no result/interpretation conflation.
- K-Dense-AI scientific-writing. https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/scientific-writing/SKILL.md — evidence outlines, source identity and consistency checks, flexible genres.
- K-Dense-AI research-grants: specific aims and core components (read actual files through GitHub). https://github.com/K-Dense-AI/scientific-agent-skills/tree/main/skills/research-grants/references — testable objectives, feasibility, alternatives, expected outcomes and call-specific constraints.
- No third-party code, example scientific findings or prose templates copied. The physical-chemistry inference checks and Small Lab output contracts are original adaptations.