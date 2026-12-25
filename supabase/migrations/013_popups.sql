-- Pop-ups for Art by Lé
--
-- A pop-up that opens on the site after a few seconds, e.g. to announce an
-- expo. The admin designs it completely (texts, colors, photo, button) under
-- Admin > Pop-up. The default: the layout of the BALANS expo pop-up in the
-- colors and fonts of the website.
--
-- Several pop-ups can be planned; the site shows at most one at a time: the
-- newest active pop-up whose period has started and not ended yet.
--
-- "design" holds everything the visitor sees and how often (see
-- lib/popup/types.ts); it is validated by the server before saving.
--
-- Read and written on the server only (service role).
--
-- Run in the Supabase SQL editor after 012. Safe to run multiple times.

begin;

create table if not exists public."Popup" (
  "id"        uuid primary key default gen_random_uuid(),
  -- Only for the admin, e.g. "BALANS expo april 2027"
  "name"      text not null check (char_length("name") between 1 and 80),
  "design"    jsonb not null,
  "isActive"  boolean not null default false,
  "startsAt"  timestamptz,
  "endsAt"    timestamptz,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),

  constraint "Popup_dates_check" check (
    "startsAt" is null or "endsAt" is null or "startsAt" < "endsAt"
  )
);

create index if not exists "Popup_createdAt_idx" on public."Popup" ("createdAt" desc);

drop trigger if exists "Popup_updated_at" on public."Popup";
create trigger "Popup_updated_at"
  before update on public."Popup"
  for each row execute function public.set_updated_at();

-- Service role only (no policies)
alter table public."Popup" enable row level security;

-- The BALANS expo pop-up, switched off: check it in the admin, then switch it on.
-- Disappears by itself after 11 April 2027 (Belgian time).
insert into public."Popup" ("id", "name", "design", "isActive", "endsAt")
values (
  '6b1f6c2e-2f43-4c1a-9d1e-3a5b0c8e7d21',
  'BALANS expo april 2027',
  '{
    "wordmark": "Art by Lé",
    "kicker": "Open expo · Nieuwe collectie",
    "title": "BALANS",
    "subtitle": "Harmonie in verscheidenheid",
    "date": "10 & 11 april 2027",
    "time": "11–18 u · Vrije inloop",
    "intro": "Ontdek een nieuwe collectie mixed media schilderijen waarin textuur, gevoel, contrast, rust en beweging samenkomen.",
    "venue": "Kunsthuis K266",
    "address": "Kapellei 266 · Halle-Zoersel",
    "ctaLabel": "Bekijk de locatie",
    "ctaUrl": "https://www.google.com/maps/search/?api=1&query=Kunsthuis%20K266%2C%20Kapellei%20266%2C%20Halle-Zoersel%2C%20Belgi%C3%AB",
    "signature": "Kunst die je niet alleen ziet, maar ook beleeft.",
    "imageUrl": null,
    "imageAlt": "",
    "imagePlacement": "below-header",
    "colors": {
      "headerBackground": "#FCEED1",
      "headerText": "#6B4426",
      "title": "#CC4B1B",
      "accent": "#AC4E16",
      "background": "#FFF8EC",
      "text": "#6B4426",
      "highlight": "#15474C",
      "button": "#15474C",
      "buttonText": "#E0A247"
    },
    "font": "site",
    "corners": "rounded",
    "showFrame": true,
    "showOrnament": true,
    "delaySeconds": 3,
    "frequency": "session",
    "frequencyDays": 7,
    "pages": "all"
  }'::jsonb,
  false,
  '2027-04-12T00:00:00+02:00'
)
on conflict ("id") do nothing;

-- An earlier version of this migration stored the BALANS pop-up with the
-- concept colors (main, accent, background, highlight) and Georgia. Give it
-- the style of the website, as long as it was not saved from the admin since
-- (then the colors are in the new format and are left alone).
update public."Popup"
set "design" = "design" || '{
  "colors": {
    "headerBackground": "#FCEED1",
    "headerText": "#6B4426",
    "title": "#CC4B1B",
    "accent": "#AC4E16",
    "background": "#FFF8EC",
    "text": "#6B4426",
    "highlight": "#15474C",
    "button": "#15474C",
    "buttonText": "#E0A247"
  },
  "font": "site",
  "corners": "rounded"
}'::jsonb
where "id" = '6b1f6c2e-2f43-4c1a-9d1e-3a5b0c8e7d21'
  and not ("design" -> 'colors' ? 'headerBackground');

commit;
