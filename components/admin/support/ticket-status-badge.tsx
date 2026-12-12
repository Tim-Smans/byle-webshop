import { TICKET_STATUS_INFO, type TicketStatus } from "@/lib/support/status"

export default function TicketStatusBadge({ status }: { status: TicketStatus }) {
    const info = TICKET_STATUS_INFO[status]
    return <span className={`rounded-full px-2.5 py-0.5 text-xs whitespace-nowrap ${info.className}`}>{info.label}</span>
}
