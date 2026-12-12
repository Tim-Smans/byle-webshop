import { isAdmin } from "@/lib/auth/admin-auth"
import { getTicket } from "@/lib/support/tickets"
import TicketDetail from "@/components/admin/support/ticket-detail"
import TicketStatusBadge from "@/components/admin/support/ticket-status-badge"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"

export default async function TicketAdminDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const admin = await isAdmin()
    if (!admin) {
        redirect("/admin/login")
    }

    const { id } = await params
    const ticket = await getTicket(id)
    if (!ticket) notFound()

    return (
        <div className="min-h-screen px-6 pt-28 pb-10 max-w-5xl mx-auto">
            <Link
                href="/admin/support"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8 text-sm"
            >
                <ArrowLeft className="h-4 w-4" />
                Alle tickets
            </Link>

            <div className="mb-8 flex items-center gap-3 flex-wrap">
                <h1 className="text-3xl font-light tracking-tight text-primary">Ticket #{ticket.number}</h1>
                <TicketStatusBadge status={ticket.status} />
            </div>

            <TicketDetail ticket={ticket} />
        </div>
    )
}
