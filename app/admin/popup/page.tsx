import { isAdmin } from "@/lib/auth/admin-auth"
import { listPopups, MissingPopupTableError, popupStatuses, type PopupRow } from "@/lib/popup/popup"
import PopupList, { type AdminPopupSummary } from "@/components/admin/popup/popup-list"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, Plus } from "lucide-react"

export default async function PopupAdminPage() {
    const admin = await isAdmin()
    if (!admin) {
        redirect("/admin/login")
    }

    let rows: PopupRow[] = []
    let missingTable: string | null = null
    try {
        rows = await listPopups()
    } catch (err) {
        if (!(err instanceof MissingPopupTableError)) throw err
        missingTable = err.message
    }

    const statuses = popupStatuses(rows)
    const popups = rows.map((row): AdminPopupSummary => ({
        id: row.id,
        name: row.name,
        design: row.design,
        isActive: row.isActive,
        status: statuses.get(row.id)!,
    }))

    return (
        <div className="min-h-screen px-6 pt-28 pb-10 max-w-5xl mx-auto">
            <Link
                href="/admin"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8 text-sm"
            >
                <ArrowLeft className="h-4 w-4" />
                Terug naar dashboard
            </Link>

            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-light tracking-tight text-primary mb-1">Pop-up</h1>
                    <p className="text-muted-foreground text-sm max-w-2xl">
                        Een venster dat na een paar seconden opent, bijvoorbeeld om een expo aan te kondigen. Je kiest
                        zelf de teksten, kleuren, foto en knop, en wanneer en hoe vaak bezoekers hem zien. Staan er
                        meerdere aan, dan krijgt de bezoeker alleen de nieuwste te zien.
                    </p>
                </div>
                {!missingTable && (
                    <Link
                        href="/admin/popup/nieuw"
                        className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground hover:bg-primary/90 transition"
                    >
                        <Plus className="h-4 w-4" />
                        Nieuwe pop-up
                    </Link>
                )}
            </div>

            {missingTable ? (
                <p className="text-sm bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-4">{missingTable}</p>
            ) : (
                <PopupList popups={popups} />
            )}
        </div>
    )
}
