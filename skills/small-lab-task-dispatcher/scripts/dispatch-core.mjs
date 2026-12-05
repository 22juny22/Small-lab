import { createHash } from 'node:crypto';
import path from 'node:path';

export const requirementTypes = ['Objective','Task','Constraint','Preference','Prohibition','Deliverable','Context','Uncertainty'];
const dispositions = ['represented','context','uncertainty','deferred','superseded'];
const isText = value => typeof value === 'string' && value.trim().length > 0;
export const digest = text => createHash('sha256').update(text, 'utf8').digest('hex');

export function validateRegistry(registry) {
  const errors = [];
  if (!registry || registry.schema_version !== '1.0' || !isText(registry.registry_id) || !isText(registry.source) || !Array.isArray(registry.teams)) return ['Invalid registry: schema_version, registry_id, source and teams required'];
  const ids = new Set();
  for (const team of registry.teams) {
    if (!team || !isText(team.team_id) || ids.has(team.team_id)) errors.push('Registry has a missing/duplicate team ID');
    ids.add(team?.team_id);
    if (!isText(team?.name)) errors.push(`Team ${team?.team_id}: name required`);
    for (const key of ['aliases','roles','capabilities','skill_paths']) if (!Array.isArray(team?.[key]) || team[key].some(x => !isText(x))) errors.push(`Team ${team?.team_id}: ${key} must be a string array`);
    if (team?.capacity !== null && (!Number.isInteger(team?.capacity) || team.capacity < 1)) errors.push(`Team ${team?.team_id}: invalid capacity`);
  }
  return errors;
}

