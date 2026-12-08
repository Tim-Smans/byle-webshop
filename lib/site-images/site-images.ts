import "server-only"
import { unstable_cache } from "next/cache"
import { createAdminClient } from "../supabase/admin"

// The current photo per slot is cached under this tag; the admin actions
// revalidate it so a change is visible at once.
export const SITE_IMAGES_TAG = "site-images"

export type SiteImageMap = Record<string, string>

// Slot -> url of the photo shown now (only slots an admin has changed)
async function loadSiteImages(): Promise<SiteImageMap> {
  const { data, error } = await createAdminClient()
    .from("SiteImage")
    .select("slot, url, activatedAt")
    .order("activatedAt", { ascending: false })
  if (error) throw new Error(error.message)

  const images: SiteImageMap = {}
  for (const row of data ?? []) {
    // Newest first: the first row per slot is the current photo
    if (!(row.slot in images)) images[row.slot] = row.url
  }
  return images
}

const getCachedSiteImages = unstable_cache(loadSiteImages, ["site-images"], {
  tags: [SITE_IMAGES_TAG],
  revalidate: 3600,
})

export async function getSiteImages(): Promise<SiteImageMap> {
  try {
    return await getCachedSiteImages()
  } catch (error) {
    // Never break the site over this (and don't cache the failure):
    // fall back to the built-in photos
    console.error("Loading site images failed", error)
    return {}
  }
}
