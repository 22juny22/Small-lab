import { requirementTypes } from './dispatch-core.mjs';
const str={type:'string'}, nullable={type:['string','null']};
const list=items=>({type:'array',items});
const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const values=items=>({type:'string',enum:items});
const source=obj({source_id:str,original_source_excerpt:str});
export const requirementSchema=obj({requirement_id:str,description:str,requirement_type:values(requirementTypes),explicit_or_inferred:values(['explicit','inferred']),source_id:str,original_source_excerpt:str,additional_sources:list(source),inference_reason:nullable,scope:values(['global','linked']),disposition:values(['represented','context','uncertainty','deferred','superseded']),treatment_reason:nullable,superseded_by:nullable});
export const taskSchema=obj({task_id:str,title:str,objective:str,explicit_or_inferred:values(['explicit','inferred']),inference_reason:nullable,assigned_team_id:nullable,routing_reason:str,linked_requirement_ids:list(str),inputs:list(obj({name:str,kind:values(['provided','reference','missing','upstream']),location:nullable,producer_task_id:nullable,artifact_id:nullable,description:str})),outputs:list(obj({artifact_id:str,name:str,format:nullable,location:nullable,description:str})),acceptance_criteria:list(str),must_do:list(str),must_not_do:list(str),dependencies:list(obj({task_id:str,reason:str,explicit_or_inferred:values(['explicit','inferred']),artifact_ids:list(str)})),unresolved_questions:list(str)});
export const modelPlanSchema=obj({project_goal:str,requirements:list(requirementSchema),tasks:list(taskSchema),open_questions:list(obj({question_id:str,question:str,linked_requirement_ids:list(str),affected_task_ids:list(str)})),coordinator_notes:list(str)});
export const dispatchSchema={...obj({schema_version:{const:'1.0'},mode:{const:'preview'},original_user_prompt:str,sources:list(obj({source_id:str,kind:values(['original','clarification','reference']),text:str})),registry_snapshot:{type:'object'},...modelPlanSchema.properties}),$schema:'https://json-schema.org/draft/2020-12/schema',title:'Small Lab canonical dispatch input v1',description:'Canonical input before deterministic prompt enrichment; derived output fields are documented in data-contract.md.'};

const enrichedTaskSchema=obj({...taskSchema.properties,status:values(['Proposed','NeedsClarification','Unassigned']),effective_requirement_ids:list(str),readiness_reasons:list(str),team_prompt_id:nullable});
export const dispatchResultSchema={...obj({...dispatchSchema.properties,
  tasks:list(enrichedTaskSchema),
  original_user_prompt_sha256:str,registry_snapshot_sha256:str,
  team_prompts:list(obj({team_prompt_id:str,assigned_team_id:str,task_ids:list(str),linked_requirement_ids:list(str),generated_team_prompt:str,generated_team_prompt_sha256:str})),
  dependency_waves:list(list(str)),
  structural_validation:obj({valid:{const:true},execution_performed:{const:false},semantic_review_performed:{const:false},limits:str})
}),$schema:dispatchSchema.$schema,title:'Small Lab dispatch preview result v1',description:'Complete rendered result, including immutable sources, many-to-many links and full team prompts.'};
// Host or evaluation runners may attach provenance; never require a live-model claim.
dispatchResultSchema.properties.generation={type:'object',additionalProperties:true};
