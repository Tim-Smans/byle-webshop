"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, Clock, Loader2, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { deleteSiteImageHistory, deleteUnusedFiles, type DeleteResult } from "@/app/admin/opslag/actions"
import { formatBytes } from "@/lib/storage/categories"

export interface CleanupFile {
    name: string
    size: number
    publicUrl: string
    recent: boolean
    createdLabel: string | null
}

// Photos shown as a preview; the rest is summarised
const PREVIEW = 48

interface Props {
    unused: CleanupFile[]
    history: CleanupFile[]
}

export default function StorageCleanup({ unused, history }: Props) {
    return (
        <div className="space-y-10">
            <CleanupSection
                title="Ongebruikte foto's"
                intro="Deze foto's worden nergens gebruikt: niet bij een kunstwerk, niet in een bestelling, niet op de site en niet in een tekst. Verwijderen kan niet ongedaan gemaakt worden."
                emptyText="Geen ongebruikte foto's. De opslag is opgeruimd."
                buttonText="ongebruikte foto"
                files={unused}
                action={deleteUnusedFiles}
            />
            {history.length > 0 && (
                <CleanupSection
                    title="Oude site-foto's"
                    intro="Foto's die vroeger op de site stonden (bv. een vorige achtergrondfoto). Ze staan nog in de geschiedenis van het potloodje, zodat je ze kan terugzetten. Verwijder je ze, dan verdwijnen ze ook uit die geschiedenis."
                    emptyText=""
                    buttonText="oude site-foto"
                    files={history}
                    action={deleteSiteImageHistory}
                />
            )}
        </div>
    )
}

function CleanupSection({
    title,
    intro,
    emptyText,
    buttonText,
    files,
    action,
}: {
    title: string
    intro: string
    emptyText: string
    buttonText: string
    files: CleanupFile[]
    action: (names: string[]) => Promise<DeleteResult>
}) {
    const router = useRouter()
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [busy, setBusy] = useState(false)
    const [result, setResult] = useState<DeleteResult | null>(null)
    const [error, setError] = useState<string | null>(null)

    const deletable = files.filter((file) => !file.recent)
    const recent = files.filter((file) => file.recent)
    const deletableSize = deletable.reduce((sum, file) => sum + file.size, 0)
    const count = deletable.length
    const label = `${count} ${buttonText}${count === 1 ? "" : "'s"}`

    async function handleDelete() {
        setBusy(true)
        setError(null)
        try {
            const res = await action(deletable.map((file) => file.name))
            setResult(res)
            setConfirmOpen(false)
            router.refresh()
        } catch (err) {
            setError(err instanceof Error ? err.message : "Verwijderen mislukt")
        } finally {
            setBusy(false)
        }
    }

    return (
        <section>
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">{title}</h2>
            <p className="text-sm text-muted-foreground mb-4 max-w-2xl">{intro}</p>

            {result && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>
                        {result.deleted} bestand{result.deleted === 1 ? "" : "en"} verwijderd,{" "}
                        {formatBytes(result.freedBytes)} vrijgemaakt.
                        {result.skipped > 0 &&
                            ` ${result.skipped} overgeslagen omdat ze intussen weer gebruikt worden of te nieuw zijn.`}
                    </span>
                </div>
            )}

            {files.length === 0 ? (
                emptyText && (
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                        {emptyText}
                    </div>
                )
            ) : (
                <div className="bg-card border border-border rounded-lg p-4">
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                        {files.slice(0, PREVIEW).map((file) => (
                            <a
                                key={file.name}
                                href={file.publicUrl}
                                target="_blank"
                                rel="noreferrer"
                                title={`${file.name} · ${formatBytes(file.size)}${file.createdLabel ? ` · ${file.createdLabel}` : ""}${file.recent ? " · te nieuw, wordt overgeslagen" : ""}`}
                                className="group relative aspect-square rounded-md overflow-hidden bg-muted ring-1 ring-border"
                            >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={file.publicUrl}
                                    alt=""
                                    loading="lazy"
                                    className={`h-full w-full object-cover ${file.recent ? "opacity-40" : ""}`}
                                />
                                {file.recent && (
                                    <span className="absolute inset-0 flex items-center justify-center">
                                        <Clock className="h-4 w-4 text-foreground" />
                                    </span>
                                )}
                                <span className="absolute bottom-0 inset-x-0 bg-black/60 px-1 py-0.5 text-[10px] text-white tabular-nums opacity-0 group-hover:opacity-100 transition-opacity">
                                    {formatBytes(file.size)}
                                </span>
                            </a>
                        ))}
                    </div>
                    {files.length > PREVIEW && (
                        <p className="mt-3 text-xs text-muted-foreground">
                            En nog {files.length - PREVIEW} andere.
                        </p>
                    )}
                    {recent.length > 0 && (
                        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" />
                            {recent.length} bestand{recent.length === 1 ? " is" : "en zijn"} jonger dan 24 uur en
                            {recent.length === 1 ? " wordt" : " worden"} overgeslagen (misschien is iemand een
                            kunstwerk aan het toevoegen).
                        </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                        <Button
                            variant="destructive"
                            onClick={() => {
                                setError(null)
                                setConfirmOpen(true)
                            }}
                            disabled={count === 0}
                        >
                            <Trash2 className="h-4 w-4" />
                            {label} verwijderen ({formatBytes(deletableSize)})
                        </Button>
                    </div>
                </div>
            )}

            <Dialog open={confirmOpen} onOpenChange={(open) => !busy && setConfirmOpen(open)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{label} verwijderen?</DialogTitle>
                        <DialogDescription>
                            {formatBytes(deletableSize)} wordt definitief uit de opslag verwijderd. Dit kan niet
                            ongedaan gemaakt worden. Vlak voor het verwijderen wordt alles nog eens gecontroleerd:
                            een foto die intussen weer gebruikt wordt, blijft staan.
                        </DialogDescription>
                    </DialogHeader>
                    {error && <p className="text-sm text-destructive">{error}</p>}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={busy}>
                            Annuleren
                        </Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={busy}>
                            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                            Definitief verwijderen
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    )
}
