"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { isAdmin } from "@/lib/auth/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMissingTable, MissingPopupTableError, POPUP_TAG } from "@/lib/popup/popup";
import { isValidPopupLink, normalizePopupDesign, POPUP_LIMITS, type PopupDesign } from "@/lib/popup/types";
import { brusselsLocalToIso } from "@/lib/shop/brussels-time";

const TABLE = "Popup";

export interface PopupInput {
  name: string;
  design: PopupDesign;
  isActive: boolean;
  // "2027-04-11T23:59" in Belgian time, or empty
  startsAt: string;
  endsAt: string;
}

async function assertAdmin() {
  const authorized = await isAdmin();
  if (!authorized) throw new Error("Unauthorized");
}

// The pop-up is in the root layout: show the change right away
function refresh(id?: string) {
  revalidateTag(POPUP_TAG, { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/admin/popup");
  if (id) revalidatePath(`/admin/popup/${id}`);
}

function fail(error: { code?: string; message: string } | null) {
  if (isMissingTable(error)) throw new MissingPopupTableError();
  if (error) throw new Error(error.message);
}

// Only photos uploaded through the admin (createImageUploadUrls) are accepted
function imagePrefix(): string {
  const { data } = createAdminClient().storage.from("images").getPublicUrl("");
  return data.publicUrl.endsWith("/") ? data.publicUrl : `${data.publicUrl}/`;
}

function validate(input: PopupInput) {
  const name = String(input.name ?? "").trim().replace(/\s+/g, " ");
  if (!name) throw new Error("Geef de pop-up een naam (alleen voor jezelf).");
  if (name.length > POPUP_LIMITS.name) throw new Error(`De naam mag maximaal ${POPUP_LIMITS.name} tekens lang zijn.`);

  const rawLink = String(input.design?.ctaUrl ?? "").trim();
  if (!isValidPopupLink(rawLink)) {
    throw new Error("De link van de knop begint met / (een pagina van de webshop) of met https://.");
  }

  const design = normalizePopupDesign(input.design);
  if (!design.title) throw new Error("Vul een titel in.");
  if (design.ctaUrl && !design.ctaLabel) throw new Error("Geef de knop een tekst, of maak de link leeg.");

  if (design.imageUrl) {
    const prefix = imagePrefix();
    if (!design.imageUrl.startsWith(prefix) || !/^[A-Za-z0-9_-]+\.webp$/.test(design.imageUrl.slice(prefix.length))) {
      throw new Error("Ongeldige foto. Upload de foto opnieuw.");
    }
  }

  const startsAt = input.startsAt ? brusselsLocalToIso(input.startsAt) : null;
  const endsAt = input.endsAt ? brusselsLocalToIso(input.endsAt) : null;
  if ((input.startsAt && !startsAt) || (input.endsAt && !endsAt)) throw new Error("Ongeldige datum.");
  if (startsAt && endsAt && startsAt >= endsAt) throw new Error("Het einde ligt vóór het begin.");

  return { name, design, isActive: Boolean(input.isActive), startsAt, endsAt };
}

// Creates the pop-up when id is null, otherwise updates it. Returns its id.
export async function savePopup(id: string | null, input: PopupInput): Promise<string> {
  await assertAdmin();
  const row = validate(input);
  const supabase = createAdminClient();

  if (id) {
    const { error } = await supabase.from(TABLE).update(row).eq("id", id);
    fail(error);
    refresh(id);
    return id;
  }

  const { data, error } = await supabase.from(TABLE).insert(row).select("id").single();
  fail(error);
  refresh();
  return data!.id as string;
}

export async function setPopupActive(id: string, isActive: boolean): Promise<void> {
  await assertAdmin();
  const { error } = await createAdminClient().from(TABLE).update({ isActive }).eq("id", id);
  fail(error);
  refresh(id);
}

// A copy, switched off, to start a new pop-up from an existing one
export async function duplicatePopup(id: string): Promise<string> {
  await assertAdmin();
  const supabase = createAdminClient();

  const { data: original, error } = await supabase.from(TABLE).select("name, design").eq("id", id).single();
  fail(error);

  const name = `${original!.name} (kopie)`.slice(0, POPUP_LIMITS.name);
  const { data, error: insertError } = await supabase
    .from(TABLE)
    .insert({ name, design: normalizePopupDesign(original!.design), isActive: false })
    .select("id")
    .single();
  fail(insertError);

  refresh();
  return data!.id as string;
}

export async function deletePopup(id: string): Promise<void> {
  await assertAdmin();
  const { error } = await createAdminClient().from(TABLE).delete().eq("id", id);
  fail(error);
  refresh(id);
}
