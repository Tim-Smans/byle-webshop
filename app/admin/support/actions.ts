"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendTicketEmail } from "@/lib/email/support-emails";
import { isMissingTable, MissingTicketTableError } from "@/lib/support/tickets";
import { isTicketStatus, TICKET_LIMITS, type TicketInput, type TicketStatus } from "@/lib/support/status";

async function assertAdmin() {
  const authorized = await isAdmin();
  if (!authorized) throw new Error("Unauthorized");
}

function refresh(ticketId?: string) {
  revalidatePath("/admin/support");
  if (ticketId) revalidatePath(`/admin/support/${ticketId}`);
  revalidatePath("/admin");
}

// Only photos uploaded through the admin (createImageUploadUrls) are accepted
function imagePrefix(): string {
  const { data } = createAdminClient().storage.from("images").getPublicUrl("");
  return data.publicUrl.endsWith("/") ? data.publicUrl : `${data.publicUrl}/`;
}

function validate(input: TicketInput): TicketInput {
  const title = String(input.title ?? "").trim();
  const description = String(input.description ?? "").trim();
  const images = Array.isArray(input.images) ? input.images.map(String) : [];

  if (!title) throw new Error("Geef het ticket een titel.");
  if (title.length > TICKET_LIMITS.title) throw new Error(`De titel mag maximaal ${TICKET_LIMITS.title} tekens lang zijn.`);
  if (!description) throw new Error("Beschrijf het probleem of de vraag.");
  if (description.length > TICKET_LIMITS.description) {
    throw new Error(`De beschrijving mag maximaal ${TICKET_LIMITS.description} tekens lang zijn.`);
  }
  if (images.length > TICKET_LIMITS.images) throw new Error(`Je kan maximaal ${TICKET_LIMITS.images} foto's toevoegen.`);

  const prefix = imagePrefix();
  for (const url of images) {
    if (!url.startsWith(prefix) || !/^[A-Za-z0-9_-]+\.webp$/.test(url.slice(prefix.length))) {
      throw new Error("Ongeldige foto. Upload de foto opnieuw.");
    }
  }

  return { title, description, images: [...new Set(images)] };
}

export interface CreateTicketResult {
  id: string;
  number: number;
  emailSent: boolean;
}

export async function createTicket(input: TicketInput): Promise<CreateTicketResult> {
  await assertAdmin();
  const ticket = validate(input);

  const { data, error } = await createAdminClient()
    .from("SupportTicket")
    .insert(ticket)
    .select("id, number")
    .single();
  if (isMissingTable(error)) throw new MissingTicketTableError();
  if (error) throw new Error(error.message);

  let emailSent = true;
  try {
    await sendTicketEmail(data.id);
  } catch (err) {
    emailSent = false;
    console.error("[support] ticket mail failed:", err);
  }

  refresh(data.id);
  return { id: data.id, number: data.number, emailSent };
}

export async function updateTicket(id: string, input: TicketInput): Promise<void> {
  await assertAdmin();
  const ticket = validate(input);

  const { data, error } = await createAdminClient()
    .from("SupportTicket")
    .update(ticket)
    .eq("id", id)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Dit ticket bestaat niet meer.");

  refresh(id);
}

export async function setTicketStatus(id: string, status: TicketStatus): Promise<void> {
  await assertAdmin();
  if (!isTicketStatus(status)) throw new Error("Ongeldige status.");

  const { data, error } = await createAdminClient()
    .from("SupportTicket")
    .update({ status })
    .eq("id", id)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Dit ticket bestaat niet meer.");

  refresh(id);
}

export async function resendTicketEmail(id: string): Promise<void> {
  await assertAdmin();
  await sendTicketEmail(id);
  refresh(id);
}
