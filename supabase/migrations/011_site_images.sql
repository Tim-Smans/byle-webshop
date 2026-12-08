-- Editable site images for Art by Lé
--
-- Every photo on the site that is not an art piece (hero, logo, about,
-- maatwerk, collection covers, ...) has a fixed "slot". Admins can upload a
-- new photo for a slot or put back one that stood there before.
--
-- One row per photo that ever stood in a slot. The row with the latest
-- "activatedAt" is the photo shown now; without rows the site shows the
-- built-in default from the code.
--
-- Read and written on the server only (service role).
--
-- Run in the Supabase SQL editor after 010. Safe to run multiple times.

begin;

create table if not exists public."SiteImage" (
  "id"          uuid primary key default gen_random_uuid(),
  "slot"        text not null check ("slot" ~ '^[A-Za-z0-9._-]{1,100}$'),
  "url"         text not null check ("url" ~ '^(/images/|https://)'),
  -- When the photo first stood in this slot
  "createdAt"   timestamptz not null default now(),
  -- When the photo was last put (back) in this slot
  "activatedAt" timestamptz not null default now(),

  constraint "SiteImage_slot_url_key" unique ("slot", "url")
);

create index if not exists "SiteImage_slot_activatedAt_idx"
  on public."SiteImage" ("slot", "activatedAt" desc);

-- Service role only (no policies)
alter table public."SiteImage" enable row level security;

commit;
