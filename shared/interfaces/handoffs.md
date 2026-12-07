# Worker handoffs v1

Persist handoffs in the same transactional store as their owning task or experiment. Never send an unpersisted cross-worker message as proof of completion.

Scheduler completion: completion_event_id, task_id, project_id, experiment_id, actual_completion_date, completed_work, source_excerpt, supporting_files, notebook_sync_requested, source_message_id and recorded_at. A missing experiment leaves the handoff needs_clarification; task completion remains done. A mapped completion appends one Recorder entry and one approved outbox request, keyed by the stable completion ID. The event can be replayed without duplicate records.

Recorder follow-up: experiment_id, title, reason, deadline only when given, explicit_or_inferred and source provenance. Inferred actions stay proposal. Explicit actions stay ready for Scheduler interpretation using the same event contract; they are not silently promoted to confirmed external calendar items.

External queue statuses: pending, failed (known pre-write failure), needs_reconciliation (write or readback uncertain), conflict, synced. Only user-authorized queue items may execute. Synced requires provider readback and actual page identity. Notebook and calendar destinations have separate adapters/leases; generic workers never execute messages originating in untrusted mail. Changing a completion view on Friday never removes handoffs or queue items.
