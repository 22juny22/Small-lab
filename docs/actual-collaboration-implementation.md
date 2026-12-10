# Actual collaboration implementation

Production writing now has separate registered specialist execution, author artifacts, independent requirement comparison, owner-specific correction, and re-review. Preview remains Preview-only.

Core: shared/collaboration/{engine.mjs,api-runner.mjs,cli.mjs,README.md}. Host Codex tooling and separately configured Responses API calls share the same durable state machine. AGENTS.md requires actual delegation instead of role simulation.

Native office reads the actual execution overlay every2seconds without overwriting saved employee configuration. Actual collaboration opens the trace panel. The panel shows original instructions, actual workers/tasks, artifacts, review issues and repeat rounds; its explicit start action requires API credentials and source text.

Validation:93 worker/writing/collaboration tests and21 core Dispatcher/registry tests passed. Native build/self-test passed. API routing tests use a mock transport and are not represented as live scientific work. A late-result terminal-state overwrite bug discovered during testing was fixed and retested.

Keep manuscript-specific drafts, evidence and execution reports in .small-lab-runs/, excluded from public code. No private proposal content is included in this generic implementation note. See docs/collaboration-ui.md and shared/collaboration/README.md for operation and limitations.
