"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { isAdmin } from "@/lib/auth/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { SOLD_COLLECTION_ID } from "@/lib/services/art-piece-service";
import { SITE_IMAGES_TAG } from "@/lib/site-images/site-images";
import { collectionPhotoSlot } from "@/lib/collections/photo-slot";

const COLLECTION_TABLE = "Collection";
const TITLE_MAX = 100;
const DESCRIPTION_MAX = 1000;

export interface CollectionInput {
  title: string;
  description: string;
}

async function assertAdmin() {
  if (!(await isAdmin())) throw new Error("Unauthorized");
}

function validate(input: CollectionInput) {
  const title = input.title.trim().replace(/\s+/g, " ");
  const description = input.description.trim().replace(/\r\n/g, "\n");
  if (!title) throw new Error("Vul een naam in.");
  if (title.length > TITLE_MAX) throw new Error(`De naam mag maximaal ${TITLE_MAX} tekens lang zijn.`);
  if (description.length > DESCRIPTION_MAX) {
    throw new Error(`De beschrijving mag maximaal ${DESCRIPTION_MAX} tekens lang zijn.`);
  }
  return { title, description };
}

// Homepage, gallery and the art piece form read collections in the browser;
// only the admin pages are rendered on the server
function refresh() {
  revalidatePath("/admin/collecties");
  revalidatePath("/admin");
}

// Returns the id of the new collection, so its photo can be chosen right away
export async function createCollection(input: CollectionInput): Promise<string> {
  await assertAdmin();

  const row = validate(input);
  const supabase = createAdminClient();

  // New collections go last
  const { data: last, error: lastError } = await supabase
    .from(COLLECTION_TABLE)
    .select("index")
    .not("index", "is", null)
    .order("index", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lastError) throw new Error(lastError.message);

  // thumbnailUrl keeps its database default until a photo is chosen
  const { data, error } = await supabase
    .from(COLLECTION_TABLE)
    .insert({ ...row, index: (last?.index ?? 0) + 1 })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  refresh();
  return data.id as string;
}

export async function updateCollection(id: string, input: CollectionInput): Promise<void> {
  await assertAdmin();

  const { error, count } = await createAdminClient()
    .from(COLLECTION_TABLE)
    .update(validate(input), { count: "exact" })
    .eq("id", id);
  if (error) throw new Error(error.message);
  if (!count) throw new Error("Deze collectie bestaat niet meer.");

  refresh();
}

// Moves the collection one place up (-1) or down (1) and numbers all
// collections 1, 2, 3, ... again (collections made elsewhere have no number)
export async function moveCollection(id: string, direction: -1 | 1): Promise<void> {
  await assertAdmin();

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from(COLLECTION_TABLE)
    .select("id, index")
    .order("index", { ascending: true, nullsFirst: false })
    .order("title", { ascending: true });
  if (error) throw new Error(error.message);

  const ids = (data ?? []).map((row) => row.id as string);
  const from = ids.indexOf(id);
  const to = from + direction;
  if (from === -1) throw new Error("Deze collectie bestaat niet meer.");
  if (to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];

  const current = new Map((data ?? []).map((row) => [row.id as string, row.index as number | null]));
  const changes = ids
    .map((collectionId, i) => ({ id: collectionId, index: i + 1 }))
    .filter((row) => current.get(row.id) !== row.index);

  const results = await Promise.all(
    changes.map((row) => supabase.from(COLLECTION_TABLE).update({ index: row.index }).eq("id", row.id))
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);

  refresh();
}

// Only an empty collection can be deleted: art pieces must belong to one
export async function deleteCollection(id: string): Promise<void> {
  await assertAdmin();

  if (id === SOLD_COLLECTION_ID) {
    throw new Error("Deze collectie kan niet verwijderd worden: verkochte werken komen er automatisch in.");
  }

  const supabase = createAdminClient();
  const { count, error: countError } = await supabase
    .from("ArtPiece")
    .select("id", { count: "exact", head: true })
    .eq("collectionId", id);
  if (countError) throw new Error(countError.message);
  if (count) {
    throw new Error(
      `Er ${count === 1 ? "zit nog 1 kunstwerk" : `zitten nog ${count} kunstwerken`} in deze collectie. Verplaats ${count === 1 ? "het" : "ze"} eerst naar een andere collectie.`
    );
  }

  const { error } = await supabase.from(COLLECTION_TABLE).delete().eq("id", id);
  if (error) throw new Error(error.message);

  // Forget the photos of this collection, so the storage cleanup sees them as unused
  const { error: imageError } = await supabase
    .from("SiteImage")
    .delete()
    .eq("slot", collectionPhotoSlot(id));
  if (imageError) console.error("Removing collection photos failed", imageError);

  revalidateTag(SITE_IMAGES_TAG, { expire: 0 });
  refresh();
}
