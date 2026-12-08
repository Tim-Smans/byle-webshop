"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { isAdmin } from "@/lib/auth/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE_IMAGES_TAG } from "@/lib/site-images/site-images";

const SLOT = /^[A-Za-z0-9._-]{1,100}$/;
// Built-in photos from /public/images, or uploaded / external photos
const URL_PATTERN = /^(\/images\/[A-Za-z0-9._-]+|https:\/\/\S+)$/;

export interface SiteImageHistoryItem {
  url: string;
  createdAt: string;
  activatedAt: string;
}

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Unauthorized");
}

function checkSlot(slot: string) {
  if (!SLOT.test(slot)) throw new Error("Ongeldige fotolocatie.");
}

// Every photo that stood in this slot, newest first
export async function getSiteImageHistory(slot: string): Promise<SiteImageHistoryItem[]> {
  await requireAdmin();
  checkSlot(slot);

  const { data, error } = await createAdminClient()
    .from("SiteImage")
    .select("url, createdAt, activatedAt")
    .eq("slot", slot)
    .order("createdAt", { ascending: false });
  if (error) throw new Error(error.message);

  return data ?? [];
}

// Shows this photo in the slot: a new upload, or one that stood there before
export async function activateSiteImage(slot: string, url: string): Promise<void> {
  await requireAdmin();
  checkSlot(slot);
  if (!URL_PATTERN.test(url)) throw new Error("Ongeldige foto.");

  const { error } = await createAdminClient()
    .from("SiteImage")
    .upsert(
      { slot, url, activatedAt: new Date().toISOString() },
      { onConflict: "slot,url" }
    );
  if (error) throw new Error(error.message);

  // The photos are on every page (logo): show the change right away
  revalidateTag(SITE_IMAGES_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}
