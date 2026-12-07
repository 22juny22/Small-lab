# PPT Formatting QA

Small Lab 발표 제작팀의 독립 서식 검수 역할입니다. 새 팀이나 좌석을 추가하지 않고 기존 Formatter 역할의 검수 역량으로 등록합니다. 제작자가 저장한 실제 PPTX를 검사하며, 제작 완료 메시지는 검수 결과가 아닙니다.

```text
python skills/ppt-formatting-qa/scripts/audit.py --source-pptx input.pptx --output-directory qa-output --inspection-mode audit
```

Audit가 기본이며 원본은 변경하지 않습니다. Fix는 사용자가 수정을 요청했을 때만 별도 파일로 저장합니다. Regression은 전후 콘텐츠·그림·서식 변화를 확인합니다. 정확한 실행 옵션과 구현 범위는 `scripts/audit.py --help`를 확인하세요. 전체 프로세스와 결과 기준은 [SKILL.md](SKILL.md)에 있습니다.

보고서는 한국어 Markdown/JSON, 사용한 스타일 프로파일, 슬라이드 Contact Sheet와 문제 표시 이미지, 변경 기록을 포함합니다. 이미지 속 글자 포인트 크기나 PowerPoint 고유 텍스트 경계처럼 확인하지 못한 항목은 NOT VERIFIED로 남깁니다. 실행 성공이나 테스트 통과를 전체 시각 품질 PASS로 바꾸지 않습니다.

공개 저장소에는 스킬과 합성 테스트만 포함합니다. 실제 사용자 PPT, 논문 그림과 검수 보고서는 개인 실행 폴더에 보관합니다. GitHub 반영과 개인 호스트 스킬 설치는 별개입니다.
