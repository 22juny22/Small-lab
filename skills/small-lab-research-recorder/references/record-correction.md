# record correction

Correct only an explicitly mistaken value. Require target_kind, target_id, field, replacement value, reason and exact source. Preserve old/new values and source/time in revision history plus append-only transactional journal. A new measured condition or future plan must not use correction. A revised record does not erase its original source. Replay of an identical batch is idempotent; repeating a source ID with different raw text is an error. Changes that affect scientific conclusions require the responsible specialist/user rather than silently strengthening a claim.
