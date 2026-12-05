# Small Lab

Windows용 2D 연구 오피스와 연구 업무를 연결하는 Small Lab 스킬입니다.

## 실행

`dist/SmallLab.exe`를 실행하세요. Windows의 .NET Framework 4.x를 사용하며 별도 npm/Python 설치가 필요하지 않습니다.

7개 팀 24석과 총괄자 1석을 마련했습니다. 처음에는 총괄자와 Scientific Reader만 배치됩니다. 책상이나 오른쪽 명단에서 사원을 선택하면 이름, Chat/Codex, 모델명, 작업 폴더, 업무, 상태와 위치를 설정할 수 있습니다. 빈 책상에서 사원을 추가할 수 있습니다.

이 버전은 **오피스 화면과 로컬 설정 앱**입니다. ChatGPT/Codex 로그인, 모델 실행, API 호출은 연결되지 않았습니다. 모델명은 자유롭게 입력하는 설정값이며 실제 실행 모델로 검증되지 않습니다. 작업 지시서를 Markdown으로 내보내 사용할 수 있습니다. AI가 실행 중인 것처럼 자동으로 상태를 꾸미지 않습니다.

상태는 `%LOCALAPPDATA%\SmallLab\office-state.json`에 저장됩니다. 별도 상태 파일을 쓰려면 `SmallLab.exe --state C:\path\office-state.json`으로 실행하세요. 외부 변경은 2초 간격으로 반영됩니다. 개인 상태 파일과 작업 내용은 이 저장소에 올리지 않습니다.

## 스킬 구조

- `skills/small-lab/SKILL.md`: 총괄 업무, 팀별 전달과 검토, 상태 기록
- `skills/small-lab/scientific-reading/SKILL.md`: 기존 Scientific Reading 전체 기능과 원본 리소스
- 기존 루트의 `SKILL.md`, `assets`, `references`, `scripts`는 기존 Scientific Reader 경로와의 호환을 위해 유지

하위 Scientific Reading은 기존 원본을 그대로 포함합니다. 전체 폴더를 함께 사용하세요. GitHub에 저장하는 것과 ChatGPT 개인 스킬에 설치하는 것은 별개입니다.

## 개발과 확인

`powershell -File scripts/build.ps1 -Test`로 빌드하고 자체 검증을 실행합니다. 검증은 25석·초기 2명, 한글 상태 저장과 폼 렌더링을 확인하며 `dist/office-preview.png`를 만듭니다.

실제 실행기가 관측한 상태를 반영하려면 `scripts/update-office.ps1 -Id literature-1 -Status working -Task '논문 원문과 SI 검토' -Location desk`를 사용하세요. 이 명령은 상태만 바꾸며 AI를 실행하지 않습니다.

## Task Dispatcher — 배정 미리보기

총괄자의 업무 배정 스킬은 `skills/small-lab-task-dispatcher/SKILL.md`입니다. `config/team-registry.json`에서 팀·역할·역량을 수정할 수 있습니다. 기존 오피스의 7개 팀을 유지하며 실험 기록과 데이터 분석은 기존 실험 · 분석팀에 배정합니다. 팀 구성이 전혀 없는 프로젝트에서만 스킬에 포함된 6개 테스트 팀 구성을 사용합니다.

Codex에서 다음처럼 지시한 뒤 자유롭게 업무를 이어 적으세요.

```text
skills/small-lab-task-dispatcher/SKILL.md를 읽고 Preview Mode로 아래 지시를 배정해줘.
사용자 원문, 요구사항, 업무 분해, 팀 배정, 의존성, 팀별 프롬프트 전문, 미배정·불확실한 사항을 보여줘.

[여기에 자유롭게 업무 지시 입력]
```

이 스킬은 직원·팀장·하위 에이전트를 실행하지 않으며 배정한 논문 분석·피팅·그림·PPT 등의 업무도 수행하지 않습니다. 팀 프롬프트를 담은 미리보기 문서만 만듭니다. 현재 EXE에 자연어 입력이나 AI 실행이 연결된 것은 아닙니다. GitHub에 저장한 스킬은 ChatGPT 개인 스킬에 자동 설치되지 않습니다.

Node.js가 있으면 `node --test tests/task-dispatcher/dispatcher.test.mjs`로 구조 검증과 CLI 테스트를 실행할 수 있습니다. `dispatch.mjs init`은 원문·설정을 보존한 빈 계획 틀만 만들며 자연어를 분석하지 않습니다. 자연어 해석은 스킬을 읽은 AI 총괄자가 수행하고, `validate`와 `build`는 그 결과를 구조적으로 검증하고 Markdown 미리보기 및 JSON 기록으로 만듭니다. 구조 검사 통과는 의미 해석의 정확성을 증명하지 않습니다.

합성 예시: `examples/task-dispatcher-demo/dispatch-preview.md`. 사용자 요청과 배정 결과는 공개 저장소에 올리지 말고 `dispatch-runs/` 같은 제외된 폴더에 보관하세요.
