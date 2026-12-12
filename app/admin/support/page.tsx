import { isAdmin } from "@/lib/auth/admin-auth"
import { listTickets, MissingTicketTableError } from "@/lib/support/tickets"
import type { SupportTicket } from "@/lib/support/status"
import TicketStatusBadge from "@/components/admin/support/ticket-status-badge"
import Link from "next/link"
import { redirect } from "next/navigation"
import { AlertTriangle, ArrowLeft, ImageIcon, LifeBuoy, Plus } from "lucide-react"

const dateTime = new Intl.DateTimeFormat("nl-BE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Brussels",
})

export default async function SupportAdminPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const admin = await isAdmin()
    if (!admin) {
        redirect("/admin/login")
    }

    const { tab } = await searchParams
    const showOpen = tab !== "afgehandeld"

    let tickets: SupportTicket[] = []
    let setupError: string | null = null
    try {
        tickets = await listTickets(showOpen)
    } catch (error) {
        if (!(error instanceof MissingTicketTableError)) throw error
        setupError = error.message
    }

    return (
        <div className="min-h-screen px-6 pt-28 pb-10 max-w-5xl mx-auto">
            <Link
                href="/admin"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8 text-sm"
            >
                <ArrowLeft className="h-4 w-4" />
                Terug naar dashboard
            </Link>

            <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-light tracking-tight text-primary mb-1">Support</h1>
                    <p className="text-muted-foreground text-sm max-w-2xl">
                        Loopt er iets mis met de webshop of heb je een vraag of wens? Maak een ticket aan. Tim krijgt
                        het meteen per mail, met je foto&apos;s erbij.
                    </p>
                </div>
                <Link
                    href="/admin/support/nieuw"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors shrink-0"
                >
                    <Plus className="h-4 w-4" />
                    Nieuw ticket
                </Link>
            </div>

            {setupError ? (
                <div className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                    {setupError}
                </div>
            ) : (
                <>
                    <div className="flex gap-2 mb-6">
                        {[
                            { key: "open", label: "Open", active: showOpen },
                            { key: "afgehandeld", label: "Afgehandeld", active: !showOpen },
                        ].map((item) => (
                            <Link
                                key={item.key}
                                href={`/admin/support?tab=${item.key}`}
                                className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${item.active
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border hover:bg-card"
                                    }`}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </div>

                    {tickets.length === 0 ? (
                        <div className="bg-card border border-border rounded-lg p-10 text-center text-muted-foreground text-sm">
                            <LifeBuoy size={20} className="mx-auto mb-3 opacity-60" />
                            {showOpen ? "Geen openstaande tickets" : "Nog geen afgehandelde tickets"}
                        </div>
                    ) : (
                        <div className="bg-card border border-border rounded-lg overflow-hidden divide-y divide-border">
                            {tickets.map((ticket) => (
                                <Link
                                    key={ticket.id}
                                    href={`/admin/support/${ticket.id}`}
                                    className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 px-4 py-4 hover:bg-muted/40 transition-colors"
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="text-muted-foreground text-sm">#{ticket.number}</span>
                                            <span className="font-medium truncate">{ticket.title}</span>
                                            <TicketStatusBadge status={ticket.status} />
                                        </div>
                                        <div className="text-sm text-muted-foreground truncate">{ticket.description}</div>
                                    </div>
                                    <div className="flex items-center gap-4 text-sm sm:justify-end text-muted-foreground">
                                        {ticket.images.length > 0 && (
                                            <span className="inline-flex items-center gap-1" title="Foto's">
                                                <ImageIcon className="h-4 w-4" />
                                                {ticket.images.length}
                                            </span>
                                        )}
                                        <span className="whitespace-nowrap">{dateTime.format(new Date(ticket.createdAt))}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}
