# Stage-specific evaluation rubric

Use the criterion IDs exactly as defined in pipeline.mjs. For each check, report status pass/fail/unverified/not_applicable and a concise rationale citing exact paragraph, sentence, argument, evidence or requirement IDs and excerpts from the reviewed artifact. "Good writing" is not sufficient evidence. Scope an N/A to an actually irrelevant criterion (e.g., no translation in an architecture-only direct evaluation). Scientific support must not pass if material evidence is unavailable. At architecture gate assess the defensible scope and explicit evidence plan, not full-text confirmation of every future sentence; unresolved novelty or central premise is material. Later gates must preserve these boundaries; final gate requires claim-level support.

| Gate | Criterion | What to test |
|---|---|---|
| 5 | intent | Exact requirements, document purpose, research scope |
| 5 | central_question | One scientifically meaningful, answerable question |
| 5 | logic | Each paragraph/sentence advances question; no circularity, missing warrant or duplicated role |
| 5 | novelty | Closest predecessors and counterexamples; bounded claim based on actual search |
| 5 | significance | Concrete scientific consequence rather than generic importance |
| 5 | evidence_scope | Claims within supplied evidence; gaps explicitly scoped, material premises supported |
| 5 | plan_usability | Stable IDs, sentence roles, evidence needs and writer handoff |
| 7 | intent | User constraints and document type retained |
| 7 | plan_fidelity | Approved architecture and claim strength preserved |
| 7 | logic | No unsupported causal steps or new scientific conclusions |
| 7 | information_flow | Given-to-new flow, subject continuity, meaningful transitions |
| 7 | conciseness | No repeated claims, filler or redundant background |
| 7 | specificity | Concrete scientific subject, action, condition and result |
| 7 | reader_engagement | Clear research question and tension without hype |
| 7 | style_fidelity | Explicit approved Korean style; observed/proposed rules not treated as approved |
| 7 | scientific_fidelity | Values, units, uncertainty, limitations and evidence boundaries preserved |
| 7 | translation_readiness | Unambiguous actor/action, terms and relations |
| 9 | intent | Scope and requirements remain intact |
| 9 | translation_fidelity | Compare Korean/English claim-by-claim, including negation, modality and conditions |
| 9 | information_flow | Topic/stress, given-to-new, paragraph continuity |
| 9 | conciseness | Direct verbs and no new redundancy |
| 9 | academic_english | Tense, voice, parallelism, modifiers, precision and grammar per style guide |
| 9 | terminology | Stable chemical, physical and instrument terminology |
| 9 | style_fidelity | Approved English preferences and verified mandatory rules if applicable |
| 9 | scientific_fidelity | No strengthened or altered claims, values or scope |
| 11 | intent | Exact final artifact covers all original material requirements |
| 11 | logic | Claim chain still coherent after citations |
| 11 | novelty | Survey/novelty claims still defensible after deep audit |
| 11 | scientific_fidelity | Original data, numerical values, units, significant figures, conditions, planned/observed, uncertainty and mechanisms retained |
| 11 | evidence_sufficiency | Each material non-textbook claim supported at correct scope; counterevidence and access limits addressed |
| 11 | citation_accuracy | Exact claim mapping, source locations, bibliographic identity and citation placement |
| 11 | translation_fidelity | Final English matches approved Korean plus authorized citation-only changes |
| 11 | terminology | Consistent defined terms, units and notation |
| 11 | academic_english | Full final text: grammar, tense, voice, precise verbs, conciseness, information flow, parallelism, modifiers, spelling and punctuation; compare approved style without cosmetic churn |
| 11 | journal_compliance | If target specified, verify applicable mandatory rules against official instructions; cite URL, checked date and scope; otherwise N/A with reason; inaccessible required rules unverified |
| 11 | final_artifact | Actual complete English draft with verified citation mapping; no missing section or unresolved material issue |

Causal origin: 1 missing landscape, 2 initial logic choice, 3 inadequate novelty search or miscomparison, 4 defective revised architecture, 6 Korean realization, 8 translation, 10 deep source matching. Cite specific prior artifact to justify origin. Multiple causal problems must remain separate. Critical = scientific/data integrity or invalid central claim; Major = substantive missing logic/evidence/requirement; Minor = actionable localized issue; Suggestion = optional improvement, not a gate blocker. Any actionable issue requires revision or blocked. Do not inflate severity or force cosmetic rewrites. If access or authority prevents a safe fix, block with specific reason. 

## Writer v2 operational checks (existing criterion IDs)

For gate 7, use the Korean guide: under conciseness flag only unnecessary nominalization, filler, duplicate meaning and redundant modifiers; under information_flow check subject/predicate and actual given-to-new transitions; under translation_readiness check unambiguous actor/action, referents, comparison and conditions. For gate 9, under academic_english and conciseness explicitly apply shared §§3.2–3.8 (unnecessary nominalization, weak verb–noun combinations, tense/voice, dangling modifiers, mechanics, parallelism and precise wording); under information_flow apply §3.9; under scientific_fidelity and translation_fidelity preserve claim strength, qualifiers, source attribution and scientific meaning. Keep necessary technical nouns and approved style; do not force a stronger verb, shorter sentence or cosmetic rewrite. Candidate observed/proposed style is not an approved constraint. Use only the declared criterion IDs and stage modes. Final gate also checks academic_english and journal_compliance.

For final issues, route language-only defects to step 8 (or step 6 for a causal Korean-source defect), source/citation defects to step 10 or the actual earlier reference step, argument defects to the actual architect step. Official journal formatting defects go to the stage that introduced the defect (typically 8 for manuscript text or 10 for citations); no unsupported scientific revision. Missing official rules are unverified and may block. Standalone final review has no invented pipeline receipt/step; name responsible role instead.

When style matching was requested, gate 7/9 style_fidelity must compare the actual inspected style reference, task-scoped extracted rules and completed prose (writer_workflow). Check applicability, not mere metadata or a style-only report; no new findings copied from style examples. Missing requested style evidence is unresolved; no pass for style-only artifact. No persistent approval needed for a one-time match.


## Manuscript checklist crosswalk (existing criteria only)
Read ../../../shared/scientific-writing/manuscript-checklist.md and ../../scientific-text-formatting.md. At gate 5, use intent/evidence_scope/plan_usability for required deliverables, source/venue/template availability (MC01–MC03). At gate 7, use intent/style_fidelity/scientific_fidelity/specificity for MC03–MC08 within Korean draft scope (language, abbreviation, notation metadata, numerical precision and figure references). At gate 9, use academic_english/style_fidelity/terminology/scientific_fidelity/translation_fidelity for the same applicable items in English. At gate 11, map MC01–MC02 and venue-specific MC03–MC12 checks to journal_compliance; map MC03/MC08/MC11/MC12 deliverable consistency to intent/final_artifact; map MC04–MC06 data and notation to scientific_fidelity/terminology/final_artifact; map MC07 to logic/academic_english where applicable and final_artifact for Korean writing; map MC09–MC10 to evidence_sufficiency/citation_accuracy. Record checklist subchecks with individual statuses/locations and rationales within these criteria; no new mandatory IDs. A material fail/unverified cannot be hidden in a passing aggregate. Native run/equation verification and page/layout checks apply to actual final files, not claims about a future export. No claim of official venue compliance without verified official instructions, no nationality-based selection or forced unrelated citations. Auditor checks actual checklist coverage, scope and correctness before progression.
