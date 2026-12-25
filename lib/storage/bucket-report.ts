import "server-only"
import { createAdminClient } from "../supabase/admin"
import { CATEGORIES, type Category } from "./categories"

export { CATEGORIES, type Category }

export const IMAGES_BUCKET = "images"

// Files younger than this are never deleted: an admin may be busy creating an
// art piece (photos are uploaded first, the piece is saved afterwards)
export const RECENT_MS = 24 * 60 * 60 * 1000

export interface BucketFile {
  name: string
  size: number
  createdAt: string | null
  publicUrl: string
  category: Category
  // Too new to delete (see RECENT_MS)
  recent: boolean
}

export interface BucketReport {
  files: BucketFile[]
  totalSize: number
  byCategory: Record<Category, { count: number; size: number }>
}

// Tables that can point to a photo in the bucket, with their category.
// Whole rows are scanned, so photos in texts (markdown, JSON) count too.
const SOURCES: { table: string; orderBy: string; category: Category; optional?: boolean }[] = [
  { table: "Image", orderBy: "id", category: "artwork" },
  { table: "Collection", orderBy: "id", category: "collection" },
  { table: "OrderItem", orderBy: "id", category: "order" },
  { table: "ArtPiece", orderBy: "id", category: "other" },
  { table: "CvPage", orderBy: "id", category: "other" },
  { table: "SiteSetting", orderBy: "key", category: "other" },
  { table: "Announcement", orderBy: "id", category: "other" },
  // Photo in a pop-up (migration 013)
  { table: "Popup", orderBy: "id", category: "site", optional: true },
]

const PAGE = 1000

// Any link to a file in the images bucket (public, signed or transformed)
const BUCKET_LINK =
  /\/storage\/v1\/(?:object|render\/image)\/(?:public|sign|authenticated)\/images\/([^"'\s?#)\\<>]+)/g

export function fileNamesIn(text: string): string[] {
  const names: string[] = []
  for (const match of text.matchAll(BUCKET_LINK)) {
    try {
      names.push(decodeURIComponent(match[1]))
    } catch {
      names.push(match[1])
    }
  }
  return names
}

type Supabase = ReturnType<typeof createAdminClient>

async function fetchAll(supabase: Supabase, table: string, orderBy: string, columns = "*") {
  const rows: Record<string, unknown>[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .order(orderBy, { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw Object.assign(new Error(`${table}: ${error.message}`), { code: error.code })
    rows.push(...((data ?? []) as unknown as Record<string, unknown>[]))
    if (!data || data.length < PAGE) return rows
  }
}

// Every file in the bucket, also in folders
async function listBucket(supabase: Supabase, prefix = ""): Promise<Omit<BucketFile, "category" | "recent" | "publicUrl">[]> {
  const files: Omit<BucketFile, "category" | "recent" | "publicUrl">[] = []
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase.storage
      .from(IMAGES_BUCKET)
      .list(prefix, { limit: PAGE, offset, sortBy: { column: "name", order: "asc" } })
    if (error) throw new Error(`Opslag: ${error.message}`)

    for (const item of data ?? []) {
      const path = prefix ? `${prefix}/${item.name}` : item.name
      if (item.id === null) {
        // A folder
        files.push(...(await listBucket(supabase, path)))
      } else if (item.name !== ".emptyFolderPlaceholder") {
        files.push({
          name: path,
          size: Number(item.metadata?.size ?? 0),
          createdAt: item.created_at ?? null,
        })
      }
    }
    if (!data || data.length < PAGE) return files
  }
}

// Which file is used where. Throws when anything can't be read: then nothing
// may be deleted, because a photo in use could look unused.
export async function getBucketReport(): Promise<BucketReport> {
  const supabase = createAdminClient()
  const usage = new Map<string, Category>()
  const rank = (category: Category) => CATEGORIES.indexOf(category)

  const mark = (name: string, category: Category) => {
    const current = usage.get(name)
    if (current === undefined || rank(category) < rank(current)) usage.set(name, category)
    // Art pieces have a small version next to the photo: {uuid}.webp -> {uuid}-t.webp
    if (/\.webp$/.test(name) && !/-t\.webp$/.test(name)) {
      mark(name.replace(/\.webp$/, "-t.webp"), category)
    }
  }

  const [bucketFiles, ...sourceRows] = await Promise.all([
    listBucket(supabase),
    ...SOURCES.map((source) =>
      fetchAll(supabase, source.table, source.orderBy).catch((error) => {
        // Table not created yet: nothing in it can point to a photo either
        const code = (error as { code?: string }).code
        if (source.optional && (code === "PGRST205" || code === "42P01")) return []
        throw error
      })
    ),
  ])

  SOURCES.forEach((source, i) => {
    for (const row of sourceRows[i]) {
      for (const name of fileNamesIn(JSON.stringify(row))) mark(name, source.category)
    }
  })

  // Photos in support tickets
  try {
    for (const row of await fetchAll(supabase, "SupportTicket", "id", "images")) {
      for (const name of fileNamesIn(JSON.stringify(row))) mark(name, "support")
    }
  } catch (error) {
    // Table not created yet (migration 012): no ticket photos uploaded either
    const code = (error as { code?: string }).code
    if (code !== "PGRST205" && code !== "42P01") throw error
  }

  // Site photos: the newest per slot is shown now, the others are history
  let siteRows: Record<string, unknown>[] = []
  try {
    siteRows = await fetchAll(supabase, "SiteImage", "id", "slot, url, activatedAt")
  } catch (error) {
    // Table not created yet (migration 011): no site photos uploaded either
    const code = (error as { code?: string }).code
    if (code !== "PGRST205" && code !== "42P01") throw error
  }
  const currentPerSlot = new Map<string, { url: string; activatedAt: string }>()
  for (const row of siteRows) {
    const slot = String(row.slot)
    const current = currentPerSlot.get(slot)
    if (!current || String(row.activatedAt) > current.activatedAt) {
      currentPerSlot.set(slot, { url: String(row.url), activatedAt: String(row.activatedAt) })
    }
  }
  const currentUrls = new Set([...currentPerSlot.values()].map((current) => current.url))
  for (const row of siteRows) {
    const url = String(row.url)
    for (const name of fileNamesIn(url)) mark(name, currentUrls.has(url) ? "site" : "siteHistory")
  }

  const now = Date.now()
  const byCategory = Object.fromEntries(
    CATEGORIES.map((category) => [category, { count: 0, size: 0 }])
  ) as BucketReport["byCategory"]

  const files = bucketFiles.map((file): BucketFile => {
    const category = usage.get(file.name) ?? "unused"
    byCategory[category].count++
    byCategory[category].size += file.size
    const created = file.createdAt ? new Date(file.createdAt).getTime() : NaN
    return {
      ...file,
      category,
      // Unknown date: treat as recent, to be safe
      recent: Number.isNaN(created) || now - created < RECENT_MS,
      publicUrl: supabase.storage.from(IMAGES_BUCKET).getPublicUrl(file.name).data.publicUrl,
    }
  })

  return {
    files,
    totalSize: files.reduce((sum, file) => sum + file.size, 0),
    byCategory,
  }
}
