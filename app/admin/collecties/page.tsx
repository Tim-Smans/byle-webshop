import { isAdmin } from "@/lib/auth/admin-auth"
import { createAdminClient } from "@/lib/supabase/admin"
import { SOLD_COLLECTION_ID } from "@/lib/services/art-piece-service"
import CollectionsManager, { type AdminCollection } from "@/components/admin/collections/collections-manager"
import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"

async function getCollections(): Promise<AdminCollection[]> {
    const supabase = createAdminClient()

    const { data, error } = await supabase
        .from("Collection")
        .select("id, title, description, thumbnailUrl, index")
        .order("index", { ascending: true, nullsFirst: false })
        .order("title", { ascending: true })
    if (error) throw new Error(error.message)

    // Number of art pieces per collection (a handful of collections: one count each)
    const counts = await Promise.all(
        (data ?? []).map(async (row) => {
            const { count, error: countError } = await supabase
                .from("ArtPiece")
                .select("id", { count: "exact", head: true })
                .eq("collectionId", row.id)
            if (countError) throw new Error(countError.message)
            return count ?? 0
        })
    )

    return (data ?? []).map((row, i) => ({
        id: row.id,
        title: (row.title ?? "").trim(),
        description: (row.description ?? "").trim(),
        thumbnailUrl: row.thumbnailUrl ?? "",
        pieceCount: counts[i],
        isSoldCollection: row.id === SOLD_COLLECTION_ID,
    }))
}

export default async function CollectionsAdminPage() {
    const admin = await isAdmin()
    if (!admin) {
        redirect("/admin/login")
    }

    const collections = await getCollections()

    return (
        <div className="min-h-screen px-6 pt-28 pb-10 max-w-5xl mx-auto">
            <Link
                href="/admin"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8 text-sm"
            >
                <ArrowLeft className="h-4 w-4" />
                Terug naar dashboard
            </Link>

            <div className="mb-10">
                <h1 className="text-3xl font-light tracking-tight text-primary mb-1">Collecties</h1>
                <p className="text-muted-foreground text-sm max-w-2xl">
                    De collecties staan op de homepagina en in de filter van de galerie, in deze volgorde. Pas
                    hier de naam, de beschrijving en de omslagfoto aan, verander de volgorde of maak een nieuwe
                    collectie.
                </p>
            </div>

            <CollectionsManager collections={collections} />
        </div>
    )
}
