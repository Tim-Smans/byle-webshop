"use client"

import { FC, ReactNode, useState } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp, ExternalLink, ImageUp, Layers, Loader2, Pencil, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { SiteImageDialog } from "@/components/shared/site-image-dialog"
import { useFeedback } from "@/lib/context/feedback-context"
import { useSiteImages } from "@/lib/context/site-images-context"
import { collectionPhotoSlot } from "@/lib/collections/photo-slot"
import { cn } from "@/lib/utils"
import {
    createCollection,
    deleteCollection,
    moveCollection,
    updateCollection,
} from "@/app/admin/collecties/actions"

export interface AdminCollection {
    id: string
    title: string
    description: string
    // Built-in photo, shown until a photo is chosen for the collection
    thumbnailUrl: string
    pieceCount: number
    // Sold works are moved here automatically: it cannot be deleted
    isSoldCollection: boolean
}

const TITLE_MAX = 100
const DESCRIPTION_MAX = 1000

const CollectionsManager: FC<{ collections: AdminCollection[] }> = ({ collections }) => {
    // Collection whose photo popup is open
    const [photoFor, setPhotoFor] = useState<string | null>(null)
    const photoCollection = collections.find((collection) => collection.id === photoFor) ?? null

    return (
        <div className="space-y-12">
            <section>
                <SectionTitle>Alle collecties</SectionTitle>
                {collections.length === 0 ? (
                    <div className="bg-card border border-border rounded-lg p-8 text-center text-muted-foreground text-sm">
                        <Layers size={20} className="mx-auto mb-3 opacity-60" />
                        Nog geen collecties. Maak hieronder de eerste.
                    </div>
                ) : (
                    <ul className="space-y-4">
                        {collections.map((collection, index) => (
                            <CollectionRow
                                key={collection.id}
                                collection={collection}
                                isFirst={index === 0}
                                isLast={index === collections.length - 1}
                                onChangePhoto={() => setPhotoFor(collection.id)}
                            />
                        ))}
                    </ul>
                )}
            </section>

            <NewCollectionForm onCreated={setPhotoFor} />

            {photoCollection && (
                <PhotoDialog collection={photoCollection} onClose={() => setPhotoFor(null)} />
            )}
        </div>
    )
}

const SectionTitle: FC<{ children: ReactNode }> = ({ children }) => (
    <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">{children}</h2>
)

// The photo shown now: the one chosen for the collection, or the built-in one
function useCollectionPhoto(collection: AdminCollection) {
    const { images } = useSiteImages()
    return images[collectionPhotoSlot(collection.id)] ?? collection.thumbnailUrl
}

const PhotoDialog: FC<{ collection: AdminCollection; onClose: () => void }> = ({ collection, onClose }) => {
    const currentSrc = useCollectionPhoto(collection)
    return (
        <SiteImageDialog
            open
            onOpenChange={(open) => !open && onClose()}
            slot={collectionPhotoSlot(collection.id)}
            label={`Collectie “${collection.title}” – omslagfoto op de homepagina`}
            defaultSrc={collection.thumbnailUrl}
            currentSrc={currentSrc}
        />
    )
}

// Looks like the card on the homepage
const CollectionPreview: FC<{ collection: AdminCollection; title: string; onChangePhoto: () => void }> = ({
    collection,
    title,
    onChangePhoto,
}) => {
    const src = useCollectionPhoto(collection)
    return (
        <button
            type="button"
            onClick={onChangePhoto}
            className="group relative block w-full sm:w-64 shrink-0 aspect-4/3 overflow-hidden rounded-md bg-muted text-left"
            aria-label={`Foto aanpassen: ${collection.title}`}
        >
            {src ? (
                // Plain img: photos may come from any host
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
                <span className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
                    Nog geen foto
                </span>
            )}
            <span className="absolute inset-0 bg-linear-to-t from-foreground/80 via-foreground/20 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 p-3 text-sm font-medium text-background line-clamp-2">
                {title || "Naamloze collectie"}
            </span>
            <span className="absolute top-2 right-2 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground shadow-sm ring-1 ring-border opacity-90 transition-opacity group-hover:opacity-100">
                <ImageUp className="h-3.5 w-3.5" />
                Foto wijzigen
            </span>
        </button>
    )
}

