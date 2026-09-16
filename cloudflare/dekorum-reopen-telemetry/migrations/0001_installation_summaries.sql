CREATE TABLE IF NOT EXISTS installation_summaries (
  installation_hash TEXT PRIMARY KEY NOT NULL CHECK (length(installation_hash) = 64),
  first_seen INTEGER NOT NULL CHECK (first_seen >= 0),
  last_seen INTEGER NOT NULL CHECK (last_seen >= first_seen),
  last_counted_reopen INTEGER NOT NULL CHECK (last_counted_reopen >= first_seen),
  reopen_count INTEGER NOT NULL CHECK (reopen_count >= 1),
  last_app_version TEXT NOT NULL CHECK (length(last_app_version) BETWEEN 1 AND 20),
  last_build TEXT NOT NULL CHECK (length(last_build) BETWEEN 1 AND 20),
  tier TEXT NOT NULL CHECK (tier = 'free')
) STRICT;

CREATE INDEX IF NOT EXISTS installation_summaries_last_seen_idx
  ON installation_summaries (last_seen);
