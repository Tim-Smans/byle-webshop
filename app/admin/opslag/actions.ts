"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { isAdmin } from "@/lib/auth/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { fileNamesIn, getBucketReport, IMAGES_BUCKET, type Category } from "@/lib/storage/bucket-report";
import { SITE_IMAGES_TAG } from "@/lib/site-images/site-images";

export interface DeleteResult {
  deleted: number;
  freedBytes: number;
  // Asked for, but (no longer) deletable: in use again, too recent or gone
  skipped: number;
}

const BATCH = 100;

type Supabase = ReturnType<typeof createAdminClient>;

// Deletes the given files, but only those that are (still) in the given
// category and not recent. The server checks everything again: what the
// browser sends is only a wish list.
async function deleteFiles(
  names: string[],
  category: Category,
  beforeRemove?: (supabase: Supabase, names: Set<string>) => Promise<void>
): Promise<DeleteResult> {
  if (!(await isAdmin())) throw new Error("Unauthorized");
  if (!Array.isArray(names) || names.some((name) => typeof name !== "string")) {
    throw new Error("Ongeldige lijst.");
  }

  const report = await getBucketReport();
  const wanted = new Set(names);
  const deletable = report.files.filter(
    (file) => wanted.has(file.name) && file.category === category && !file.recent
  );

  const supabase = createAdminClient();
  if (deletable.length > 0 && beforeRemove) {
    await beforeRemove(supabase, new Set(deletable.map((file) => file.name)));
  }

  for (let i = 0; i < deletable.length; i += BATCH) {
    const { error } = await supabase.storage
      .from(IMAGES_BUCKET)
      .remove(deletable.slice(i, i + BATCH).map((file) => file.name));
    if (error) throw new Error(error.message);
  }

  revalidatePath("/admin/opslag");
  revalidatePath("/admin");

  return {
    deleted: deletable.length,
    freedBytes: deletable.reduce((sum, file) => sum + file.size, 0),
    skipped: names.length - deletable.length,
  };
}

// Photos that are used nowhere on the site
export async function deleteUnusedFiles(names: string[]): Promise<DeleteResult> {
  return deleteFiles(names, "unused");
}

// Site photos that only stood somewhere before: also removed from the popup
// history (first, so the popup never shows a photo that is gone)
export async function deleteSiteImageHistory(names: string[]): Promise<DeleteResult> {
  return deleteFiles(names, "siteHistory", async (supabase, gone) => {
    const { data, error } = await supabase.from("SiteImage").select("id, url");
    if (error) throw new Error(error.message);

    const ids = (data ?? [])
      .filter((row) => fileNamesIn(row.url).some((name) => gone.has(name)))
      .map((row) => row.id);
    for (let i = 0; i < ids.length; i += BATCH) {
      const { error: deleteError } = await supabase
        .from("SiteImage")
        .delete()
        .in("id", ids.slice(i, i + BATCH));
      if (deleteError) throw new Error(deleteError.message);
    }

    revalidateTag(SITE_IMAGES_TAG, { expire: 0 });
  });
}
