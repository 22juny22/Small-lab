# Office state contract v1

The Windows app stores JSON at `%LOCALAPPDATA%\SmallLab\office-state.json`, or at the path explicitly supplied with `SmallLab.exe --state <absolute-path>`. It polls for external changes every two seconds. Use `scripts/update-office.ps1` from the repository root for updates. Preserve all other members and fields; do not publish personal state or task briefs to GitHub.

The root contains `Version: 1` and `Members`, exactly 25 unique seat records. IDs are `writing-0..4`, `figures-0..3`, `presentation-0..2`, `experiment-0..2`, `computation-0..2`, `literature-0..2`, `operations-0..2`, and `manager`. Keep `Team` and `Role` unchanged.

Each member has `Id`, `Name`, `Role`, `Team`, `Active` (boolean), `Backend` (`Chat` or `Codex`), `Model`, `Folder`, `Status`, `Task`, and `Location`.

| Status | Meaning |
| --- | --- |
| idle | No running task |
| working | Observed active execution; manual setting in the UI is a user assertion |
| waiting | Awaiting input, dependency, or user decision |
| blocked | Execution cannot proceed; describe the cause in Task |
| done | Validated task completed |

| Location | Meaning |
| --- | --- |
| desk | Own seat |
| meeting | Joint review room |
| approval | Coordinator room for a decision |
| handoff | Corridor for result transfer |

Backend and Model are preferences until a real integration confirms them. The app always discloses that AI execution is not connected. Movement consumes no model calls. Store credentials nowhere in this JSON.
