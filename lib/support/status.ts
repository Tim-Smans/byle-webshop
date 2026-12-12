// Shared by the server (queries, actions) and the admin pages

export const TICKET_STATUSES = ["open", "in_progress", "waiting", "resolved", "closed"] as const

export type TicketStatus = (typeof TICKET_STATUSES)[number]

// Still needs work; the others are done
export const OPEN_TICKET_STATUSES: TicketStatus[] = ["open", "in_progress", "waiting"]

export const TICKET_STATUS_INFO: Record<TicketStatus, { label: string; description: string; className: string }> = {
    open: {
        label: "Open",
        description: "Nieuw, nog niet bekeken",
        className: "bg-sky-100 text-sky-800",
    },
    in_progress: {
        label: "In behandeling",
        description: "Er wordt aan gewerkt",
        className: "bg-amber-100 text-amber-800",
    },
    waiting: {
        label: "Wacht op info",
        description: "Er is meer uitleg of een antwoord nodig",
        className: "bg-violet-100 text-violet-800",
    },
    resolved: {
        label: "Opgelost",
        description: "Het probleem is verholpen",
        className: "bg-emerald-100 text-emerald-800",
    },
    closed: {
        label: "Gesloten",
        description: "Afgesloten zonder (verdere) actie",
        className: "bg-stone-200 text-stone-700",
    },
}

export function isTicketStatus(value: unknown): value is TicketStatus {
    return typeof value === "string" && (TICKET_STATUSES as readonly string[]).includes(value)
}

export const TICKET_LIMITS = {
    title: 200,
    description: 10000,
    images: 10,
}

export interface SupportTicket {
    id: string
    number: number
    title: string
    description: string
    status: TicketStatus
    images: string[]
    createdAt: string
    updatedAt: string
    emailSentAt: string | null
}

export interface TicketInput {
    title: string
    description: string
    images: string[]
}
