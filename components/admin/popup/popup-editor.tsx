"use client"

/* eslint-disable @next/next/no-img-element -- photo preview from the images bucket */
import { FC, ReactNode, useEffect, useId, useState } from "react"
import { useRouter } from "next/navigation"
import { v4 as uuidv4 } from "uuid"
import { Eye, ImageUp, Loader2, Monitor, RotateCcw, Smartphone, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { supabase } from "@/lib/supabase/client"
import { resizeToWebP } from "@/lib/client/resize-image"
import { useFeedback } from "@/lib/context/feedback-context"
import { cn } from "@/lib/utils"
import {
    DEFAULT_POPUP_COLORS,
    DEFAULT_POPUP_DESIGN,
    googleMapsUrl,
    isValidPopupLink,
    POPUP_COLOR_KEYS,
    POPUP_CORNER_LABELS,
    POPUP_CORNERS,
    POPUP_FONT_LABELS,
    POPUP_FONTS,
    POPUP_FREQUENCIES,
    POPUP_FREQUENCY_LABELS,
    POPUP_IMAGE_PLACEMENT_LABELS,
    POPUP_IMAGE_PLACEMENTS,
    POPUP_LIMITS,
    POPUP_PAGES,
    POPUP_PAGES_LABELS,
    POPUP_PALETTES,
    type PopupColors,
    type PopupDesign,
    type PopupStatus,
} from "@/lib/popup/types"
import PopupCard, { popupBoxProps, popupStyles } from "@/components/popup/popup-card"
import PopupDialog from "@/components/popup/popup-dialog"
import { createImageUploadUrls } from "@/app/admin/storage-actions"
import { savePopup } from "@/app/admin/popup/actions"
import { Field, SectionTitle, StatusPill, Switch } from "./popup-ui"

// Wide enough for a sharp photo across the pop-up, also on a retina screen
const IMAGE_MAX_WIDTH = 1600
const IMAGE_QUALITY = 0.85

export interface EditablePopup {
    id: string | null
    name: string
    design: PopupDesign
    isActive: boolean
    // "2027-04-11T23:59" in Belgian time, or ""
    startsAt: string
    endsAt: string
    status?: PopupStatus
}

const LINK_PRESETS = [
    { value: "", label: "Geen knop", defaultLabel: "" },
    { value: "/gallery", label: "Galerie", defaultLabel: "Bekijk de galerie" },
    { value: "/maatwerk", label: "Kunstwerk op maat", defaultLabel: "Meer info" },
    { value: "/contact", label: "Contact", defaultLabel: "Contacteer me" },
] as const
const MAPS_LINK = "maps"
const MAPS_PREFIX = "https://www.google.com/maps/"
const CUSTOM_LINK = "custom"

const COLOR_GROUPS: { title: string; fields: { key: keyof PopupColors; label: string }[] }[] = [
    {
        title: "Titelblok",
        fields: [
            { key: "headerBackground", label: "Achtergrond" },
            { key: "headerText", label: "Naam en ondertitel" },
            { key: "title", label: "Titel" },
            { key: "accent", label: "Kleine tekst, kader en ornament" },
        ],
    },
    {
        title: "Onderste deel",
        fields: [
            { key: "background", label: "Achtergrond" },
            { key: "text", label: "Tekst" },
            { key: "highlight", label: "Uren" },
        ],
    },
    {
        title: "Knop",
        fields: [
            { key: "button", label: "Achtergrond" },
            { key: "buttonText", label: "Tekst" },
        ],
    },
]

const sameColors = (a: PopupColors, b: PopupColors) =>
    POPUP_COLOR_KEYS.every((key) => a[key].toUpperCase() === b[key].toUpperCase())

// Everything the "Standaardstijl" button puts back
const isDefaultStyle = (design: PopupDesign) =>
    sameColors(design.colors, DEFAULT_POPUP_COLORS) &&
    design.font === DEFAULT_POPUP_DESIGN.font &&
    design.corners === DEFAULT_POPUP_DESIGN.corners &&
    design.showFrame === DEFAULT_POPUP_DESIGN.showFrame &&
    design.showOrnament === DEFAULT_POPUP_DESIGN.showOrnament

// Address on Google Maps, from the venue and the address in the pop-up
const mapsQuery = (design: PopupDesign) =>
    [design.venue, design.address.replace(/\s*·\s*/g, ", ")].filter(Boolean).join(", ")

const PopupEditor: FC<{ popup: EditablePopup }> = ({ popup }) => {
    const router = useRouter()
    const { showError, showSuccess } = useFeedback()

    const [name, setName] = useState(popup.name)
    const [design, setDesign] = useState<PopupDesign>(popup.design)
    const [isActive, setIsActive] = useState(popup.isActive)
    const [startsAt, setStartsAt] = useState(popup.startsAt)
    const [endsAt, setEndsAt] = useState(popup.endsAt)
    const [linkChoice, setLinkChoice] = useState(() => initialLinkChoice(popup.design))
    const [isSaving, setIsSaving] = useState(false)
    const [isUploading, setIsUploading] = useState(false)
    const [testing, setTesting] = useState(false)
    // Open from the start when the colors are not one of the sets
    const [showColorFields, setShowColorFields] = useState(
        () => !POPUP_PALETTES.some((palette) => sameColors(palette.colors, popup.design.colors))
    )

    const update = <K extends keyof PopupDesign>(key: K, value: PopupDesign[K]) =>
        setDesign((prev) => {
            const next = { ...prev, [key]: value }
            // The maps link follows the venue and the address while it is chosen
            if (linkChoice === MAPS_LINK && (key === "venue" || key === "address")) {
                next.ctaUrl = googleMapsUrl(mapsQuery(next))
            }
            return next
        })
    const updateColor = (key: keyof PopupColors, value: string) =>
        setDesign((prev) => ({ ...prev, colors: { ...prev.colors, [key]: value } }))

    // Warn before leaving with unsaved changes
    const snapshot = JSON.stringify({ name, design, isActive, startsAt, endsAt })
    const [savedSnapshot, setSavedSnapshot] = useState(snapshot)
    const isDirty = snapshot !== savedSnapshot
    useEffect(() => {
        if (!isDirty) return
        const warn = (e: BeforeUnloadEvent) => e.preventDefault()
        window.addEventListener("beforeunload", warn)
        return () => window.removeEventListener("beforeunload", warn)
    }, [isDirty])

    const chooseLink = (value: string) => {
        setLinkChoice(value)
        const suggested = (label: string) => (prev: PopupDesign) =>
            !prev.ctaLabel || isSuggestedLabel(prev.ctaLabel) ? label : prev.ctaLabel
        if (value === CUSTOM_LINK) {
            setDesign((prev) => ({ ...prev, ctaUrl: "", ctaLabel: suggested("Ontdek meer")(prev) }))
        } else if (value === MAPS_LINK) {
            setDesign((prev) => ({ ...prev, ctaUrl: googleMapsUrl(mapsQuery(prev)), ctaLabel: suggested("Bekijk de locatie")(prev) }))
        } else {
            const preset = LINK_PRESETS.find((option) => option.value === value)
            setDesign((prev) => ({ ...prev, ctaUrl: value, ctaLabel: value ? suggested(preset?.defaultLabel ?? "")(prev) : "" }))
        }
    }

    const uploadImage = async (file: File | undefined) => {
        if (!file) return
        if (!file.type.startsWith("image/")) {
            showError("Kies een afbeelding (jpg, png, webp, ...).")
            return
        }
        setIsUploading(true)
        try {
            const [upload] = await createImageUploadUrls([`${uuidv4()}.webp`])
            const blob = await resizeToWebP(file, IMAGE_MAX_WIDTH, IMAGE_QUALITY)
            const { error } = await supabase.storage
                .from("images")
                .uploadToSignedUrl(upload.path, upload.token, blob, { contentType: "image/webp" })
            if (error) throw error
            update("imageUrl", upload.publicUrl)
        } catch (err) {
            showError(
                err instanceof Error && err.message === "Image load failed"
                    ? `"${file.name}" kan niet gelezen worden. Probeer een jpg of png.`
                    : "Uploaden van de foto mislukt."
            )
        } finally {
            setIsUploading(false)
        }
    }

    const linkInvalid = !isValidPopupLink(design.ctaUrl.trim())
    const canSave = !isSaving && !isUploading && !!name.trim() && !!design.title.trim() && !linkInvalid

    const submit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!canSave) return
        setIsSaving(true)
        try {
            const id = await savePopup(popup.id, { name, design, isActive, startsAt, endsAt })
            setSavedSnapshot(snapshot)
            showSuccess(
                isActive
                    ? "Pop-up opgeslagen. Bezoekers zien de nieuwe versie meteen."
                    : "Pop-up opgeslagen. Hij staat nog uit: zet de schakelaar aan om hem op de website te tonen."
            )
            if (!popup.id) router.replace(`/admin/popup/${id}`)
            else router.refresh()
        } catch (err) {
            showError(err instanceof Error ? err.message : "Opslaan mislukt")
        } finally {
            setIsSaving(false)
        }
    }

    const paletteIndex = POPUP_PALETTES.findIndex((palette) => sameColors(palette.colors, design.colors))

    return (
        <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] gap-8 items-start">
            <div className="space-y-8 min-w-0">
                <Card>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <Field label="Naam (alleen voor jezelf)" className="flex-1 min-w-[220px]">
                            <Input
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="bv. BALANS expo april 2027"
                                maxLength={POPUP_LIMITS.name}
                                required
                            />
                        </Field>
                        <div className="pt-6 flex items-center gap-3 text-sm">
                            <Switch checked={isActive} label="Pop-up aan of uit" onChange={() => setIsActive((value) => !value)} />
                            <span>{isActive ? "Aan" : "Uit"}</span>
                        </div>
                    </div>
                    {popup.status && (
                        <p className="mt-3 text-xs">
                            <StatusPill tone={popup.status.tone}>{popup.status.label}</StatusPill>
                        </p>
                    )}
                </Card>

                <Card title="Titelblok">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <TextField label="Naam bovenaan" field="wordmark" design={design} update={update} placeholder="Art by Lé" />
                        <TextField label="Kleine tekst boven de titel" field="kicker" design={design} update={update} placeholder="Open expo · Nieuwe collectie" />
                        <TextField label="Titel" field="title" design={design} update={update} placeholder="BALANS" required />
                        <TextField label="Ondertitel" field="subtitle" design={design} update={update} placeholder="Harmonie in verscheidenheid" />
                    </div>
                </Card>

                <Card title="Foto (optioneel)">
                    <div className="flex flex-wrap items-start gap-4">
                        {design.imageUrl ? (
                            <img src={design.imageUrl} alt="" className="h-24 w-36 rounded-md object-cover border border-border" />
                        ) : (
                            <div className="h-24 w-36 rounded-md border border-dashed border-border flex items-center justify-center text-muted-foreground">
                                {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImageUp className="h-5 w-5" />}
                            </div>
                        )}
                        <div className="flex-1 min-w-[220px] space-y-3">
                            <div className="flex flex-wrap gap-2">
                                <label className={cn("inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm cursor-pointer hover:bg-muted transition", isUploading && "opacity-50 pointer-events-none")}>
                                    {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageUp className="h-4 w-4" />}
                                    {design.imageUrl ? "Andere foto" : "Foto kiezen"}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="sr-only"
                                        onChange={(e) => {
                                            uploadImage(e.target.files?.[0])
                                            e.target.value = ""
                                        }}
                                    />
                                </label>
                                {design.imageUrl && (
                                    <button
                                        type="button"
                                        onClick={() => update("imageUrl", null)}
                                        className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted transition"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                        Weghalen
                                    </button>
                                )}
                            </div>
                            {design.imageUrl && (
                                <>
                                    <Choice
                                        label="Plaats"
                                        options={POPUP_IMAGE_PLACEMENTS.map((value) => ({ value, label: POPUP_IMAGE_PLACEMENT_LABELS[value] }))}
                                        value={design.imagePlacement}
                                        onChange={(value) => update("imagePlacement", value)}
                                    />
                                    {design.imagePlacement === "below-header" && (
                                        <TextField
                                            label="Wat staat er op de foto? (voor schermlezers)"
                                            field="imageAlt"
                                            design={design}
                                            update={update}
                                            placeholder="bv. Schilderij uit de collectie BALANS"
                                        />
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </Card>

                <Card title="Details">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <TextField label="Datum" field="date" design={design} update={update} placeholder="10 & 11 april 2027" />
                        <TextField label="Uren of extra info" field="time" design={design} update={update} placeholder="11–18 u · Vrije inloop" />
                        <Field
                            label="Tekst"
                            className="sm:col-span-2"
                            hint={`${design.intro.length}/${POPUP_LIMITS.intro} · een witregel blijft behouden`}
                        >
                            <Textarea
                                value={design.intro}
                                onChange={(e) => update("intro", e.target.value)}
                                placeholder="Ontdek een nieuwe collectie..."
                                maxLength={POPUP_LIMITS.intro}
                                rows={3}
                            />
                        </Field>
                        <TextField label="Locatie" field="venue" design={design} update={update} placeholder="Kunsthuis K266" />
                        <TextField label="Adres" field="address" design={design} update={update} placeholder="Kapellei 266 · Halle-Zoersel" />
                    </div>
                </Card>

                <Card title="Knop en afsluiter">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="Waar gaat de knop naartoe?">
                            <select
                                value={linkChoice}
                                onChange={(e) => chooseLink(e.target.value)}
                                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                            >
                                {LINK_PRESETS.map((preset) => (
                                    <option key={preset.label} value={preset.value}>{preset.label}</option>
                                ))}
                                <option value={MAPS_LINK}>Adres op Google Maps</option>
                                <option value={CUSTOM_LINK}>Andere link…</option>
                            </select>
                            {linkChoice === CUSTOM_LINK && (
                                <Input
                                    value={design.ctaUrl}
                                    onChange={(e) => update("ctaUrl", e.target.value)}
                                    placeholder="/art/… of https://…"
                                    className="mt-2"
                                    aria-invalid={linkInvalid}
                                />
                            )}
                            {linkChoice === CUSTOM_LINK && linkInvalid && (
                                <span className="block mt-1 text-xs text-red-700">Begin met / (een pagina van de webshop) of met https://</span>
                            )}
                            {linkChoice === MAPS_LINK && !mapsQuery(design) && (
                                <span className="block mt-1 text-xs text-amber-800">Vul eerst een locatie of adres in.</span>
                            )}
                            {design.ctaUrl.startsWith("https://") && (
                                <span className="block mt-1 text-xs text-muted-foreground">Opent in een nieuw tabblad.</span>
                            )}
                        </Field>
                        <TextField
                            label="Tekst op de knop"
                            field="ctaLabel"
                            design={design}
                            update={update}
                            placeholder="Bekijk de locatie"
                            disabled={!design.ctaUrl && linkChoice !== CUSTOM_LINK}
                        />
                        <TextField
                            label="Afsluitende zin"
                            field="signature"
                            design={design}
                            update={update}
                            placeholder="Kunst die je niet alleen ziet, maar ook beleeft."
                            className="sm:col-span-2"
                        />
                    </div>
                </Card>

                <Card
                    title="Stijl"
                    action={
                        !isDefaultStyle(design) ? (
                            <button
                                type="button"
                                onClick={() =>
                                    setDesign((prev) => ({
                                        ...prev,
                                        colors: DEFAULT_POPUP_COLORS,
                                        font: DEFAULT_POPUP_DESIGN.font,
                                        corners: DEFAULT_POPUP_DESIGN.corners,
                                        showFrame: DEFAULT_POPUP_DESIGN.showFrame,
                                        showOrnament: DEFAULT_POPUP_DESIGN.showOrnament,
                                    }))
                                }
                                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
                            >
                                <RotateCcw className="h-3 w-3" />
                                Standaardstijl
                            </button>
                        ) : null
                    }
                >
                    <div className="space-y-5">
                        <div>
                            <p className="text-sm text-muted-foreground mb-2">Kleurenset</p>
                            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Kleurenset">
                                {POPUP_PALETTES.map((palette, i) => (
                                    <button
                                        key={palette.name}
                                        type="button"
                                        role="radio"
                                        aria-checked={paletteIndex === i}
                                        onClick={() => update("colors", palette.colors)}
                                        className={cn(
                                            "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition",
                                            paletteIndex === i ? "border-primary bg-primary/5 font-medium" : "border-border hover:bg-muted"
                                        )}
                                    >
                                        <span className="flex -space-x-1" aria-hidden>
                                            {[palette.colors.headerBackground, palette.colors.title, palette.colors.background, palette.colors.button].map((color, i) => (
                                                <span key={i} className="h-4 w-4 rounded-full border border-black/10" style={{ background: color }} />
                                            ))}
                                        </span>
                                        {palette.name}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <details
                            className="rounded-md border border-border"
                            open={showColorFields}
                            onToggle={(e) => setShowColorFields(e.currentTarget.open)}
                        >
                            <summary className="cursor-pointer select-none px-3 py-2 text-sm text-muted-foreground hover:text-foreground">
                                Elke kleur apart kiezen
                            </summary>
                            <div className="space-y-5 border-t border-border p-3">
                                {COLOR_GROUPS.map((group) => (
                                    <div key={group.title}>
                                        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">{group.title}</p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {group.fields.map((field) => (
                                                <ColorField
                                                    key={field.key}
                                                    label={field.label}
                                                    value={design.colors[field.key]}
                                                    onChange={(value) => updateColor(field.key, value)}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </details>

                        <Choice
                            label="Lettertype"
                            options={POPUP_FONTS.map((value) => ({ value, label: POPUP_FONT_LABELS[value] }))}
                            value={design.font}
                            onChange={(value) => update("font", value)}
                        />

                        <Choice
                            label="Hoeken"
                            options={POPUP_CORNERS.map((value) => ({ value, label: POPUP_CORNER_LABELS[value] }))}
                            value={design.corners}
                            onChange={(value) => update("corners", value)}
                        />

                        <div className="flex flex-wrap gap-x-6 gap-y-2">
                            <Check label="Kader rond het titelblok" checked={design.showFrame} onChange={(value) => update("showFrame", value)} />
                            <Check label="Ornament onder de datum" checked={design.showOrnament} onChange={(value) => update("showOrnament", value)} />
                        </div>
                    </div>
                </Card>

                <Card title="Wanneer en waar">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="Tonen vanaf (optioneel)">
                            <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
                        </Field>
                        <Field label="Tonen tot (optioneel)" hint="Daarna verdwijnt de pop-up vanzelf.">
                            <Input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
                        </Field>
                        <Field label="Openen na" hint={design.delaySeconds === 0 ? "Meteen bij het openen van de pagina." : undefined}>
                            <div className="flex items-center gap-2">
                                <Input
                                    type="number"
                                    min={0}
                                    max={POPUP_LIMITS.delaySeconds}
                                    value={design.delaySeconds}
                                    onChange={(e) => update("delaySeconds", clamp(e.target.valueAsNumber, 0, POPUP_LIMITS.delaySeconds))}
                                    className="w-24"
                                />
                                <span className="text-muted-foreground">seconden</span>
                            </div>
                        </Field>
                        <Field label="Waar">
                            <select
                                value={design.pages}
                                onChange={(e) => update("pages", e.target.value as PopupDesign["pages"])}
                                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                            >
                                {POPUP_PAGES.map((value) => (
                                    <option key={value} value={value}>{POPUP_PAGES_LABELS[value]}</option>
                                ))}
                            </select>
                            <span className="block mt-1 text-xs text-muted-foreground">
                                Nooit tijdens het afrekenen, op de winkelmand, bij een bestelling of in de admin.
                            </span>
                        </Field>
                        <Field label="Hoe vaak" className="sm:col-span-2" hint={frequencyHint(design)}>
                            <div className="flex flex-wrap items-center gap-2">
                                <select
                                    value={design.frequency}
                                    onChange={(e) => update("frequency", e.target.value as PopupDesign["frequency"])}
                                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                >
                                    {POPUP_FREQUENCIES.map((value) => (
                                        <option key={value} value={value}>{POPUP_FREQUENCY_LABELS[value]}</option>
                                    ))}
                                </select>
                                {design.frequency === "days" && (
                                    <>
                                        <span className="text-muted-foreground">om de</span>
                                        <Input
                                            type="number"
                                            min={1}
                                            max={POPUP_LIMITS.frequencyDays}
                                            value={design.frequencyDays}
                                            onChange={(e) => update("frequencyDays", clamp(e.target.valueAsNumber, 1, POPUP_LIMITS.frequencyDays))}
                                            className="w-20"
                                        />
                                        <span className="text-muted-foreground">dagen</span>
                                    </>
                                )}
                            </div>
                        </Field>
                    </div>
                </Card>
            </div>

            {/* Live preview next to the form */}
            <aside className="lg:sticky lg:top-24 space-y-4 min-w-0">
                <Preview design={design} onTest={() => setTesting(true)} />
                <div className="flex items-center justify-end gap-3">
                    {isDirty && <span className="text-xs text-amber-800">Niet opgeslagen wijzigingen</span>}
                    <Button type="submit" disabled={!canSave}>
                        {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                        {popup.id ? "Opslaan" : "Pop-up aanmaken"}
                    </Button>
                </div>
            </aside>

            {testing && <PopupDialog design={design} onClose={() => setTesting(false)} linksInNewTab />}
        </form>
    )
}

function initialLinkChoice(design: PopupDesign): string {
    if (!design.ctaUrl) return ""
    if (LINK_PRESETS.some((preset) => preset.value === design.ctaUrl)) return design.ctaUrl
    if (design.ctaUrl.startsWith(MAPS_PREFIX)) return MAPS_LINK
    return CUSTOM_LINK
}

function isSuggestedLabel(label: string): boolean {
    return (
        LINK_PRESETS.some((preset) => preset.defaultLabel === label) ||
        label === "Bekijk de locatie" ||
        label === "Ontdek meer"
    )
}

function frequencyHint(design: PopupDesign): string {
    switch (design.frequency) {
        case "session":
            return "Komt een bezoeker later terug (nieuw tabblad of browser opnieuw geopend), dan ziet die hem opnieuw."
        case "days":
            return `Na het wegklikken ziet dezelfde bezoeker hem pas na ${design.frequencyDays} ${design.frequencyDays === 1 ? "dag" : "dagen"} terug.`
        case "once":
            return "Dezelfde bezoeker ziet hem nooit meer, ook niet als je hem aanpast. Maak een kopie om hem opnieuw te tonen."
        case "always":
            return "Bij elke keer dat iemand de site opent of vernieuwt. Handig om te testen, maar vervelend voor bezoekers."
    }
}

function clamp(value: number, min: number, max: number): number {
    return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : min
}

const Preview: FC<{ design: PopupDesign; onTest: () => void }> = ({ design, onTest }) => {
    const [device, setDevice] = useState<"desktop" | "phone">("desktop")
    const titleId = useId()
    const introId = useId()
    const box = popupBoxProps(design)

    return (
        <div className="rounded-lg border border-border overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Voorbeeld</span>
                <div className="flex items-center gap-1">
                    <DeviceButton active={device === "desktop"} onClick={() => setDevice("desktop")} label="Computer">
                        <Monitor className="h-4 w-4" />
                    </DeviceButton>
                    <DeviceButton active={device === "phone"} onClick={() => setDevice("phone")} label="Gsm">
                        <Smartphone className="h-4 w-4" />
                    </DeviceButton>
                    <button
                        type="button"
                        onClick={onTest}
                        className="ml-1 inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs hover:bg-muted transition"
                    >
                        <Eye className="h-3.5 w-3.5" />
                        Test als bezoeker
                    </button>
                </div>
            </div>
            {/* Dimmed like the page behind the pop-up */}
            <div className="flex justify-center bg-[rgba(13,31,34,0.7)] px-4 py-6">
                <div className={cn("w-full", device === "phone" ? "max-w-[358px]" : "max-w-[510px]")}>
                    <div className={cn(box.className, popupStyles.preview)} style={box.style}>
                        <PopupCard design={design} titleId={titleId} introId={introId} preview />
                    </div>
                </div>
            </div>
        </div>
    )
}

const DeviceButton: FC<{ active: boolean; onClick: () => void; label: string; children: ReactNode }> = ({
    active,
    onClick,
    label,
    children,
}) => (
    <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        aria-label={label}
        title={label}
        className={cn("rounded-md p-1.5 transition", active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted")}
    >
        {children}
    </button>
)

const Card: FC<{ title?: string; action?: ReactNode; children: ReactNode }> = ({ title, action, children }) => (
    <section className="bg-card border border-border rounded-lg p-5">
        {title && (
            <div className="flex items-start justify-between gap-4">
                <SectionTitle>{title}</SectionTitle>
                {action}
            </div>
        )}
        {children}
    </section>
)

type TextKey = {
    [K in keyof PopupDesign]: PopupDesign[K] extends string ? (K extends keyof typeof POPUP_LIMITS ? K : never) : never
}[keyof PopupDesign]

const TextField: FC<{
    label: string
    field: TextKey
    design: PopupDesign
    update: <K extends keyof PopupDesign>(key: K, value: PopupDesign[K]) => void
    placeholder?: string
    required?: boolean
    disabled?: boolean
    className?: string
}> = ({ label, field, design, update, placeholder, required, disabled, className }) => (
    <Field label={required ? `${label} *` : label} className={className}>
        <Input
            value={design[field]}
            onChange={(e) => update(field, e.target.value)}
            placeholder={placeholder}
            maxLength={POPUP_LIMITS[field]}
            required={required}
            disabled={disabled}
        />
    </Field>
)

const ColorField: FC<{ label: string; hint?: string; value: string; onChange: (value: string) => void }> = ({
    label,
    hint,
    value,
    onChange,
}) => {
    // The text field may be half typed; the color is only used when complete
    const [text, setText] = useState(value)
    const [lastValue, setLastValue] = useState(value)
    if (value !== lastValue) {
        setLastValue(value)
        setText(value)
    }

    return (
        <Field label={label} hint={hint}>
            <div className="flex items-center gap-2">
                <input
                    type="color"
                    value={value}
                    onChange={(e) => onChange(e.target.value.toUpperCase())}
                    className="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1"
                    aria-label={`${label} kiezen`}
                />
                <Input
                    value={text}
                    onChange={(e) => {
                        const next = e.target.value.trim()
                        setText(next)
                        const hex = next.startsWith("#") ? next : `#${next}`
                        if (/^#[0-9a-f]{6}$/i.test(hex)) onChange(hex.toUpperCase())
                    }}
                    className="font-mono uppercase w-28"
                    maxLength={7}
                    aria-label={`${label} als hexcode`}
                />
            </div>
        </Field>
    )
}

function Choice<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string
    options: { value: T; label: string }[]
    value: T
    onChange: (value: T) => void
}) {
    return (
        <div>
            <p className="text-sm text-muted-foreground mb-2">{label}</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
                {options.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={value === option.value}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            "rounded-full border px-3 py-1.5 text-sm transition",
                            value === option.value ? "border-primary bg-primary/5 font-medium" : "border-border hover:bg-muted"
                        )}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
        </div>
    )
}

const Check: FC<{ label: string; checked: boolean; onChange: (value: boolean) => void }> = ({ label, checked, onChange }) => (
    <label className="flex items-center gap-2 text-sm cursor-pointer">
        <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            className="h-4 w-4 accent-primary"
        />
        {label}
    </label>
)

export default PopupEditor
