# Storyboard fields (deck_plan.json)

Schema: `schemas/deck-plan.schema.json`. Example: `examples/research-plan.json`.

## Deck level
| Field | Meaning |
|---|---|
| project_id | Stable ID for the storyboard; revisions keep it |
| original_user_prompt | Exact request text (typos kept) |
| requirements | `{requirement_id, text, source_excerpt, kind}` — Dispatcher IDs when available |
| presentation_mode / resolved_mode | Requested mode and the mode actually used when `auto`/`revise` |
| audience | `{description, expertise: novice/mixed/expert}` |
| duration_minutes, slide_count, language, aspect_ratio | Talk frame; `aspect_ratio` 4:3 or 16:9 |
| user_style | Profile id, decks analysed, rules applied, fonts (latin/korean/greek) |
| core_message | One sentence the audience must leave with |
| narrative_prose | Whole flow as prose, written before slides |
| narrative_arc | Stages (`Background`, `Research question`, …) → slide IDs |
| intro_extension_reason | Required only for 3+ introduction slides |
| sources | `{source_id, kind, title, locator, doi, path, verified}` |
| evidence_ledger | Claims `{claim_id, text, status, source_ids, locator, conditions, caveats}`; status observation / literature_result / interpretation / hypothesis / plan / textbook |
| assets | `{asset_id, kind, status, path, source_id, figure_number, citation, description, production_spec, ai_generated}` |
| pending_tasks | Requests to other teams `{task_id, team, role, skill, purpose, requirements, output_format, status, slide_ids, claim_ids, asset_ids}` — status pending/requested/done |
| dependencies | `{from, to, type}` between slides, tasks, assets, claims |
| assumptions | Defaults applied and decisions made without asking |
| validation_results | 12 self-evaluation checks + automatic validation results |
| revision_history | `{revision, at, summary, changes}` |
| approval | `{status: preview/approved, approved_at}` |

## Slide level
| Field | Meaning |
|---|---|
| slide_id, slide_number | Stable ID; 1-based position |
| section, section_number | Section name; number shown in the header circle (research topic in Progress Meetings) |
| slide_role | title, progress_overview, introduction, research_question, method, result, comparison, discussion, summary, future_work, section_divider, backup, qna, acknowledgement |
| title, subtitle | Two-level title: topic + specific analysis |
| question | The question this slide answers |
| key_message | One-sentence message |
| text_elements | Exact on-slide text `{element_id, role, text or runs, claim_ids}`; runs carry bold/italic/script |
| claim_ids, evidence_ids, asset_ids | Links to ledger, sources and assets |
| references | Human-readable citations shown or noted on the slide |
| layout_spec | `{template, regions[{region_id, kind, ref, bounds[x,y,w,h] in inches}], reading_order}` |
| emphasis | `{target, what}` numbers, data or regions to highlight |
| speaker_notes | What the presenter explains |
| transition_from_previous / transition_to_next | Logical links |
| estimated_duration | Seconds |
| missing_assets, delegated_tasks | Assets not yet available; task IDs requested for this slide |
| requirement_ids | Requirements this slide fulfils |

Layout templates: title_with_image, topic_list, figure_left_text_right, figure_top_text_bottom, center_figure, multi_panel_grid, left_right_comparison, process_flow, equation_with_graph, text_with_callout, table_with_text.
