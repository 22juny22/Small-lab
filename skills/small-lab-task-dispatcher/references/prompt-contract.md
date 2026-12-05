# Standalone team prompts

Generate one complete prompt per assigned team, with task IDs inside it. Include the following sections; use “해당 없음” for genuinely empty sections rather than omit them.

1. 프로젝트 전체 목적
2. 담당 팀과 배정 업무: task IDs, objectives and responsibility boundaries
3. 관련 사용자 요구사항: requirement IDs, original excerpt, explicit/inferred and description
4. 입력 자료: supplied/located inputs versus unverified references and missing inputs
5. 필수 준수 사항: exact method/program/format requirements and applicable global rules
6. 수행하지 말아야 하는 사항: original prohibitions and scope boundaries
7. 요구 산출물 및 완료 조건: artifact IDs, formats if specified and observable acceptance criteria
8. 선행 업무 및 전달받을 자료: upstream tasks, reasons and future artifacts
9. 후속 팀에 전달할 결과물: derived from dependency/artifact links, not invented recipients
10. 확인이 필요한 사항: open questions and unresolved/missing references

Prefix the preview copy with “배정 미리보기 — 아직 전달·실행되지 않음.” Future delivery can retain the task specification while a separately authorized executor decides whether to run it. In this version no caller can switch `mode` to execute.

Pass only relevant requirements and required shared context. The complete original request stays in the review snapshot, separate from team prompts. A downstream team must know the larger purpose and the upstream artifact it will receive without reading prior conversation. If that context is unavailable, say so. Preserve specialist autonomy except where the user explicitly named a method, program or format. Never bury a prohibition in a general summary or replace a concrete quantity with “적절히.”

Build prompt content from the canonical task/requirement data so the preview and future audit snapshot cannot silently diverge. Record `assigned_team_id`, `task_ids`, `linked_requirement_ids`, and the complete `generated_team_prompt` in each team prompt record. Do not insert model choice, agent launch commands, invented execution results or independent review verdicts.
