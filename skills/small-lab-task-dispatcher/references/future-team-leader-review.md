# Future independent review boundary

Preserve original_user_prompt, registered source text, exact original_source_excerpt, requirement_id, requirement_type, explicit_or_inferred, task_id, assigned_team_id, linked_requirement_ids, dependencies and generated_team_prompt. The immutable source snapshot and full team prompts, not the coordinator's summary or score, are the review inputs.

Many requirements may link to a task, and one requirement may link to many tasks. Global rules expand to effective_requirement_ids. Deferred/superseded items remain visible and cannot silently reactivate. Preserve additional_sources for merged repetitions and source IDs for clarifications. Preserve dependency reasons and artifact ownership so incorrect direction, missing prerequisites or duplicate ownership can be investigated.

A later reviewer should compare the source against the assignment without assuming it is correct, checking missing/extra/distorted work, wrong teams, lost constraints/prohibitions, duplicates and dependency errors. This version creates no reviewer, review run, approval verdict, repair task or independent review score. The coordinator's final self-check remains explicitly a self-check. Content hashes support integrity checks but do not establish semantic correctness.