export function validatePlan(plan) {
  const errors = [];
  const need = (condition, message) => { if (!condition) errors.push(message); };
  const list = (value, label) => { if (!Array.isArray(value)) { errors.push(`${label}: array required`); return []; } return value; };
  const texts = (value, label, nonempty = false) => { const xs = list(value, label); need(!nonempty || xs.length > 0, `${label}: at least one entry required`); need(xs.every(isText), `${label}: nonempty strings required`); return xs; };
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) return ['Plan must be an object'];
  need(plan.schema_version === '1.0', 'schema_version must be 1.0');
  need(plan.mode === 'preview', 'Only preview mode is supported');
  need(isText(plan.original_user_prompt), 'original_user_prompt required');
  need(isText(plan.project_goal), 'project_goal required; init produces an incomplete scaffold');
  errors.push(...validateRegistry(plan.registry_snapshot));
  const sources = list(plan.sources, 'sources'), reqs = list(plan.requirements, 'requirements'), tasks = list(plan.tasks, 'tasks');
  const questions = list(plan.open_questions, 'open_questions');
  texts(plan.coordinator_notes, 'coordinator_notes');
  const index = (xs, key, prefix) => { const map = new Map(); for (const item of xs) { need(item && isText(item[key]) && !map.has(item[key]), `${prefix}: missing/duplicate ${key}`); if (item && isText(item[key])) map.set(item[key], item); } return map; };
  const sm = index(sources, 'source_id', 'sources'), rm = index(reqs, 'requirement_id', 'requirements'), tm = index(tasks, 'task_id', 'tasks');
  const teamIds = new Set((Array.isArray(plan.registry_snapshot?.teams) ? plan.registry_snapshot.teams : []).map(t => t?.team_id));
  need(reqs.length > 0, 'At least one classified requirement required');
  need(sources.filter(s => s?.kind === 'original').length === 1, 'Exactly one original source required');
  for (const s of sources) { if (!s) continue; need(isText(s.text), `Source ${s.source_id}: text required`); need(['original','clarification','reference'].includes(s.kind), `Source ${s.source_id}: invalid kind`); if (s.kind === 'original') need(s.text === plan.original_user_prompt, 'Original source differs from original_user_prompt'); }
  const checkExcerpt = (ref, label) => need(ref && sm.has(ref.source_id) && isText(ref.original_source_excerpt) && typeof sm.get(ref.source_id).text === 'string' && sm.get(ref.source_id).text.includes(ref.original_source_excerpt), `${label}: excerpt must match the registered source exactly`);
  for (const r of reqs) {
    if (!r) continue;
    const label = `Requirement ${r.requirement_id}`;
    need(/^REQ-\d{3,}$/.test(r.requirement_id || ''), `${label}: expected REQ-001 style ID`);
    need(isText(r.description), `${label}: description required`);
    need(requirementTypes.includes(r.requirement_type), `${label}: invalid requirement_type`);
    need(['explicit','inferred'].includes(r.explicit_or_inferred), `${label}: invalid explicit_or_inferred`);
    need(r.explicit_or_inferred === 'inferred' ? isText(r.inference_reason) : r.inference_reason === null, `${label}: inferred reason required; explicit reason must be null`);
    checkExcerpt(r, label);
    for (const s of list(r.additional_sources, `${label}.additional_sources`)) checkExcerpt(s, label);
    need(['global','linked'].includes(r.scope), `${label}: invalid scope`);
    need(dispositions.includes(r.disposition), `${label}: invalid disposition`);
    need(r.disposition === 'represented' ? r.treatment_reason === null : isText(r.treatment_reason), `${label}: treatment_reason required for non-represented requirements`);
    need(r.disposition === 'superseded' ? rm.has(r.superseded_by) && r.superseded_by !== r.requirement_id : r.superseded_by === null, `${label}: invalid superseded_by`);
    if (r.disposition === 'superseded') need(rm.get(r.superseded_by)?.disposition !== 'superseded', `${label}: supersession chains must resolve to an active requirement`);
    if (r.requirement_type === 'Uncertainty') need(r.disposition === 'uncertainty', `${label}: Uncertainty must retain uncertainty treatment`);
    if (r.disposition === 'uncertainty') need(r.requirement_type === 'Uncertainty', `${label}: uncertainty treatment requires Uncertainty classification`);
    if (['Task','Deliverable'].includes(r.requirement_type)) need(['represented','deferred','superseded'].includes(r.disposition), `${label}: action/deliverable cannot be hidden as context`);
    if (['Constraint','Prohibition'].includes(r.requirement_type)) need(['represented','deferred','superseded'].includes(r.disposition), `${label}: mandatory rule cannot be hidden as context`);
  }
  const artifacts = new Map(), locations = new Set();
  for (const t of tasks) {
    if (!t) continue;
    const label = `Task ${t.task_id}`;
    need(/^TASK-\d{3,}$/.test(t.task_id || ''), `${label}: expected TASK-001 style ID`);
    for (const key of ['title','objective','routing_reason']) need(isText(t[key]), `${label}: ${key} required`);
    need(t.assigned_team_id === null || teamIds.has(t.assigned_team_id), `${label}: assigned_team_id must be registered or null (Unassigned)`);
    need(['explicit','inferred'].includes(t.explicit_or_inferred), `${label}: invalid explicit_or_inferred`);
    need(t.explicit_or_inferred === 'inferred' ? isText(t.inference_reason) : t.inference_reason === null, `${label}: inferred reason required; explicit reason must be null`);
    const ids = texts(t.linked_requirement_ids, `${label}.linked_requirement_ids`, true);
    need(new Set(ids).size === ids.length, `${label}: duplicate requirement links`);
    for (const id of ids) { need(rm.has(id), `${label}: unknown requirement ${id}`); need(!['superseded','deferred'].includes(rm.get(id)?.disposition), `${label}: inactive requirement ${id} cannot be assigned`); }
    texts(t.acceptance_criteria, `${label}.acceptance_criteria`, true);
    for (const key of ['must_do','must_not_do','unresolved_questions']) texts(t[key], `${label}.${key}`);
    const outputs = list(t.outputs, `${label}.outputs`);
    need(outputs.length > 0, `${label}: at least one planned output required`);
    for (const a of outputs) {
      need(a && /^ART-\d{3,}$/.test(a.artifact_id || '') && !artifacts.has(a.artifact_id), `${label}: missing/duplicate output artifact_id`);
      if (!a) continue;
      need(isText(a.name) && isText(a.description), `${label}: output name and description required`);
      need(a.format === null || isText(a.format), `${label}: output format must be text or null`);
      need(a.location === null || isText(a.location), `${label}: output location must be text or null`);
      if (typeof a.location === 'string' && a.location) { const normalized = path.win32.normalize(a.location).toLowerCase(); need(!locations.has(normalized), `${label}: shared output location has multiple owners`); locations.add(normalized); }
      artifacts.set(a.artifact_id, { task: t.task_id, artifact: a });
    }
    list(t.inputs, `${label}.inputs`); list(t.dependencies, `${label}.dependencies`);
  }
  for (const t of tasks) {
    if (!t) continue;
    const deps = Array.isArray(t.dependencies) ? t.dependencies : [], seen = new Set();
    for (const dep of deps) {
      need(dep && tm.has(dep.task_id) && dep.task_id !== t.task_id, `Task ${t.task_id}: unknown/self dependency`);
      if (!dep) continue;
      need(!seen.has(dep.task_id), `Task ${t.task_id}: duplicate dependency ${dep.task_id}`); seen.add(dep.task_id);
      need(isText(dep.reason) && ['explicit','inferred'].includes(dep.explicit_or_inferred), `Task ${t.task_id}: dependency reason/origin required`);
      for (const id of texts(dep.artifact_ids, `Task ${t.task_id}.dependency.artifact_ids`)) need(artifacts.get(id)?.task === dep.task_id, `Task ${t.task_id}: dependency artifact ${id} not owned by predecessor`);
    }
    for (const input of Array.isArray(t.inputs) ? t.inputs : []) {
      if (!input) { errors.push(`Task ${t.task_id}: invalid input`); continue; }
      need(isText(input.name) && isText(input.description), `Task ${t.task_id}: input name/description required`);
      need(['provided','reference','missing','upstream'].includes(input.kind), `Task ${t.task_id}: invalid input kind`);
      need(input.location === null || isText(input.location), `Task ${t.task_id}: input location must be text or null`);
      if (input.kind === 'upstream') {
        need(input.location === null, `Task ${t.task_id}: future upstream artifact location must remain null`);
        need(deps.some(d => d?.task_id === input.producer_task_id && Array.isArray(d.artifact_ids) && d.artifact_ids.includes(input.artifact_id)), `Task ${t.task_id}: upstream input missing matching dependency/artifact link`);
        need(artifacts.get(input.artifact_id)?.task === input.producer_task_id, `Task ${t.task_id}: upstream input producer mismatch`);
      } else need(input.producer_task_id === null && input.artifact_id === null, `Task ${t.task_id}: non-upstream input has producer/artifact`);
    }
  }
  for (const r of reqs) if (r?.disposition === 'represented' && (r.scope === 'linked' || ['Task','Deliverable'].includes(r.requirement_type))) need(tasks.some(t => Array.isArray(t?.linked_requirement_ids) && t.linked_requirement_ids.includes(r.requirement_id)), `Requirement ${r.requirement_id}: represented requirement has no task link`);
  index(questions, 'question_id', 'open_questions');
  for (const q of questions) {
    if (!q) continue;
    need(isText(q.question), `Question ${q.question_id}: question required`);
    for (const id of texts(q.linked_requirement_ids, `Question ${q.question_id}.linked_requirement_ids`, true)) need(rm.has(id), `Question ${q.question_id}: unknown requirement ${id}`);
    for (const id of texts(q.affected_task_ids, `Question ${q.question_id}.affected_task_ids`)) need(tm.has(id), `Question ${q.question_id}: unknown task ${id}`);
  }
  const visiting = new Set(), visited = new Set();
  function walk(id) { if (visiting.has(id)) { errors.push(`Dependency cycle at ${id}`); return; } if (visited.has(id)) return; visiting.add(id); for (const dep of tm.get(id)?.dependencies || []) if (tm.has(dep?.task_id)) walk(dep.task_id); visiting.delete(id); visited.add(id); }
  if (tasks.every(t => t && Array.isArray(t.dependencies))) for (const id of tm.keys()) walk(id);
  return errors;
}

