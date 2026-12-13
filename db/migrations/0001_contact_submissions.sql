-- 0001: contact_submissions (moved from Supabase to Neon Postgres).
-- Same shape as the Supabase table, so .restore_contact_submissions.sql
-- (the 11 historical rows) can be applied after it unchanged.
-- Written to by POST /api/contact only. Revert: 0001_contact_submissions.down.sql

CREATE TABLE IF NOT EXISTS public.contact_submissions (
    id               uuid DEFAULT gen_random_uuid() NOT NULL,
    name             text,
    "submitterEmail" text,
    subject          text,
    message          text,
    created_at       timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT contact_submissions_pkey PRIMARY KEY (id)
);
