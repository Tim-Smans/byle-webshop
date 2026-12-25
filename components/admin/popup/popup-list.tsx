"use client"

import { FC, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Copy, Eye, Loader2, Pencil, Sparkles, Trash2 } from "lucide-react"
import { useFeedback } from "@/lib/context/feedback-context"
import { cn } from "@/lib/utils"
import type { PopupDesign, PopupStatus } from "@/lib/popup/types"
import PopupDialog from "@/components/popup/popup-dialog"
import { deletePopup, duplicatePopup, setPopupActive } from "@/app/admin/popup/actions"
import { StatusPill, Switch } from "./popup-ui"

export interface AdminPopupSummary {
    id: string
    name: string
    design: PopupDesign
    isActive: boolean
    status: PopupStatus
}

const PopupList: FC<{ popups: AdminPopupSummary[] }> = ({ popups }) => {
    const [testing, setTesting] = useState<PopupDesign | null>(null)

    if (popups.length === 0) {
        return (
            <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground text-sm">
                <Sparkles size={20} className="mx-auto mb-3 opacity-60" />
                Nog geen pop-ups. Klik op <strong>Nieuwe pop-up</strong> om te beginnen.
            </div>
        )
    }

    return (
        <>
            <ul className="bg-card border border-border rounded-lg overflow-hidden divide-y divide-border">
                {popups.map((popup) => (
                    <PopupRow
                        key={`${popup.id}-${popup.isActive}`}
                        popup={popup}
                        onTest={() => setTesting(popup.design)}
                    />
                ))}
            </ul>
            {testing && <PopupDialog design={testing} onClose={() => setTesting(null)} linksInNewTab />}
        </>
    )
}

const PopupRow: FC<{ popup: AdminPopupSummary; onTest: () => void }> = ({ popup, onTest }) => {
    const router = useRouter()
    const { showError, showWarning } = useFeedback()
    const [isSaving, setIsSaving] = useState(false)
    const { colors } = popup.design

    const run = async (action: () => Promise<void>, failure: string) => {
        setIsSaving(true)
        try {
            await action()
        } catch (err) {
            showError(err instanceof Error ? err.message : failure)
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <li className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 text-sm", popup.status.isLive && "bg-emerald-50/50")}>
            {/* Small sample of the colors and the title */}
            <div
                className="flex h-14 w-20 shrink-0 flex-col overflow-hidden rounded border border-border"
                style={{ background: colors.background }}
                aria-hidden
            >
                <div className="flex flex-1 items-center justify-center px-1" style={{ background: colors.headerBackground }}>
                    <span className="truncate font-serif text-[10px] tracking-[0.12em]" style={{ color: colors.title }}>
                        {popup.design.title || "Titel"}
                    </span>
                </div>
                <div className="h-3" />
            </div>

            <div className="flex-1 min-w-[200px]">
                <Link href={`/admin/popup/${popup.id}`} className="font-medium text-foreground hover:underline underline-offset-4">
                    {popup.name}
                </Link>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <StatusPill tone={popup.status.tone}>{popup.status.label}</StatusPill>
                    {popup.design.subtitle && <span className="truncate max-w-[260px]">{popup.design.subtitle}</span>}
                </div>
            </div>

            <div className="flex items-center gap-3">
                {isSaving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                <Switch
                    checked={popup.isActive}
                    disabled={isSaving}
                    label="Pop-up aan of uit"
                    onChange={() => run(() => setPopupActive(popup.id, !popup.isActive), "Opslaan mislukt")}
                />
                <button
                    onClick={onTest}
                    className="text-muted-foreground hover:text-foreground"
                    aria-label="Bekijken zoals een bezoeker"
                    title="Bekijken zoals een bezoeker"
                >
                    <Eye size={16} />
                </button>
                <Link
                    href={`/admin/popup/${popup.id}`}
                    className="text-muted-foreground hover:text-foreground"
                    aria-label="Pop-up aanpassen"
                    title="Aanpassen"
                >
                    <Pencil size={16} />
                </Link>
                <button
                    onClick={() =>
                        run(async () => {
                            const id = await duplicatePopup(popup.id)
                            router.push(`/admin/popup/${id}`)
                        }, "Kopiëren mislukt")
                    }
                    disabled={isSaving}
                    className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                    aria-label="Kopie maken"
                    title="Kopie maken"
                >
                    <Copy size={16} />
                </button>
                <button
                    onClick={() =>
                        showWarning(`"${popup.name}" verwijderen?`, () => run(() => deletePopup(popup.id), "Verwijderen mislukt"))
                    }
                    disabled={isSaving}
                    className="text-muted-foreground hover:text-red-700 disabled:opacity-50"
                    aria-label="Pop-up verwijderen"
                    title="Verwijderen"
                >
                    <Trash2 size={16} />
                </button>
            </div>
        </li>
    )
}

export default PopupList
