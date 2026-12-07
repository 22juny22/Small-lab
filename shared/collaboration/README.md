# Actual multi-agent writing execution

Two execution adapters use the same persistent state machine:

1. Codex bridge: the coordinator launches real separate specialist agents through the host collaboration tools, records observed IDs and actual artifacts, returns reviewer issues to the owning specialist, and submits the revised artifact for a separate review. AGENTS.md requires this for production multi-role work. The coordinator must keep heartbeat fresh while tools run. No synthetic session identity substitutes for an actual launch.


Bridge commands: `task RUN-ID input.json`, `start RUN-ID input.json`, `complete RUN-ID input.json`, `review RUN-ID input.json`, `fail RUN-ID input.json`, `heartbeat RUN-ID`, `show RUN-ID`, `list`. For exact fields read engine.mjs; use only actual tool receipts for agent_id. Artifacts are immutable text files plus SHA-256; each revision makes a new writer artifact. A review must reference the latest writer artifact, come from a distinct reviewer identity, and cover every original requirement exactly once with evidence excerpts. Critical/Major open issues or missing/unresolved requirements prevent pass. Round exhaustion is blocked, not success. A failed/blocked/completed run cannot be changed by a late concurrent result.

State is private under .small-lab-runs/collaboration. CLI mutations use an exclusive lock and atomic writes. A crash can leave write.lock; inspect state and live processes before manually removing a confirmed abandoned lock. No automatic removal risks concurrent mutation. Interrupted API runs are not silently replayed; recovery must inspect saved response/artifact receipts.

EXE status overlay reads current.json every2seconds, showing real task/agent records, without overwriting saved employee configuration. Active snapshots older than90seconds display disconnected, not fictitious progress. Panel: `powershell -ExecutionPolicy Bypass -File scripts/start-workers.ps1 -Worker collaboration`. User task text, source paths, task prompts, dependency links, actual identities, artifact hashes, review issues and repeat rounds remain reviewable. API token counts come from actual response usage; host Codex tools with no token receipt contribute no invented count.

Preview dispatcher remains Preview-only. This runner is an explicit separate production entry point. Manuscript reviewer is not a new team-leader compliance agent; it reviews the actual original requirements as part of the user-authorized production loop. Independent agent review does not equal human scientific validation.
