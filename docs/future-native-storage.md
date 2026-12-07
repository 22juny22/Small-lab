# Deferred native installer and shared local workspace

Marker: **SMALLLAB_NATIVE_STORAGE_V1**
Status: **DEFERRED — requirements recorded, not implemented**.
Recorded 2026-12-07 at the user's request. Reopen this record before any future Windows EXE, installer, storage settings, local credential, or workspace integration task. This is a development backlog item, not permission to install software, migrate data, access credentials, or run external services now.

## User intent

Make Small Lab an installable Windows application with a user-configurable local storage location rather than a collection of transient per-chat/per-repository work folders. All staff should share a persistent research workspace: paper analysis HTML outputs, source/material mappings, mail collection configuration, research notes, writing profiles and manuscript/project artifacts survive closing the application, restart, and normal upgrades. A style reference may be analyzed in one task and its task-scoped profile retained with that task; an explicitly approved personal style can be retrieved by Korean/English writers in later tasks. Preserve the existing distinction between one-time style matching and permanent approved preference. The user asked to record this for later implementation only.

## Proposed Windows layout (illustrative, not finalized)

- Application/install root: e.g. C:\Program Files\Small Lab\, or per-user installation folder selected by installer. EXE, runtime dependencies, read-only packaged skills, version manifest and updater. Do not require admin rights to write research artifacts.
- Configuration: e.g. %LOCALAPPDATA%\SmallLab\config\, storing the selected data-root path, non-secret settings, schema version and credential references. Support user selection of a writable directory on C: or another drive. Distinguish install location from data location and do not hard-code a drive.
- Shared data root: e.g. D:\SmallLabData\ or %LOCALAPPDATA%\SmallLab\data\; all workers resolve the same configured root through a central path resolver. Example subdirectories below are proposals; preserve existing IDs, database schemas and files when adapting them.

```text
SmallLabData/
  library/           paper IDs, PDFs (when authorized), SI, source metadata
    analyses/        interactive HTML, semantic graph JSON, figure assets, locators
  projects/          project IDs, drafts, figures, analysis outputs, exports
  writing/
    styles/          Korean/English candidate and approved profiles, provenance
  records/           research notebook, experiments, scheduler/task records
  mail/              permitted mail summaries, collection/sync state, non-secret config
  state/             shared database and manifests
  runs/              immutable handoffs, receipts, versioned run artifacts
  logs/              redacted diagnostic logs
  backups/           user-controlled backups (private)
```

Do not store actual API keys, access/refresh tokens, or passwords in that tree as plaintext, in HTML, log files, skill prompts, repository, or exported backups. Use Windows Credential Manager/DPAPI or another appropriate OS-protected credential store after reviewing current integration and authentication requirements. Retain only opaque credential identifiers and non-secret config in the workspace. Preserve existing Dooray encrypted credentials and legacy identity; do not request, expose, decrypt or copy them merely to migrate. Mail scope and read-only behavior remain as currently authorized. This requirement is about mail/other service integration credentials, not introducing an unsupported API-key billing backend or replacing existing ChatGPT/Codex authorization.

## Functional requirements

- Installer/settings: choose install and data locations, show actual resolved paths, validate writability and available capacity, expose Open Data Folder and change location with confirmation and verified migration. Separate program updates/uninstall from user data. Default preserve data on uninstall; explicit confirmation for deletion.
- Unified storage: central resolver for EXE, worker CLIs, collaboration/pipeline, Scientific Reader, Reference Manager, scheduler, recorder, future analysis/figure/PPT/computation staff; no duplicate databases or per-role guessed paths. Use existing stable project/manuscript/experiment/reference IDs, file provenance, versions and access rules.
- Literature library: save generated HTML plus semantic graph JSON and required assets, actual source locators and access status; link original PDF/SI where available and authorized. Browse/search reports by title, DOI, project, date and IDs; reopen offline and reuse verified evidence in subsequent work. Avoid unnecessary copies of papers and do not upload private documents. Keep HTML security and offline rendering constraints.
- Writing styles: keep task-scoped style analysis/reference IDs and applied rules with each run; keep reusable language/genre/project-specific candidate and approved profiles separately, with provenance, version and approval state. Explicit one-time matching applies without permanent approval; never silently promote candidate to approved. Writers retrieve the relevant approved style at intake and run style analysis before drafting/revising/compressing if requested. Support view/edit/approve/remove profiles in the native interface later. Preserve canonical shared style guide and precedence.
- Research and operations: preserve original source and derived records, notebook history, task status, mail collection checkpoints and synchronization mappings. Maintain existing read-only/approval constraints, idempotency and audit history. Preserve actual model/worker identity, source revision, run state and receipts; do not fabricate activity.
- Lifecycle: atomic or transactional writes, concurrent access protection, crash recovery, versioned schema migrations, backups/export/restore, storage usage visibility and explicit retention/deletion rules. Ensure secrets are redacted; no runtime data in public GitHub or automatically transmitted to cloud. Cloud inference remains subject to authorized provider and actual data transmission.

## Existing integration points to inspect before coding

- `shared/workers/store.mjs`: current stateRoot() uses SMALL_LAB_DATA_DIR, then existing LOCALAPPDATA/SmallLab/workers/workers.sqlite, then project .small-lab-runs/workers. Reuse/migrate this state rather than creating a second database; consider SQLite WAL/consistent backup.
- `shared/scientific-writing/workspace.mjs`, writing-profile records, `bilingual-writer-v2.md`, `pipeline/`: existing manuscript versioning, style provenance/approval, task-scoped writer_workflow and receipts. Preserve semantics and compatibility.
- `shared/scientific-reading/resources/references/interactive-html.md`: existing offline HTML/graph/figure output contract; preserve source mapping, security and actual verification status.
- `skills/small-lab-scheduler/SKILL.md`, `skills/small-lab-research-recorder/SKILL.md`, existing verified legacy operations: respect local credential identity, approved sync and historical records.
- `shared/collaboration/`, `shared/smalllab-entry/`, `app/SmallLab.cs`, build/update scripts and `docs/chat-mode.md`: inspect actual current path resolution and authorization before making changes; do not assume all subsystems already share one root.

## Future acceptance checks

1. Clean install with user-selected data location, non-admin write access, persistence after restart and successful upgrade.
2. Generate/reopen a Reader HTML and graph from the local library; source/asset associations remain usable offline.
3. Save a task-scoped style profile, approve a separate reusable profile, restart, and confirm the correct writer retrieves and applies it; unapproved profiles do not become permanent defaults.
4. Configure mail integration on the real authorized Windows host with OS-protected credentials, verify read-only collection and restart behavior without exposing secrets; retain existing verified legacy setup.
5. Migrate an existing workspace to a new path with verified backup, preserve IDs/history and handle failure without losing data; check no duplicate state roots are active.
6. Check program upgrade/uninstall does not overwrite user data, public repository contains no private runtime files or secrets, and all staff use the configured shared root.

## Reopen checklist for future agent

Search marker SMALLLAB_NATIVE_STORAGE_V1 and read this entire document before proposing or changing installer/EXE/storage. Check the latest repository, real host capabilities and user requirements. Confirm installer mechanism, defaults, migration strategy and credential backend when implementation is authorized; these details are proposed, not locked. Track each acceptance check as implemented/tested/unverified. Keep this marker until actual implementation and verification are complete. No work is scheduled or promised by this note.
