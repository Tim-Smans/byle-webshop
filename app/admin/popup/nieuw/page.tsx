import { isAdmin } from "@/lib/auth/admin-auth"
import { DEFAULT_POPUP_DESIGN, EMPTY_POPUP_DESIGN } from "@/lib/popup/types"
import PopupEditor from "@/components/admin/popup/popup-editor"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"

export default async function NewPopupPage({ searchParams }: { searchParams: Promise<{ start?: string }> }) {
    const admin = await isAdmin()
    if (!admin) {
        redirect("/admin/login")
    }

    // Start from the BALANS pop-up (default), or from its style without texts
    const { start } = await searchParams
    const empty = start === "leeg"

    return (
        <div className="min-h-screen px-6 pt-28 pb-10 max-w-6xl mx-auto">
            <Link
                href="/admin/popup"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8 text-sm"
            >
                <ArrowLeft className="h-4 w-4" />
                Alle pop-ups
            </Link>

            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-light tracking-tight text-primary mb-1">Nieuwe pop-up</h1>
                    <p className="text-muted-foreground text-sm max-w-2xl">
                        Pas de teksten, kleuren en instellingen aan; het voorbeeld toont meteen hoe het eruitziet. Een
                        leeg veld wordt niet getoond.
                    </p>
                </div>
                <div className="flex gap-2 text-sm" role="group" aria-label="Beginnen met">
                    <StartLink href="/admin/popup/nieuw" active={!empty}>Vertrek van BALANS</StartLink>
                    <StartLink href="/admin/popup/nieuw?start=leeg" active={empty}>Zelfde stijl, lege teksten</StartLink>
                </div>
            </div>

            <PopupEditor
                key={empty ? "leeg" : "balans"}
                popup={{
                    id: null,
                    name: empty ? "" : "BALANS expo",
                    design: empty ? EMPTY_POPUP_DESIGN : DEFAULT_POPUP_DESIGN,
                    isActive: false,
                    startsAt: "",
                    // Like the original BALANS pop-up: gone after 11 April 2027
                    endsAt: empty ? "" : "2027-04-12T00:00",
                }}
            />
        </div>
    )
}

function StartLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
    return (
        <Link
            href={href}
            replace
            aria-current={active ? "page" : undefined}
            className={cn(
                "rounded-full border px-3 py-1.5 transition",
                active ? "border-primary bg-primary/5 font-medium" : "border-border hover:bg-muted"
            )}
        >
            {children}
        </Link>
    )
}
