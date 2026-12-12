-- Support tickets for Art by Lé
--
-- From the admin portal (Support) a problem or question about the webshop can
-- be reported, with photos (e.g. screenshots). Every new ticket is mailed to
-- the developer. A ticket can be edited and moved through its statuses.
--
-- Photos are stored in the "images" bucket; their public URLs are kept in
-- "images", so the storage cleanup sees them as used.
--
-- Read and written on the server only (service role).
--
-- Run in the Supabase SQL editor after 011. Safe to run multiple times.

begin;

create table if not exists public."SupportTicket" (
  "id"          uuid primary key default gen_random_uuid(),
  -- Short number to talk about a ticket: #1, #2, ...
  "number"      integer generated always as identity unique,
  "title"       text not null check (char_length("title") between 1 and 200),
  "description" text not null check (char_length("description") between 1 and 10000),
  "status"      text not null default 'open'
                check ("status" in ('open', 'in_progress', 'waiting', 'resolved', 'closed')),
  "images"      text[] not null default '{}'
                check (cardinality("images") <= 10),
  "createdAt"   timestamptz not null default now(),
  "updatedAt"   timestamptz not null default now(),
  -- When the notification mail to the developer went out; null when it failed
  "emailSentAt" timestamptz
);

create index if not exists "SupportTicket_status_idx" on public."SupportTicket" ("status");
create index if not exists "SupportTicket_createdAt_idx" on public."SupportTicket" ("createdAt" desc);

drop trigger if exists "SupportTicket_updated_at" on public."SupportTicket";
create trigger "SupportTicket_updated_at"
  before update on public."SupportTicket"
  for each row execute function public.set_updated_at();

-- Service role only (no policies)
alter table public."SupportTicket" enable row level security;

commit;
