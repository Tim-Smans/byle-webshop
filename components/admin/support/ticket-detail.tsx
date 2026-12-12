"use client"

import { useState } from "react"
import { Check, Loader2, Mail, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useFeedback } from "@/lib/context/feedback-context"
import { resendTicketEmail, setTicketStatus } from "@/app/admin/support/actions"
import { TICKET_STATUSES, TICKET_STATUS_INFO, type SupportTicket, type TicketStatus } from "@/lib/support/status"
import { cn } from "@/lib/utils"
import TicketForm from "./ticket-form"

const dateTime = new Intl.DateTimeFormat("nl-BE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Brussels",
})

export default function TicketDetail({ ticket }: { ticket: SupportTicket }) {
    const { showError, showSuccess } = useFeedback()
    const [editing, setEditing] = useState(false)
    const [pendingStatus, setPendingStatus] = useState<TicketStatus | null>(null)
    const [resending, setResending] = useState(false)

    async function changeStatus(status: TicketStatus) {
        if (status === ticket.status || pendingStatus) return
        setPendingStatus(status)
        try {
            await setTicketStatus(ticket.id, status)
        } catch (err) {
            showError(err instanceof Error ? err.message : "Status wijzigen mislukt")
        } finally {
            setPendingStatus(null)
        }
    }

    async function resend() {
        setResending(true)
        try {
            await resendTicketEmail(ticket.id)
            showSuccess("De mail met het ticket is verstuurd.")
        } catch (err) {
            showError(err instanceof Error ? err.message : "Versturen mislukt")
        } finally {
            setResending(false)
        }
    }

    return (
        <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
            {/* Ticket */}
            <section className="bg-card border border-border rounded-lg p-6 min-w-0">
                {editing ? (
                    <TicketForm
                        ticketId={ticket.id}
                        initial={{ title: ticket.title, description: ticket.description, images: ticket.images }}
                        onDone={() => setEditing(false)}
                        onCancel={() => setEditing(false)}
                    />
                ) : (
                    <>
                        <div className="flex items-start justify-between gap-4 mb-4">
                            <h2 className="text-xl font-medium break-words min-w-0">{ticket.title}</h2>
                            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                                <Pencil />
                                Bewerken
                            </Button>
                        </div>
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{ticket.description}</p>

                        {ticket.images.length > 0 && (
                            <div className="mt-6">
                                <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">
                                    Foto&apos;s ({ticket.images.length})
                                </h3>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                    {ticket.images.map((url, index) => (
                                        <a
                                            key={url}
                                            href={url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="relative aspect-square rounded-lg overflow-hidden bg-muted ring-1 ring-border hover:ring-2 hover:ring-primary/50 transition-shadow"
                                            title="Openen op volledige grootte"
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={url} alt={`Foto ${index + 1}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </section>

            {/* Status and info */}
            <aside className="space-y-6">
                <section className="bg-card border border-border rounded-lg p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Status</h3>
                    <div className="space-y-1">
                        {TICKET_STATUSES.map((status) => {
                            const info = TICKET_STATUS_INFO[status]
                            const active = status === ticket.status
                            return (
                                <button
                                    key={status}
                                    type="button"
                                    onClick={() => changeStatus(status)}
                                    disabled={!!pendingStatus}
                                    className={cn(
                                        "w-full flex items-start gap-2 rounded-md px-3 py-2 text-left transition-colors disabled:cursor-wait",
                                        active ? "bg-primary/10" : "hover:bg-muted"
                                    )}
                                >
                                    <span className="mt-0.5 h-4 w-4 shrink-0 flex items-center justify-center">
                                        {pendingStatus === status ? (
                                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                        ) : active ? (
                                            <Check className="h-4 w-4 text-primary" />
                                        ) : null}
                                    </span>
                                    <span className="min-w-0">
                                        <span className={cn("block text-sm", active && "font-medium text-primary")}>{info.label}</span>
                                        <span className="block text-xs text-muted-foreground">{info.description}</span>
                                    </span>
                                </button>
                            )
                        })}
                    </div>
                </section>

                <section className="bg-card border border-border rounded-lg p-4 text-sm space-y-2">
                    <div className="flex justify-between gap-2">
                        <span className="text-muted-foreground">Aangemaakt</span>
                        <span className="text-right">{dateTime.format(new Date(ticket.createdAt))}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                        <span className="text-muted-foreground">Laatst gewijzigd</span>
                        <span className="text-right">{dateTime.format(new Date(ticket.updatedAt))}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                        <span className="text-muted-foreground">Mail</span>
                        <span className={cn("text-right", !ticket.emailSentAt && "text-red-700")}>
                            {ticket.emailSentAt ? `Verstuurd ${dateTime.format(new Date(ticket.emailSentAt))}` : "Niet verstuurd"}
                        </span>
                    </div>
                    <Button
                        size="sm"
                        variant={ticket.emailSentAt ? "outline" : "default"}
                        className="w-full mt-2"
                        onClick={resend}
                        disabled={resending}
                    >
                        {resending ? <Loader2 className="animate-spin" /> : <Mail />}
                        {ticket.emailSentAt ? "Mail opnieuw versturen" : "Mail versturen"}
                    </Button>
                </section>
            </aside>
        </div>
    )
}
