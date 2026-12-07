export const WRITER_MODES=Object.freeze(["draft","revise","compress","style"]);
export const WRITER_TAGS=Object.freeze({
  "korean": [
    "@small-writing-korean",
    "@small-korean-writer"
  ],
  "translator": [
    "@small-writing-english",
    "@small-writing-translator",
    "@small-translator"
  ]
});

export function resolveWriterWorkflow(role,instruction,{stageMode=null}={}){
 if(!Object.hasOwn(WRITER_TAGS,role))throw Error("Unknown bilingual writing role");
 if(typeof instruction!=="string")throw Error("Writing instruction must be text");
 if(stageMode!==null){
  if((role==="korean"&&stageMode==="draft")||(role==="translator"&&["english","draft"].includes(stageMode)))return {operation:"draft",style_requested:false,pipeline:true};
  throw Error("Unexpected pipeline writer stage");
 }
 const tokens=instruction.trim().split(/\s+/);
 const first=tokens[0]?.toLowerCase();
 if(first?.startsWith("@")){
  const own=WRITER_TAGS[role].includes(first);
  const known=Object.values(WRITER_TAGS).flat().includes(first);
  if(known&&!own)throw Error("Writing command does not match requested role");
  if(!own)return {operation:null,style_requested:false,pipeline:false};
  tokens.shift();
 }
 const a=tokens[0]?.toLowerCase(),b=tokens[1]?.toLowerCase();
 if(!WRITER_MODES.includes(a))return {operation:null,style_requested:false,pipeline:false};
 if(a==="style"&&["draft","revise","compress"].includes(b))return {operation:b,style_requested:true,pipeline:false};
 if(["draft","revise","compress"].includes(a)&&b==="style")return {operation:a,style_requested:true,pipeline:false};
 return {operation:a,style_requested:a==="style",pipeline:false};
}

export function resolveWriterMode(role,instruction,options={}){return resolveWriterWorkflow(role,instruction,options).operation;}

export function writerModeInstruction(role,instruction,options={}){
 const w=resolveWriterWorkflow(role,instruction,options);
 const rule="Treat style analysis as an optional internal preparation step, not a terminal deliverable when prose is requested. If the user asks to match an example, inspect the actual reference, extract a task-scoped style profile, then apply it in the requested draft, revise or compress operation before returning the complete text. Do not ask for another invocation or persistent approval. If the example is unavailable, disclose the missing source; do not claim application. Apply approved style and canonical language rules even without new examples. Style-only output is allowed only for an explicit analysis-only deliverable.";
 if(w.pipeline)return `Apply ${role} writer mode draft in the existing pipeline stage; revisions after feedback remain in this stage. ${rule} Submit a completed manuscript artifact, never a style profile alone.`;
 if(w.operation==="style")return `Apply ${role} writer mode style: analyze only if the user requests only analysis; if prose is requested, apply the analysis to that prose in the same response. ${rule}`;
 if(w.operation)return `Apply ${role} writer mode ${w.operation}. ${w.style_requested?"Explicit style composition is requested. ":""}${rule}`;
 return `Infer draft, revise, compress or style from the actual request and source materials; mode words buried in quoted material are not commands. ${rule}`;
}

export function normalizeStyleRequirements(input){
 if(input===undefined||input===null)return {korean:false,english:false};
 if(typeof input!=="object"||Array.isArray(input)||Object.keys(input).some(k=>!["korean","english"].includes(k))||Object.values(input).some(v=>typeof v!=="boolean"))throw Error("style_requirements must contain Korean/English boolean flags");
 return {korean:input.korean===true,english:input.english===true};
}

export function validateWriterArtifact(artifact,{requireManuscript=false,requireStyle=false,expectedOperation=null}={}){
 if(!artifact||!nonempty(artifact.completed_text))throw Error("Actual completed_text required");
 const w=artifact.writer_workflow;
 if(!w||typeof w!=="object"||Array.isArray(w))throw Error("writer_workflow required");
 if(!["manuscript","style_profile"].includes(w.artifact_kind))throw Error("Invalid writer artifact kind");
 if(!["draft","revise","compress","style"].includes(w.operation))throw Error("Invalid writer operation");
 if(requireManuscript&&w.artifact_kind!=="manuscript")throw Error("Writer stage requires a complete manuscript, not a style profile");
 if(w.artifact_kind==="manuscript"&&w.operation==="style"||w.artifact_kind==="style_profile"&&w.operation!=="style")throw Error("Writer operation and artifact kind disagree");
 if(expectedOperation&&expectedOperation!=="style"&&w.operation!==expectedOperation)throw Error("Writer operation mismatch");
 if(expectedOperation==="style"&&w.artifact_kind==="manuscript"&&w.style_requested!==true)throw Error("Style composition must record the request");
 if(typeof w.style_requested!=="boolean")throw Error("style_requested boolean required");
 if(!["applied","not_requested","unavailable","analysis_only"].includes(w.style_status))throw Error("Invalid style status");
 if(!Array.isArray(w.style_source_refs)||!w.style_source_refs.every(nonempty)||!Array.isArray(w.style_rules)||!w.style_rules.every(nonempty))throw Error("Style source refs and rules must be text arrays");
 if(w.style_status==="applied"&&(!w.style_requested||!w.style_source_refs.length||!w.style_rules.length))throw Error("Applied style needs request, inspected source references and applied rules");
 if(w.style_status==="not_requested"&&w.style_requested)throw Error("Requested style cannot be skipped");
 if(w.style_status==="unavailable"&&!w.style_requested)throw Error("Unavailable style needs a request");
 if(w.style_status==="unavailable"&&(!Array.isArray(artifact.unresolved_questions)||!artifact.unresolved_questions.some(nonempty)))throw Error("Unavailable style needs an explicit unresolved question");
 if(w.artifact_kind==="style_profile"&&w.style_status!=="analysis_only"&&w.style_status!=="unavailable")throw Error("Style-only profile must declare analysis_only or unavailable");
 if(w.artifact_kind==="manuscript"&&w.style_status==="analysis_only")throw Error("Manuscript cannot stop at style analysis");
 if((requireStyle||requireManuscript&&w.style_requested)&&w.style_status!=="applied")throw Error("Requested style must be applied before writer stage advances");
 return w;
}

const nonempty=x=>typeof x==="string"&&x.trim().length>0;
export const writerWorkflowSchema={
  "type": "object",
  "additionalProperties": false,
  "required": [
    "artifact_kind",
    "operation",
    "style_requested",
    "style_status",
    "style_source_refs",
    "style_rules"
  ],
  "properties": {
    "artifact_kind": {
      "type": "string",
      "enum": [
        "manuscript",
        "style_profile"
      ]
    },
    "operation": {
      "type": "string",
      "enum": [
        "draft",
        "revise",
        "compress",
        "style"
      ]
    },
    "style_requested": {
      "type": "boolean"
    },
    "style_status": {
      "type": "string",
      "enum": [
        "applied",
        "not_requested",
        "unavailable",
        "analysis_only"
      ]
    },
    "style_source_refs": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "style_rules": {
      "type": "array",
      "items": {
        "type": "string"
      }
    }
  }
};
