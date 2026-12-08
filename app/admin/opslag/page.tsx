import { isAdmin } from "@/lib/auth/admin-auth"
import { getBucketReport, type BucketReport } from "@/lib/storage/bucket-report"
import { CATEGORIES, CATEGORY_INFO, formatBytes } from "@/lib/storage/categories"
import StorageCleanup, { type CleanupFile } from "@/components/admin/storage/storage-cleanup"
import Link from "next/link"
import { redirect } from "next/navigation"
import { AlertTriangle, ArrowLeft, CheckCircle2, Files, HardDrive, Trash2 } from "lucide-react"

// Storage included in the Supabase plan
const STORAGE_LIMIT = 100 * 1024 * 1024 * 1024

const dateFormatter = new Intl.DateTimeFormat("nl-BE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Brussels",
})

export default async function StorageAdminPage() {
    const admin = await isAdmin()
    if (!admin) {
        redirect("/admin/login")
    }

    let report: BucketReport | null = null
    let error: string | null = null
    try {
        report = await getBucketReport()
    } catch (err) {
        error = err instanceof Error ? err.message : String(err)
    }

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
                <h1 className="text-3xl font-light tracking-tight text-primary mb-1">Opslag</h1>
                <p className="text-muted-foreground text-sm max-w-2xl">
                    Alle foto&apos;s in de Supabase-opslag (bucket &quot;images&quot;), en waar ze gebruikt worden.
                    Foto&apos;s die nergens meer gebruikt worden, kan je hier opruimen.
                </p>
            </div>

            {error || !report ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-800 flex gap-3">
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                    <div>
                        <p className="font-medium mb-1">Niet alles kon gelezen worden</p>
                        <p>
                            Om veilig te blijven kan er nu niets verwijderd worden: een foto die in gebruik is, zou
                            anders als ongebruikt kunnen lijken.
                        </p>
                        <p className="mt-2 font-mono text-xs opacity-80">{error}</p>
                    </div>
                </div>
            ) : (
                <Report report={report} />
            )}
        </div>
    )
}

function Report({ report }: { report: BucketReport }) {
    const { files, totalSize, byCategory } = report
    const unused = byCategory.unused
    const inUse = {
        count: files.length - unused.count,
        size: totalSize - unused.size,
    }
    const usedPct = Math.min(100, (totalSize / STORAGE_LIMIT) * 100)
    const largest = [...files].sort((a, b) => b.size - a.size).slice(0, 8)

    const toCleanup = (file: (typeof files)[number]): CleanupFile => ({
        name: file.name,
        size: file.size,
        publicUrl: file.publicUrl,
        recent: file.recent,
        createdLabel: file.createdAt ? dateFormatter.format(new Date(file.createdAt)) : null,
    })

    return (
        <>
            {/* Totals */}
            <section className="mb-10">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="col-span-2 bg-card border border-border rounded-lg p-4 flex flex-col gap-2">
                        <HardDrive size={18} className="text-primary opacity-70" />
                        <div className="text-2xl font-light text-primary">{formatBytes(totalSize)}</div>
                        <div className="h-1.5 rounded-full bg-border overflow-hidden">
                            <div
                                className="h-full rounded-full bg-primary/60"
                                style={{ width: `${Math.max(usedPct, totalSize > 0 ? 0.5 : 0)}%` }}
                            />
                        </div>
                        <div className="text-xs text-muted-foreground">
                            {usedPct.toLocaleString("nl-BE", { maximumFractionDigits: 2 })}% van 100 GB gebruikt
                        </div>
                    </div>
                    <Stat icon={<Files size={18} />} label="Bestanden" value={files.length.toLocaleString("nl-BE")} />
                    <Stat
                        icon={unused.count > 0 ? <Trash2 size={18} /> : <CheckCircle2 size={18} />}
                        label="Ongebruikt"
                        value={unused.count.toLocaleString("nl-BE")}
                        subtitle={formatBytes(unused.size)}
                        accent={unused.count > 0 ? "text-red-700" : "text-emerald-700"}
                    />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    {inUse.count.toLocaleString("nl-BE")} bestanden ({formatBytes(inUse.size)}) zijn in gebruik of
                    nog terug te zetten.
                </p>
            </section>

            {/* Breakdown */}
            <section className="mb-10">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">
                    Waarvoor wordt de opslag gebruikt?
                </h2>
                <div className="bg-card border border-border rounded-lg p-5">
                    <div className="flex h-3 rounded-full overflow-hidden bg-border mb-5">
                        {CATEGORIES.map((category) => {
                            const size = byCategory[category].size
                            if (size === 0 || totalSize === 0) return null
                            return (
                                <div
                                    key={category}
                                    className={CATEGORY_INFO[category].color}
                                    style={{ width: `${(size / totalSize) * 100}%` }}
                                    title={`${CATEGORY_INFO[category].label}: ${formatBytes(size)}`}
                                />
                            )
                        })}
                    </div>
                    <ul className="divide-y divide-border">
                        {CATEGORIES.map((category) => {
                            const { count, size } = byCategory[category]
                            const info = CATEGORY_INFO[category]
                            return (
                                <li key={category} className="flex items-start gap-3 py-2.5">
                                    <span className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${info.color}`} />
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm text-foreground">{info.label}</div>
                                        <div className="text-xs text-muted-foreground">{info.description}</div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="text-sm text-foreground tabular-nums">{formatBytes(size)}</div>
                                        <div className="text-xs text-muted-foreground tabular-nums">
                                            {count.toLocaleString("nl-BE")} bestand{count === 1 ? "" : "en"}
                                        </div>
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </div>
            </section>

            {/* Largest files */}
            {largest.length > 0 && (
                <section className="mb-10">
                    <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">
                        Grootste bestanden
                    </h2>
                    <ul className="bg-card border border-border rounded-lg divide-y divide-border">
                        {largest.map((file) => (
                            <li key={file.name} className="flex items-center gap-3 p-3">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={file.publicUrl}
                                    alt=""
                                    loading="lazy"
                                    className="h-10 w-10 rounded object-cover bg-muted shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                    <a
                                        href={file.publicUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="block truncate font-mono text-xs text-foreground hover:underline"
                                    >
                                        {file.name}
                                    </a>
                                    <div className="text-xs text-muted-foreground">
                                        {CATEGORY_INFO[file.category].label}
                                    </div>
                                </div>
                                <div className="text-sm tabular-nums text-foreground shrink-0">
                                    {formatBytes(file.size)}
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <StorageCleanup
                unused={files.filter((file) => file.category === "unused").map(toCleanup)}
                history={files.filter((file) => file.category === "siteHistory").map(toCleanup)}
            />
        </>
    )
}

function Stat({
    icon,
    label,
    value,
    subtitle,
    accent = "text-primary",
}: {
    icon: React.ReactNode
    label: string
    value: string
    subtitle?: string
    accent?: string
}) {
    return (
        <div className="bg-card border border-border rounded-lg p-4 flex flex-col gap-2">
            <div className={`${accent} opacity-70`}>{icon}</div>
            <div className={`text-2xl font-light ${accent}`}>{value}</div>
            <div className="text-xs text-muted-foreground leading-tight">{label}</div>
            {subtitle && <div className="text-xs text-muted-foreground font-medium">{subtitle}</div>}
        </div>
    )
}