const CollectionRow: FC<{
    collection: AdminCollection
    isFirst: boolean
    isLast: boolean
    onChangePhoto: () => void
}> = ({ collection, isFirst, isLast, onChangePhoto }) => {
    const { showError, showWarning } = useFeedback()
    const [isEditing, setIsEditing] = useState(false)
    const [isBusy, setIsBusy] = useState(false)
    const [title, setTitle] = useState(collection.title)
    const [description, setDescription] = useState(collection.description)

    const run = async (action: () => Promise<void>, failure: string) => {
        setIsBusy(true)
        try {
            await action()
            return true
        } catch (err) {
            showError(err instanceof Error ? err.message : failure)
            return false
        } finally {
            setIsBusy(false)
        }
    }

    const save = async () => {
        const ok = await run(() => updateCollection(collection.id, { title, description }), "Opslaan mislukt")
        if (ok) setIsEditing(false)
    }

    const cancel = () => {
        setTitle(collection.title)
        setDescription(collection.description)
        setIsEditing(false)
    }

    const deleteBlocker = collection.isSoldCollection
        ? "Verkochte werken komen automatisch in deze collectie: ze kan niet verwijderd worden."
        : collection.pieceCount > 0
            ? "Enkel een lege collectie kan verwijderd worden. Verplaats eerst de kunstwerken."
            : null

    const confirmDelete = () =>
        showWarning(`De collectie “${collection.title}” verwijderen?`, () =>
            run(() => deleteCollection(collection.id), "Verwijderen mislukt")
        )

    return (
        <li
            className={cn(
                "flex flex-col sm:flex-row gap-5 rounded-lg border bg-card p-4",
                isEditing ? "border-primary/40 bg-primary/5" : "border-border"
            )}
        >
            <CollectionPreview
                collection={collection}
                title={isEditing ? title : collection.title}
                onChangePhoto={onChangePhoto}
            />

            <div className="flex-1 min-w-0 flex flex-col gap-3">
                {isEditing ? (
                    <CollectionFields
                        idPrefix={collection.id}
                        title={title}
                        description={description}
                        disabled={isBusy}
                        onTitle={setTitle}
                        onDescription={setDescription}
                    />
                ) : (
                    <div>
                        <h3 className="font-medium text-foreground">{collection.title}</h3>
                        {collection.description ? (
                            <p className="mt-1 text-sm text-muted-foreground whitespace-pre-line">{collection.description}</p>
                        ) : (
                            <p className="mt-1 text-sm italic text-muted-foreground">Geen beschrijving</p>
                        )}
                    </div>
                )}

                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="rounded-full bg-muted px-2 py-0.5">
                        {collection.pieceCount === 1 ? "1 kunstwerk" : `${collection.pieceCount} kunstwerken`}
                    </span>
                    {collection.isSoldCollection && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">Verkochte werken</span>
                    )}
                    <Link
                        href={`/gallery?collectionId=${collection.id}`}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                        Bekijk in de galerie
                        <ExternalLink size={12} />
                    </Link>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                    {isEditing ? (
                        <>
                            <Button size="sm" onClick={save} disabled={isBusy || !title.trim()}>
                                {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                                Opslaan
                            </Button>
                            <Button size="sm" variant="outline" onClick={cancel} disabled={isBusy}>
                                Annuleren
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button size="sm" variant="outline" onClick={() => setIsEditing(true)} disabled={isBusy}>
                                <Pencil className="h-3.5 w-3.5" />
                                Aanpassen
                            </Button>
                            <Button size="sm" variant="outline" onClick={onChangePhoto} disabled={isBusy}>
                                <ImageUp className="h-3.5 w-3.5" />
                                Foto
                            </Button>
                            <div className="flex items-center">
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => run(() => moveCollection(collection.id, -1), "Verplaatsen mislukt")}
                                    disabled={isBusy || isFirst}
                                    aria-label="Naar boven"
                                    title="Naar boven"
                                >
                                    <ArrowUp className="h-4 w-4" />
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => run(() => moveCollection(collection.id, 1), "Verplaatsen mislukt")}
                                    disabled={isBusy || isLast}
                                    aria-label="Naar beneden"
                                    title="Naar beneden"
                                >
                                    <ArrowDown className="h-4 w-4" />
                                </Button>
                            </div>
                            <span title={deleteBlocker ?? undefined} className="ml-auto">
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={confirmDelete}
                                    disabled={isBusy || !!deleteBlocker}
                                    className="text-muted-foreground hover:text-red-700"
                                    aria-label="Collectie verwijderen"
                                >
                                    {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                                    Verwijderen
                                </Button>
                            </span>
                        </>
                    )}
                </div>
            </div>
        </li>
    )
}

const CollectionFields: FC<{
    idPrefix: string
    title: string
    description: string
    disabled: boolean
    onTitle: (value: string) => void
    onDescription: (value: string) => void
}> = ({ idPrefix, title, description, disabled, onTitle, onDescription }) => (
    <div className="space-y-3">
        <div>
            <label htmlFor={`${idPrefix}-title`} className="block text-xs font-medium text-muted-foreground mb-1">
                Naam
            </label>
            <Input
                id={`${idPrefix}-title`}
                value={title}
                maxLength={TITLE_MAX}
                disabled={disabled}
                onChange={(e) => onTitle(e.target.value)}
                placeholder="bv. Intuïtieve schilderijen"
            />
        </div>
        <div>
            <label htmlFor={`${idPrefix}-description`} className="block text-xs font-medium text-muted-foreground mb-1">
                Beschrijving <span className="font-normal">(op de homepagina, onder de naam)</span>
            </label>
            <Textarea
                id={`${idPrefix}-description`}
                value={description}
                maxLength={DESCRIPTION_MAX}
                disabled={disabled}
                rows={3}
                onChange={(e) => onDescription(e.target.value)}
                placeholder="Een korte zin over de werken in deze collectie"
            />
        </div>
    </div>
)

const NewCollectionForm: FC<{ onCreated: (id: string) => void }> = ({ onCreated }) => {
    const { showError } = useFeedback()
    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")
    const [isSaving, setIsSaving] = useState(false)

    const create = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSaving(true)
        try {
            const id = await createCollection({ title, description })
            setTitle("")
            setDescription("")
            // Choose the cover photo right away
            onCreated(id)
        } catch (err) {
            showError(err instanceof Error ? err.message : "Aanmaken mislukt")
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <section>
            <SectionTitle>Nieuwe collectie</SectionTitle>
            <form onSubmit={create} className="rounded-lg border border-border bg-card p-5 space-y-4">
                <CollectionFields
                    idPrefix="new"
                    title={title}
                    description={description}
                    disabled={isSaving}
                    onTitle={setTitle}
                    onDescription={setDescription}
                />
                <div className="flex flex-wrap items-center gap-3">
                    <Button type="submit" disabled={isSaving || !title.trim()}>
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                        Collectie aanmaken
                    </Button>
                    <p className="text-xs text-muted-foreground">
                        Daarna kies je meteen de omslagfoto. De collectie komt onderaan te staan.
                    </p>
                </div>
            </form>
        </section>
    )
}

export default CollectionsManager
