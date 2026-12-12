import { isAdmin } from "@/lib/auth/admin-auth"
import TicketForm from "@/components/admin/support/ticket-form"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"

export default async function NewTicketPage() {
    const admin = await isAdmin()
    if (!admin) {
        redirect("/admin/login")
    }

    return (
        <div className="min-h-screen px-6 pt-28 pb-10 max-w-3xl mx-auto">
            <Link
                href="/admin/support"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8 text-sm"
            >
                <ArrowLeft className="h-4 w-4" />
                Alle tickets
            </Link>

            <div className="mb-8">
                <h1 className="text-3xl font-light tracking-tight text-primary mb-1">Nieuw ticket</h1>
                <p className="text-muted-foreground text-sm">
                    Beschrijf het probleem of je vraag zo duidelijk mogelijk en voeg schermafbeeldingen toe als dat helpt.
                </p>
            </div>

            <div className="bg-card border border-border rounded-lg p-6">
                <TicketForm />
            </div>
        </div>
    )
}
