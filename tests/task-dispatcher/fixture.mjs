import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Synthetic dispatch input. No paper, graph, server or research result exists here.
export const raw = '논문 본문이랑 SI 읽고 근거표 먼저 정리해줘 그걸로 한국어 설명 2문단 써줘. 영어 번역은 하지마. 슬라이드는 제목 포함 4장으로 색은 파란색이면 좋고. 실험은 515 nm, 60 kHz였어 이건 연구노트에 남겨줘. 어제 그래프도 같이 참고해. 서버 배포도 해줘.';
export async function fixture() {
  const registry = JSON.parse(await readFile(fileURLToPath(new URL('../../config/team-registry.json', import.meta.url)), 'utf8'));
  const r = (id, type, excerpt, description, extra={}) => ({requirement_id:`REQ-${String(id).padStart(3,'0')}`,description,requirement_type:type,explicit_or_inferred:'explicit',source_id:'USER-001',original_source_excerpt:excerpt,additional_sources:[],inference_reason:null,scope:'linked',disposition:'represented',treatment_reason:null,superseded_by:null,...extra});
  const reqs = [
    r(1,'Objective','논문 본문이랑 SI 읽고 근거표 먼저 정리해줘 그걸로 한국어 설명 2문단 써줘.','논문 근거에 연결된 설명과 발표 자료를 준비하고 실험 기록 및 별도 요청을 배정한다.',{scope:'global',explicit_or_inferred:'inferred',inference_reason:'연결된 산출물 요청들을 종합한 목표이며 사용자가 별도의 목표 문장을 쓰지는 않았다.'}),
    r(2,'Task','논문 본문이랑 SI 읽고','논문 본문과 SI를 분석한다.'),
    r(3,'Deliverable','근거표 먼저 정리해줘','과학적 주장과 원문 위치를 연결하는 근거표를 만든다.'),
    r(4,'Task','그걸로 한국어 설명 2문단 써줘.','선행 근거표를 바탕으로 한국어 설명을 쓴다.'),
    r(5,'Constraint','한국어 설명 2문단','설명은 한국어 두 문단이다.'),
    r(6,'Prohibition','영어 번역은 하지마.','영어 번역을 수행하지 않는다.',{scope:'global'}),
    r(7,'Deliverable','슬라이드는 제목 포함 4장으로','슬라이드는 제목을 포함하여 총 네 장이다.'),
    r(8,'Preference','색은 파란색이면 좋고.','슬라이드의 주조색은 파란색을 선호한다.'),
    r(9,'Context','실험은 515 nm, 60 kHz였어','기록할 실험 조건은 515 nm와 60 kHz이다.',{disposition:'context',treatment_reason:'연구노트 작성에 전달할 원문 조건이다.'}),
    r(10,'Task','이건 연구노트에 남겨줘.','주어진 실험 조건을 연구노트로 정리한다.'),
    r(11,'Context','어제 그래프도 같이 참고해.','이전 그래프를 참고하라는 요청이다.',{disposition:'context',treatment_reason:'실제 그래프의 파일이나 이전 대화가 제공되지 않았다.'}),
    r(12,'Uncertainty','어제 그래프도 같이 참고해.','어제 그래프의 파일 및 적용 범위 확인이 필요하다.',{disposition:'uncertainty',treatment_reason:'이전 그래프가 무엇인지 확인할 근거가 없다.'}),
    r(13,'Task','서버 배포도 해줘.','서버 배포 요청을 별도 업무로 보존한다.')
  ];
  const input = (name,kind,description,producer=null,artifact=null) => ({name,kind,location:null,producer_task_id:producer,artifact_id:artifact,description});
  const task = (n,title,team,ids,inputs,output,criteria,dependencies=[]) => ({task_id:`TASK-00${n}`,title,objective:title,explicit_or_inferred:'explicit',inference_reason:null,assigned_team_id:team,routing_reason:team ? '등록된 팀의 관련 역량에 맞는 결과물이다.' : '등록 팀에 서버 배포 운영 역량이 없다. 계산 실행과 서버 배포는 서로 다른 책임이다.',linked_requirement_ids:ids.map(n=>`REQ-${String(n).padStart(3,'0')}`),inputs,outputs:[{artifact_id:`ART-00${n}`,name:output,format:null,location:null,description:'이 업무에서 향후 만들 예정인 결과물.'}],acceptance_criteria:criteria,must_do:[],must_not_do:[],dependencies,unresolved_questions:[]});
  const dep = (task,artifact,reason) => ({task_id:task,reason,explicit_or_inferred:'explicit',artifact_ids:[artifact]});
  return {schema_version:'1.0',mode:'preview',original_user_prompt:raw,sources:[{source_id:'USER-001',kind:'original',text:raw}],project_goal:'논문 근거표, 한국어 설명, 네 장 발표 자료와 실험 기록을 준비하고 별도 서버 배포 요청을 보존한다.',registry_snapshot:registry,requirements:reqs,tasks:[
    task(1,'논문 본문·SI 근거표 작성','literature',[2,3],[input('논문 본문과 SI','missing','아직 첨부되지 않은 원문과 SI가 필요하다.')],'논문 근거표',['본문과 SI의 근거가 원문 위치와 함께 정리되어 있다.']),
    task(2,'근거 기반 한국어 두 문단 작성','writing',[4,5],[input('근거표','upstream','검증된 주장을 설명에 사용한다.','TASK-001','ART-001')],'한국어 설명',['한국어 두 문단이며 근거표에 연결된다.'],[dep('TASK-001','ART-001','사용자가 그걸로 설명을 쓰라고 지정했다.')]),
    task(3,'제목 포함 네 장 발표 자료 구성','presentation',[7,8,11,12],[input('한국어 설명','upstream','발표 자료의 설명 입력으로 전달받는다.','TASK-002','ART-002'),input('어제 그래프','reference','정확한 파일과 사용 범위를 확인해야 한다.')],'발표 슬라이드',['제목 슬라이드를 포함해 네 장이다.','파란색 선호를 반영한다.'],[{...dep('TASK-002','ART-002','연구 설명을 발표 자료로 옮기기 위해 필요하다.'),explicit_or_inferred:'inferred'}]),
    task(4,'실험 조건 연구노트 기록','experiment',[9,10],[input('실험 조건','provided','사용자 원문에 515 nm와 60 kHz가 제시되어 있다.')],'연구노트',['두 조건을 단위와 함께 보존하며 미제공 조건을 만들지 않는다.']),
    task(5,'서버 배포 요청',null,[13],[input('배포 대상과 환경','missing','서버 주소와 배포 대상이 제공되지 않았다.')],'배포 결과 기록',['지원 팀과 배포 대상 및 실행 권한을 확인해야 한다.'])
  ],open_questions:[{question_id:'Q-001',question:'어제 그래프는 어느 파일이며 어느 결과물에 참고할까?',linked_requirement_ids:['REQ-011','REQ-012'],affected_task_ids:['TASK-003']}],coordinator_notes:['합성 테스트 예시이며 실제 논문, 그래프, 서버 또는 연구 결과를 제공하거나 분석한 것이 아니다.','기존 실험 · 분석팀 안의 기록 역할을 사용했다.','파란색 선호와 이전 그래프 참조는 슬라이드 문맥에 배치했으며 그래프의 적용 범위는 확인 대상으로 남겼다.']};
}
