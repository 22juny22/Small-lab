import { enrichPlan, digest } from './dispatch-core.mjs';

const items = values => values.length ? values.map(v => `- ${v}`).join('\n') : '- 해당 없음';
const section = (title, text) => `## ${title}\n\n${text}\n`;
export function fenced(text) { const runs = String(text).match(/`+/g) || []; const fence = '`'.repeat(Math.max(3, ...runs.map(r => r.length + 1))); return `${fence}text\n${text}\n${fence}`; }
const cell = value => String(value ?? '미지정').replaceAll('|','\\|').replace(/\r?\n/g,'<br>');
const quote = r => `[${r.source_id}] ${r.original_source_excerpt}`;
const inputText = i => `${i.name} (${i.kind}) — ${i.description}${i.location ? ` / 위치: ${i.location}` : ''}${i.kind === 'upstream' ? ` / ${i.producer_task_id}의 ${i.artifact_id}, 선행 업무 완료 후 전달 예정` : ''}`;
const outputText = o => `${o.artifact_id}: ${o.name} — ${o.description} / 형식: ${o.format ?? '사용자 미지정'} / 위치: ${o.location ?? '아직 지정되지 않음'}`;

function teamPrompt(p, team, tasks) {
  const reqIds = [...new Set(tasks.flatMap(t => t.effective_requirement_ids))];
  const reqs = p.requirements.filter(r => reqIds.includes(r.requirement_id));
  const reqText = r => `${r.requirement_id} [${r.requirement_type}, ${r.explicit_or_inferred}] ${r.description}\n  원문: ${quote(r)}${r.additional_sources.map(s => `\n  추가 원문: ${quote(s)}`).join('')}${r.inference_reason ? `\n  추론 이유: ${r.inference_reason}` : ''}`;
  const scope = tasks.map(t => `${t.task_id} ${t.title}: ${t.objective}\n  완료 조건: ${t.acceptance_criteria.join('; ')}${t.inference_reason ? `\n  필수 선행 업무로 추론한 이유: ${t.inference_reason}` : ''}`);
  const upstream = tasks.flatMap(t => t.dependencies.map(d => `${t.task_id} ← ${d.task_id} (${d.explicit_or_inferred}): ${d.reason}; 받을 자료: ${d.artifact_ids.length ? d.artifact_ids.join(', ') : '지정된 산출물 없음'} — 선행 업무 완료 후 전달 예정`));
  const taskIds = new Set(tasks.map(t => t.task_id));
  const downstream = p.tasks.flatMap(next => next.dependencies.filter(d => taskIds.has(d.task_id)).map(d => `${d.task_id} → ${next.task_id} / ${p.registry_snapshot.teams.find(t => t.team_id === next.assigned_team_id)?.name ?? 'Unassigned'}: ${d.artifact_ids.join(', ') || '선행 결과'} (${d.reason})`));
  const open = [...new Set(tasks.flatMap(t => t.readiness_reasons))];
  const programRules = reqs.filter(r => r.requirement_type === 'Constraint').map(reqText);
  const prohibitions = reqs.filter(r => r.requirement_type === 'Prohibition').map(reqText);
  return [
    '# 배정 미리보기 — 아직 전달·실행되지 않음',
    section('1. 프로젝트 전체 목적', p.project_goal),
    section('2. 담당 팀과 배정 업무', `담당: ${team.name} (${team.team_id})\n\n${items(scope)}\n\n범위: 위 업무만 담당하고 다른 팀의 산출물을 중복 제작하지 않는다. 등록된 전문 스킬의 고유 수행 방식은 존중하되 사용자 지정 조건은 우선한다.${team.skill_paths.length ? `\n등록 스킬: ${team.skill_paths.join(', ')}` : '\n등록된 전문 스킬 경로: 없음 (자동 탐색·설치하지 않음)'}`),
    section('3. 관련 사용자 요구사항', items(reqs.map(reqText))),
    section('4. 입력 자료', items(tasks.flatMap(t => t.inputs.map(i => `${t.task_id}: ${inputText(i)}`)))),
    section('5. 필수 준수 사항', items([...programRules, ...tasks.flatMap(t => t.must_do.map(v => `${t.task_id}: ${v}`))])),
    section('6. 수행하지 말아야 하는 사항', items([...prohibitions, ...tasks.flatMap(t => t.must_not_do.map(v => `${t.task_id}: ${v}`))])),
    section('7. 요구 산출물 및 완료 조건', items(tasks.flatMap(t => [...t.outputs.map(o => `${t.task_id}: ${outputText(o)}`), ...t.acceptance_criteria.map(c => `${t.task_id} 완료 조건: ${c}`)]))),
    section('8. 선행 업무 및 전달받을 자료', items(upstream)),
    section('9. 후속 팀에 전달할 결과물', items(downstream)),
    section('10. 확인이 필요한 사항', items(open))
  ].join('\n');
}

export function buildPreview(input) {
  const plan = enrichPlan(input);
  plan.team_prompts = plan.registry_snapshot.teams.flatMap(team => {
    const tasks = plan.tasks.filter(t => t.assigned_team_id === team.team_id);
    if (!tasks.length) return [];
    const prompt = teamPrompt(plan, team, tasks);
    return [{ team_prompt_id: `PROMPT-${team.team_id}`, assigned_team_id: team.team_id, task_ids: tasks.map(t => t.task_id), linked_requirement_ids: [...new Set(tasks.flatMap(t => t.effective_requirement_ids))], generated_team_prompt: prompt, generated_team_prompt_sha256: digest(prompt) }];
  });
  const rtable = '| ID | 분류 | 명시/추론 | 요구사항 | 원문 근거 | 처리 |\n| --- | --- | --- | --- | --- | --- |\n' + plan.requirements.map(r => `| ${r.requirement_id} | ${r.requirement_type} | ${r.explicit_or_inferred} | ${cell(r.description)} | ${cell([quote(r), ...r.additional_sources.map(quote)].join('\n'))} | ${cell(r.disposition + (r.treatment_reason ? ': '+r.treatment_reason : ''))} |`).join('\n');
  const taskText = plan.tasks.map(t => `### ${t.task_id}: ${t.title}\n\n목적: ${t.objective}\n\n요구사항: ${t.linked_requirement_ids.join(', ')} / ${t.explicit_or_inferred}${t.inference_reason ? ` — ${t.inference_reason}` : ''}\n\n입력:\n${items(t.inputs.map(inputText))}\n\n예정 산출물:\n${items(t.outputs.map(outputText))}\n\n완료 조건:\n${items(t.acceptance_criteria)}`).join('\n\n');
  const assignments = '| Task | 팀 ID | 팀 | 상태 (미실행) | 배정 근거 |\n| --- | --- | --- | --- | --- |\n' + plan.tasks.map(t => `| ${t.task_id} | ${t.assigned_team_id ?? 'null'} | ${cell(plan.registry_snapshot.teams.find(team => team.team_id === t.assigned_team_id)?.name ?? 'Unassigned')} | ${t.status} | ${cell(t.routing_reason)} |`).join('\n');
  const edges = plan.tasks.flatMap(t => t.dependencies.map(d => `${d.task_id} → ${t.task_id}: ${d.reason} [${d.explicit_or_inferred}]; ${d.artifact_ids.join(', ') || '선행 결과'} 전달 예정`));
  const issues = [...plan.tasks.filter(t => t.status === 'Unassigned').map(t => `${t.task_id} Unassigned: ${t.routing_reason}`), ...plan.open_questions.map(q => `${q.question_id}: ${q.question} (${q.linked_requirement_ids.join(', ')}; ${q.affected_task_ids.join(', ') || '전체 맥락'})`), ...plan.requirements.filter(r => r.disposition !== 'represented').map(r => `${r.requirement_id} [${r.disposition}]: ${r.description} — ${r.treatment_reason}`), ...plan.tasks.flatMap(t => t.readiness_reasons.map(r => `${t.task_id}: ${r}`))];
  const markdown = '# Small Lab — Task Dispatcher Preview\n\n**Preview Mode · 직원·팀장·하위 에이전트 미실행 · 배정 업무 미수행**\n\n' + [
    section('1. 사용자 원문', fenced(plan.original_user_prompt) + (plan.sources.some(s => s.kind !== 'original') ? '\n\n추가 출처:\n' + plan.sources.filter(s => s.kind !== 'original').map(s => `### ${s.source_id} (${s.kind})\n${fenced(s.text)}`).join('\n') : '')),
    section('2. 추출된 요구사항', `전체 목적: ${plan.project_goal}\n\n${rtable}`),
    section('3. 업무 분해 결과', taskText || '배정할 업무 없음.'),
    section('4. 팀별 업무 배정', `Registry: ${plan.registry_snapshot.registry_id}\n출처: ${plan.registry_snapshot.source}\n\n${assignments}\n\n팀 단위 계획이며 직원 가용성·실행 환경은 확인하지 않음.`),
    section('5. 팀 간 업무 의존성', items(edges) + '\n\n의존성 단계별 병렬 후보 (인력·공유 자원 가용성 보장 아님):\n' + items(plan.dependency_waves.map((w, i) => `단계 ${i+1}: ${w.join(', ')}`))),
    section('6. 각 팀에 실제로 전달될 프롬프트 전문', plan.team_prompts.map(p => `### ${p.assigned_team_id} / ${p.team_prompt_id}\n\n${fenced(p.generated_team_prompt)}`).join('\n\n') || '배정된 팀 없음. 미등록 팀의 프롬프트는 생성하지 않음.'),
    section('7. 미배정 업무 및 해석이 불확실한 사항', items([...new Set(issues)]) + '\n\n총괄자 메모:\n' + items(plan.coordinator_notes) + '\n\n구조 검사: 통과. ' + plan.structural_validation.limits + '\n팀장 검수 및 독립적인 의미 검수: 수행하지 않음.')
  ].join('\n');
  return { plan, markdown };
}
