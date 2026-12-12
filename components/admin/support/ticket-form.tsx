"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { v4 as uuidv4 } from "uuid"
import { ImageUp, Loader2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { supabase } from "@/lib/supabase/client"
import { resizeToWebP } from "@/lib/client/resize-image"
import { useFeedback } from "@/lib/context/feedback-context"
import { createImageUploadUrls } from "@/app/admin/storage-actions"
import { createTicket, updateTicket } from "@/app/admin/support/actions"
import { TICKET_LIMITS, type TicketInput } from "@/lib/support/status"
import { cn } from "@/lib/utils"

// Sharp enough to read text on a screenshot
const MAX_WIDTH = 2000
const QUALITY = 0.85

interface Props {
    // Edit an existing ticket; without it a new one is created
    ticketId?: string
    initial?: TicketInput
    onDone?: () => void
    onCancel?: () => void
}

export default function TicketForm({ ticketId, initial, onDone, onCancel }: Props) {
    const router = useRouter()
    const { showError } = useFeedback()
    const [title, setTitle] = useState(initial?.title ?? "")
    const [description, setDescription] = useState(initial?.description ?? "")
    const [images, setImages] = useState<string[]>(initial?.images ?? [])
    const [uploading, setUploading] = useState(0)
    const [saving, setSaving] = useState(false)
    const [dragging, setDragging] = useState(false)
    const fileInput = useRef<HTMLInputElement>(null)

    const isEdit = !!ticketId
    const busy = saving || uploading > 0
    const room = TICKET_LIMITS.images - images.length - uploading

    async function uploadFiles(files: File[]) {
        const pictures = files.filter((file) => file.type.startsWith("image/"))
        if (pictures.length < files.length) {
            showError("Enkel afbeeldingen (jpg, png, webp, ...) kunnen toegevoegd worden.")
        }
        if (pictures.length === 0) return
        if (pictures.length > room) {
            showError(`Je kan maximaal ${TICKET_LIMITS.images} foto's toevoegen.`)
            pictures.splice(Math.max(room, 0))
            if (pictures.length === 0) return
        }

        setUploading((n) => n + pictures.length)
        try {
            const uploads = await createImageUploadUrls(pictures.map(() => `${uuidv4()}.webp`))
            await Promise.all(
                pictures.map(async (file, i) => {
                    try {
                        const blob = await resizeToWebP(file, MAX_WIDTH, QUALITY)
                        const { error } = await supabase.storage
                            .from("images")
                            .uploadToSignedUrl(uploads[i].path, uploads[i].token, blob, { contentType: "image/webp" })
                        if (error) throw error
                        setImages((current) => [...current, uploads[i].publicUrl])
                    } catch (err) {
                        showError(
                            err instanceof Error && err.message === "Image load failed"
                                ? `"${file.name}" kan niet gelezen worden. Probeer een jpg of png.`
                                : `Uploaden van "${file.name}" mislukt.`
                        )
                    } finally {
                        setUploading((n) => n - 1)
                    }
                })
            )
        } catch (err) {
            setUploading((n) => n - pictures.length)
            showError(err instanceof Error ? err.message : "Uploaden mislukt")
        }
    }

    function handlePaste(e: React.ClipboardEvent) {
        const files = Array.from(e.clipboardData.files)
        if (files.some((file) => file.type.startsWith("image/"))) {
            e.preventDefault()
            uploadFiles(files.filter((file) => file.type.startsWith("image/")))
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (busy) return

        setSaving(true)
        try {
            const input = { title, description, images }
            if (isEdit) {
                await updateTicket(ticketId, input)
                onDone?.()
            } else {
                const result = await createTicket(input)
                if (!result.emailSent) {
                    showError(
                        `Ticket #${result.number} is opgeslagen, maar de mail kon niet verstuurd worden. Probeer het opnieuw via "Mail opnieuw versturen" op het ticket.`
                    )
                }
                router.push(`/admin/support/${result.id}`)
            }
        } catch (err) {
            showError(err instanceof Error ? err.message : "Opslaan mislukt")
        } finally {
            setSaving(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} onPaste={handlePaste} className="space-y-6">
            <div className="space-y-2">
                <Label htmlFor="ticket-title">Titel</Label>
                <Input
                    id="ticket-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={TICKET_LIMITS.title}
                    placeholder="Bv. Foto's laden niet in de galerie"
                    disabled={saving}
                    required
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="ticket-description">Beschrijving</Label>
                <Textarea
                    id="ticket-description"
                    rows={8}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={TICKET_LIMITS.description}
                    placeholder={"Wat gebeurde er? Op welke pagina? Wat had je verwacht?\nHoe meer info, hoe sneller het opgelost is."}
                    disabled={saving}
                    className="min-h-40"
                    required
                />
            </div>

            <div className="space-y-2">
                <Label>Foto&apos;s</Label>
                <p className="text-xs text-muted-foreground">
                    Bv. schermafbeeldingen van het probleem. Maximaal {TICKET_LIMITS.images}. Je kan ook een
                    schermafbeelding plakken (Ctrl+V) of foto&apos;s hierheen slepen.
                </p>
                <div
                    onDragOver={(e) => {
                        e.preventDefault()
                        setDragging(true)
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                        e.preventDefault()
                        setDragging(false)
                        uploadFiles(Array.from(e.dataTransfer.files))
                    }}
                    className={cn(
                        "grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg p-1 transition-colors",
                        dragging && "bg-primary/5 ring-2 ring-primary/40"
                    )}
                >
                    {images.map((url, index) => (
                        <div key={url} className="group relative aspect-square rounded-lg overflow-hidden bg-muted ring-1 ring-border">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt={`Foto ${index + 1}`} className="absolute inset-0 h-full w-full object-cover" />
                            <button
                                type="button"
                                onClick={() => setImages((current) => current.filter((item) => item !== url))}
                                disabled={saving}
                                className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-background/90 text-foreground shadow hover:bg-background"
                                aria-label={`Foto ${index + 1} verwijderen`}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    ))}

                    {Array.from({ length: uploading }).map((_, i) => (
                        <div key={`uploading-${i}`} className="aspect-square rounded-lg bg-muted/60 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                            <Loader2 className="h-5 w-5 animate-spin" />
                            <span className="text-xs">Uploaden...</span>
                        </div>
                    ))}

                    {room > 0 && (
                        <button
                            type="button"
                            onClick={() => fileInput.current?.click()}
                            disabled={saving}
                            className="aspect-square rounded-lg border-2 border-dashed border-border hover:border-primary hover:bg-muted/50 transition-colors flex flex-col items-center justify-center gap-2 p-3 text-center text-muted-foreground disabled:opacity-60"
                        >
                            <ImageUp className="h-6 w-6" />
                            <span className="text-sm font-medium">Foto&apos;s toevoegen</span>
                        </button>
                    )}
                </div>
                <input
                    ref={fileInput}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                        const files = Array.from(e.target.files ?? [])
                        e.target.value = ""
                        uploadFiles(files)
                    }}
                />
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={busy || !title.trim() || !description.trim()}>
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {isEdit ? "Wijzigingen opslaan" : "Ticket aanmaken"}
                </Button>
                {onCancel && (
                    <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
                        Annuleren
                    </Button>
                )}
                {uploading > 0 && <span className="text-sm text-muted-foreground">Even wachten tot de foto&apos;s geüpload zijn...</span>}
                {!isEdit && uploading === 0 && (
                    <span className="text-xs text-muted-foreground">Na het aanmaken gaat er een mail met het ticket naar Tim.</span>
                )}
            </div>
        </form>
    )
}
