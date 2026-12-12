import "server-only"
import { createAdminClient } from "../supabase/admin"
import { getSiteUrl } from "../shop/config"
import { getTicket } from "../support/tickets"
import { TICKET_STATUS_INFO } from "../support/status"
import { ADMIN_EMAIL, sendEmail } from "./send"
import AdminNewTicketEmail from "./templates/admin-new-ticket"

// Where new support tickets go (the developer of the webshop)
export const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL ?? "tim.smans@outlook.com"

const dateTime = new Intl.DateTimeFormat("nl-BE", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Brussels",
})

// Mails the ticket to the developer and records when that worked.
// Throws when the mail could not be sent.
export async function sendTicketEmail(ticketId: string): Promise<void> {
  const ticket = await getTicket(ticketId)
  if (!ticket) throw new Error("Ticket niet gevonden")

  await sendEmail({
    to: SUPPORT_EMAIL,
    subject: `Supportticket #${ticket.number}: ${ticket.title}`,
    react: AdminNewTicketEmail({
      number: ticket.number,
      title: ticket.title,
      description: ticket.description,
      statusLabel: TICKET_STATUS_INFO[ticket.status].label,
      createdAtLabel: dateTime.format(new Date(ticket.createdAt)),
      images: ticket.images,
      adminUrl: `${getSiteUrl()}/admin/support/${ticket.id}`,
    }),
    // Answering the mail goes to Lé
    replyTo: ADMIN_EMAIL,
  })

  const { error } = await createAdminClient()
    .from("SupportTicket")
    .update({ emailSentAt: new Date().toISOString() })
    .eq("id", ticketId)
  if (error) console.error("[support] could not record emailSentAt:", error.message)
}
