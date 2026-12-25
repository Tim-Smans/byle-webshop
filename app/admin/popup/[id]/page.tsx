import { isAdmin } from "@/lib/auth/admin-auth"
import { getPopup, listPopups, popupStatuses } from "@/lib/popup/popup"
import { isoToBrusselsLocal } from "@/lib/shop/brussels-time"
import PopupEditor from "@/components/admin/popup/popup-editor"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"

export default async function EditPopupPage({ params }: { params: Promise<{ id: string }> }) {
    const admin = await isAdmin()
    if (!admin) {
        redirect("/admin/login")
    }

    const { id } = await params
    const [popup, all] = await Promise.all([getPopup(id), listPopups()])
    if (!popup) notFound()

    const status = popupStatuses(all).get(popup.id)

    return (
        <div className="min-h-screen px-6 pt-28 pb-10 max-w-6xl mx-auto">
            <Link
                href="/admin/popup"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8 text-sm"
            >
                <ArrowLeft className="h-4 w-4" />
                Alle pop-ups
            </Link>

            <div className="mb-8">
                <h1 className="text-3xl font-light tracking-tight text-primary mb-1">{popup.name}</h1>
                <p className="text-muted-foreground text-sm max-w-2xl">
                    Een leeg veld wordt niet getoond. Na het opslaan zien bezoekers de nieuwe versie meteen.
                </p>
            </div>

            <PopupEditor
                popup={{
                    id: popup.id,
                    name: popup.name,
                    design: popup.design,
                    isActive: popup.isActive,
                    startsAt: popup.startsAt ? isoToBrusselsLocal(popup.startsAt) : "",
                    endsAt: popup.endsAt ? isoToBrusselsLocal(popup.endsAt) : "",
                    status,
                }}
            />
        </div>
    )
}
