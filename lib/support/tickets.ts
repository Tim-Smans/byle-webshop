import "server-only"
import { createAdminClient } from "../supabase/admin"
import { OPEN_TICKET_STATUSES, type SupportTicket } from "./status"

const COLUMNS = "id, number, title, description, status, images, createdAt, updatedAt, emailSentAt"

// The table does not exist until migration 012 has run
export function isMissingTable(error: { code?: string } | null): boolean {
    return error?.code === "PGRST205" || error?.code === "42P01"
}

export class MissingTicketTableError extends Error {
    constructor() {
        super("De tabel voor supporttickets bestaat nog niet. Voer migratie 012_support_tickets.sql uit in Supabase.")
    }
}

export async function listTickets(open: boolean): Promise<SupportTicket[]> {
    let query = createAdminClient().from("SupportTicket").select(COLUMNS)
    query = open
        ? query.in("status", OPEN_TICKET_STATUSES)
        : query.not("status", "in", `(${OPEN_TICKET_STATUSES.join(",")})`)

    const { data, error } = await query.order("createdAt", { ascending: false }).limit(500)
    if (isMissingTable(error)) throw new MissingTicketTableError()
    if (error) throw new Error(error.message)
    return (data ?? []) as SupportTicket[]
}

export async function getTicket(id: string): Promise<SupportTicket | null> {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null

    const { data, error } = await createAdminClient()
        .from("SupportTicket")
        .select(COLUMNS)
        .eq("id", id)
        .maybeSingle()
    if (isMissingTable(error)) throw new MissingTicketTableError()
    if (error) throw new Error(error.message)
    return data as SupportTicket | null
}

// For the dashboard: 0 when the table is not there yet
export async function countOpenTickets(): Promise<number> {
    const { count, error } = await createAdminClient()
        .from("SupportTicket")
        .select("*", { count: "exact", head: true })
        .in("status", OPEN_TICKET_STATUSES)
    if (error) {
        if (!isMissingTable(error)) console.error("[support] counting tickets failed:", error.message)
        return 0
    }
    return count ?? 0
}
