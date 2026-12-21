"use client"

import { useEffect, useRef, useState } from "react"
import { v4 as uuidv4 } from "uuid"
import { Check, ImageUp, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { supabase } from "@/lib/supabase/client"
import { resizeToWebP } from "@/lib/client/resize-image"
import { createImageUploadUrls } from "@/app/admin/storage-actions"
import { activateSiteImage, getSiteImageHistory } from "@/app/admin/site-images/actions"
import { useSiteImages } from "@/lib/context/site-images-context"
import { cn } from "@/lib/utils"

// Large enough for a full-screen hero, small enough to load fast
const MAX_WIDTH = 2400
const QUALITY = 0.85

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  slot: string
  label: string
  defaultSrc: string
  currentSrc: string
}

interface HistoryItem {
  url: string
  // When the photo first stood here; null for the built-in photo that was never saved
  createdAt: string | null
  isOriginal: boolean
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("nl-BE", { day: "numeric", month: "short", year: "numeric" })

export function SiteImageDialog({ open, onOpenChange, slot, label, defaultSrc, currentSrc }: Props) {
  const { setImage } = useSiteImages()
  const [history, setHistory] = useState<HistoryItem[] | null>(null)
  const [selected, setSelected] = useState(currentSrc)
  const [busy, setBusy] = useState<"upload" | "save" | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    getSiteImageHistory(slot)
      .then((rows) => {
        if (cancelled) return
        // Newest first, the built-in photo always last
        const items: HistoryItem[] = rows.map((row) => ({
          url: row.url,
          createdAt: row.createdAt,
          isOriginal: row.url === defaultSrc,
        }))
        if (defaultSrc && !items.some((item) => item.url === defaultSrc)) {
          items.push({ url: defaultSrc, createdAt: null, isOriginal: true })
        }
        setHistory(items)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Laden mislukt")
      })
    return () => {
      cancelled = true
    }
  }, [slot, defaultSrc])

  async function apply(url: string) {
    await activateSiteImage(slot, url)
    setImage(slot, url)
    onOpenChange(false)
  }

  async function handleUse() {
    setBusy("save")
    setError(null)
    try {
      await apply(selected)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opslaan mislukt")
    } finally {
      setBusy(null)
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setError("Kies een afbeelding (jpg, png, webp, ...).")
      return
    }

    setBusy("upload")
    setError(null)
    try {
      const blob = await resizeToWebP(file, MAX_WIDTH, QUALITY)
      const [upload] = await createImageUploadUrls([`${uuidv4()}.webp`])
      const { error: uploadError } = await supabase.storage
        .from("images")
        .uploadToSignedUrl(upload.path, upload.token, blob, { contentType: "image/webp" })
      if (uploadError) throw uploadError

      await apply(upload.publicUrl)
    } catch (err) {
      setError(
        err instanceof Error && err.message === "Image load failed"
          ? "Deze afbeelding kan niet gelezen worden. Probeer een jpg of png."
          : err instanceof Error
            ? err.message
            : "Uploaden mislukt"
      )
    } finally {
      setBusy(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">Foto aanpassen</DialogTitle>
          <DialogDescription>
            {label}. Kies een foto die hier eerder stond, of upload een nieuwe.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {/* Upload a new photo */}
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={!!busy}
            className="aspect-square rounded-lg border-2 border-dashed border-border hover:border-primary hover:bg-muted/50 transition-colors flex flex-col items-center justify-center gap-2 p-3 text-center text-muted-foreground disabled:opacity-60"
          >
            {busy === "upload" ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="text-xs">Uploaden...</span>
              </>
            ) : (
              <>
                <ImageUp className="h-6 w-6" />
                <span className="text-sm font-medium">Nieuwe foto uploaden</span>
              </>
            )}
          </button>
          <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={handleUpload} />

          {history === null && !error && (
            <div className="aspect-square rounded-lg bg-muted/50 animate-pulse flex items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          )}

          {/* Every photo that stood here, newest first */}
          {history?.map((item) => {
            const isCurrent = item.url === currentSrc
            const isSelected = item.url === selected
            return (
              <button
                key={item.url}
                type="button"
                onClick={() => setSelected(item.url)}
                disabled={!!busy}
                className={cn(
                  "group relative aspect-square rounded-lg overflow-hidden bg-muted text-left ring-offset-2 ring-offset-popover transition-shadow",
                  isSelected ? "ring-2 ring-primary" : "ring-1 ring-border hover:ring-2 hover:ring-primary/50"
                )}
              >
                {/* Plain img: older photos may come from any host */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />

                <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                  {isCurrent && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
                      Huidige foto
                    </span>
                  )}
                  {item.isOriginal && (
                    <span className="rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium text-foreground">
                      Origineel
                    </span>
                  )}
                </div>

                {isSelected && (
                  <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}

                {item.createdAt && (
                  <span className="absolute bottom-0 inset-x-0 bg-linear-to-t from-black/70 to-transparent px-2 pb-1.5 pt-4 text-[11px] text-white">
                    Geplaatst {formatDate(item.createdAt)}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={!!busy}>
            Annuleren
          </Button>
          <Button onClick={handleUse} disabled={!!busy || selected === currentSrc}>
            {busy === "save" && <Loader2 className="h-4 w-4 animate-spin" />}
            Deze foto gebruiken
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
