import "server-only"
import { unstable_cache } from "next/cache"
import { createAdminClient } from "../supabase/admin"
import { normalizePopupDesign, type PopupDesign, type PopupStatus, type SitePopupData } from "./types"

// The pop-up on the site is cached under this tag; the admin actions
// revalidate it, so a change is visible at once
export const POPUP_TAG = "popup"

// Also refreshed on its own, for pop-ups that start or end
const REVALIDATE_SECONDS = 300

const COLUMNS = "id, name, design, isActive, startsAt, endsAt, createdAt, updatedAt"

export interface PopupRow {
  id: string
  name: string
  design: PopupDesign
  isActive: boolean
  startsAt: string | null
  endsAt: string | null
  createdAt: string
  updatedAt: string
}

// The table does not exist until migration 013 has run
export function isMissingTable(error: { code?: string } | null): boolean {
  return error?.code === "PGRST205" || error?.code === "42P01"
}

export class MissingPopupTableError extends Error {
  constructor() {
    super("De tabel voor pop-ups bestaat nog niet. Voer migratie 013_popups.sql uit in Supabase.")
  }
}

function toRow(row: Record<string, unknown>): PopupRow {
  return {
    id: String(row.id),
    name: String(row.name),
    design: normalizePopupDesign(row.design),
    isActive: Boolean(row.isActive),
    startsAt: (row.startsAt as string | null) ?? null,
    endsAt: (row.endsAt as string | null) ?? null,
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  }
}

// Newest first: when several pop-ups are live, the newest one is shown
export async function listPopups(): Promise<PopupRow[]> {
  const { data, error } = await createAdminClient()
    .from("Popup")
    .select(COLUMNS)
    .order("createdAt", { ascending: false })
  if (isMissingTable(error)) throw new MissingPopupTableError()
  if (error) throw new Error(error.message)
  return (data ?? []).map(toRow)
}

export async function getPopup(id: string): Promise<PopupRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const { data, error } = await createAdminClient().from("Popup").select(COLUMNS).eq("id", id).maybeSingle()
  if (isMissingTable(error)) throw new MissingPopupTableError()
  if (error) throw new Error(error.message)
  return data ? toRow(data) : null
}

export function isLive(row: Pick<PopupRow, "isActive" | "startsAt" | "endsAt">, now = Date.now()): boolean {
  return (
    row.isActive &&
    (!row.startsAt || new Date(row.startsAt).getTime() <= now) &&
    (!row.endsAt || new Date(row.endsAt).getTime() > now)
  )
}

// The pop-up the site shows now (the newest live one), or null
export function pickLivePopup(rows: PopupRow[], now = Date.now()): PopupRow | null {
  return rows.find((row) => isLive(row, now)) ?? null
}

const dateTimeFormatter = new Intl.DateTimeFormat("nl-BE", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Brussels",
})

// Status of every pop-up, by id. rows: all pop-ups, newest first.
export function popupStatuses(rows: PopupRow[]): Map<string, PopupStatus> {
  const now = Date.now()
  const winner = pickLivePopup(rows, now)
  const format = (iso: string) => dateTimeFormatter.format(new Date(iso))

  return new Map(
    rows.map((row): [string, PopupStatus] => {
      let status: Omit<PopupStatus, "isLive">
      if (!row.isActive) status = { label: "Uit", tone: "muted" }
      else if (row.startsAt && new Date(row.startsAt).getTime() > now)
        status = { label: `Gepland vanaf ${format(row.startsAt)}`, tone: "planned" }
      else if (row.endsAt && new Date(row.endsAt).getTime() <= now) status = { label: "Afgelopen", tone: "muted" }
      else if (winner && winner.id !== row.id)
        status = { label: `Verborgen: "${winner.name}" is nieuwer en gaat voor`, tone: "warning" }
      else status = { label: `Op de website${row.endsAt ? ` tot ${format(row.endsAt)}` : ""}`, tone: "live" }
      return [row.id, { ...status, isLive: winner?.id === row.id }]
    })
  )
}

async function loadSitePopup(): Promise<SitePopupData | null> {
  try {
    const { data, error } = await createAdminClient()
      .from("Popup")
      .select(COLUMNS)
      .eq("isActive", true)
      .order("createdAt", { ascending: false })
    if (error) throw new Error(error.message)

    const live = pickLivePopup((data ?? []).map(toRow))
    if (!live || !live.design.title) return null
    return { id: live.id, design: live.design, startsAt: live.startsAt, endsAt: live.endsAt }
  } catch (err) {
    // The pop-up must never break the site (e.g. migration not run yet)
    console.error("[popup] could not load the pop-up:", err)
    return null
  }
}

// For the site: cached, refreshed by the admin actions and every 5 minutes
export const getSitePopup = unstable_cache(loadSitePopup, ["site-popup"], {
  tags: [POPUP_TAG],
  revalidate: REVALIDATE_SECONDS,
})
