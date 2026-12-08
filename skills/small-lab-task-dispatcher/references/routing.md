# Registry and routing

Resolve the project root from the user's selected workspace, not the directory containing an installed skill. Prefer an explicit registry path, then `<project>/config/team-registry.json`. Inspect existing office configuration and `skills/small-lab/references/teams.md` when bootstrapping. Do not search arbitrary private folders for configuration. A malformed existing registry is an error to surface; do not hide it by switching to a fallback.

Registry v1 contains `schema_version`, `registry_id`, `source`, optional `coordinator`, and `teams`. Each team has a stable `team_id`, human-readable `name`, `aliases`, `roles`, `capabilities`, `capacity` (or null when unknown), and `skill_paths`. Users may edit teams, capabilities and skill paths. Skill paths bind known local skills only; never search for or install skills. Do not require models or employee IDs.

The current office keeps seven teams:

| ID | Existing team | Routing boundary |
| --- | --- | --- |
| literature | 문헌팀 / 논문 분석팀 | Discover sources, analyze main/SI and evidence, compare prior work; claim-specific references, novelty and citation formatting |
| writing | 논문 작성팀 | Structure, draft, translate, edit |
| figures | 그림 제작팀 | Figure storyboard, Origin plots, CorelDRAW assembly and design |
| presentation | 발표 제작팀 / PPT 제작팀 | Presentation story, slides, alignment and formatting |
| experiment | 실험 · 분석팀 | Notebook recording and data analysis/fitting as separate responsibilities within the same team |
| computation | 계산팀 | Code, compute jobs, diagnostics, numerical result interpretation |
| operations | 행정 · 일정팀 | Mail collection, administration and schedules |

Do not force this list when a verified user registry differs. An experiment's scientific analysis belongs to the data-analysis capability; producing its final formatted plot may separately belong to figures. Analyzing evidence from papers belongs to literature; reference verification and citation styling belong to the literature team's Paper Searcher (formerly Reference Manager); writing owns integration into prose. A presentation does not automatically require a new research, translation or data analysis task. A program name alone is not enough to route without understanding the intended outcome.

When no existing configuration exists, use the six-team fallback: paper-analysis, writing, figures, presentation, experiment-records, data-analysis. It implements the user's initial test specification, not an override of the established seven-team office. Do not create computation or operations teams if absent from a custom/fallback registry; leave such work Unassigned.

Vacant staff does not prevent a team-level Proposed assignment. Record staffing as unknown unless an actual staff configuration has been inspected. Do not infer a running worker, backend, model or folder from a role name. The dispatcher never edits the EXE's fixed seat configuration or `%LOCALAPPDATA%` office state.

Literature team has three logical roles: Paper Searcher (all discovery and citation verification), Paper Reader (individual paper analysis), and Paper Mapper (independent cross-paper maps from selected Reader JSON, verified reference entries and actual relation assessments; native storage deferred). Do not assign the retired separate Searcher role. Standalone Mapper CLI exists; actual execution requires source and host access. Preserve existing runtime identifiers until native migration.

Production Paper Mapper, direct or through @small-literature, is restricted to a verified installed/configured local Small Lab with working library/index integration. In web Chat mark Mapper deferred-local-only; provide Reader HTML/JSON and reference information for later import without a substitute cross-paper map.