export function enrichPlan(input) {
  const errors = validatePlan(input);
  if (errors.length) throw new Error(errors.join('\n'));
  const p = structuredClone(input), rm = new Map(p.requirements.map(r => [r.requirement_id, r]));
  const tm = new Map(p.tasks.map(t => [t.task_id, t]));
  const globalIds = p.requirements.filter(r => r.scope === 'global' && !['deferred','superseded'].includes(r.disposition)).map(r => r.requirement_id);
  for (const t of p.tasks) {
    t.effective_requirement_ids = [...new Set([...t.linked_requirement_ids, ...globalIds])];
    t.readiness_reasons = [...t.unresolved_questions];
    for (const i of t.inputs) if (['missing','reference'].includes(i.kind)) t.readiness_reasons.push(`${i.kind === 'missing' ? '입력 누락' : '참조 확인 필요'}: ${i.name}`);
    for (const q of p.open_questions) if (q.affected_task_ids.includes(t.task_id)) t.readiness_reasons.push(`${q.question_id}: ${q.question}`);
    for (const id of t.effective_requirement_ids) if (rm.get(id).requirement_type === 'Uncertainty') t.readiness_reasons.push(`${id}: ${rm.get(id).description}`);
    t.status = t.assigned_team_id === null ? 'Unassigned' : t.readiness_reasons.length ? 'NeedsClarification' : 'Proposed';
    t.team_prompt_id = t.assigned_team_id === null ? null : `PROMPT-${t.assigned_team_id}`;
  }
  const pending = new Set(p.tasks.map(t => t.task_id)), waves = [];
  while (pending.size) {
    const wave = [...pending].filter(id => tm.get(id).dependencies.every(d => !pending.has(d.task_id)));
    if (!wave.length) throw new Error('Dependency cycle');
    for (const id of wave) {
      const t = tm.get(id);
      for (const dep of t.dependencies) {
        const upstream = tm.get(dep.task_id);
        if (upstream.status !== 'Proposed') t.readiness_reasons.push(`선행 ${dep.task_id}: ${upstream.status}`);
      }
      if (t.assigned_team_id !== null && t.readiness_reasons.length) t.status = 'NeedsClarification';
      t.readiness_reasons = [...new Set(t.readiness_reasons)];
      pending.delete(id);
    }
    waves.push(wave);
  }
  p.original_user_prompt_sha256 = digest(p.original_user_prompt);
  p.registry_snapshot_sha256 = digest(JSON.stringify(p.registry_snapshot));
  p.dependency_waves = waves;
  p.structural_validation = { valid: true, execution_performed: false, semantic_review_performed: false, limits: 'ID·원문 인용·참조·의존성·소유권의 구조 검사만 수행함. 의도 해석, 팀 적합성, 원문 요구사항의 완전한 추출은 증명하지 않음.' };
  return p;
}
