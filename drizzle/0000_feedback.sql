CREATE TABLE feedback (
  id TEXT PRIMARY KEY NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Feature idea','Report a problem','Other')),
  message TEXT NOT NULL CHECK (length(message) BETWEEN 1 AND 1500),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
CREATE INDEX feedback_submitted_at ON feedback(submitted_at);
