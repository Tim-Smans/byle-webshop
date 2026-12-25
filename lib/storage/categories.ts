// Where a photo in the bucket is used, most important first. A photo used in
// several places gets the first one. Shared by the server (report) and the page.
export const CATEGORIES = [
  "artwork", // Photo of an art piece (Image table), with its small version
  "collection", // Collection cover
  "site", // Site photo shown now (hero, logo, ...)
  "order", // Only still used in orders (the art piece itself is gone)
  "support", // Photo in a support ticket
  "other", // Mentioned in a text (description, CV, ...)
  "siteHistory", // Site photo that stood somewhere before (popup history)
  "unused", // Not used anywhere
] as const

export type Category = (typeof CATEGORIES)[number]

export const CATEGORY_INFO: Record<Category, { label: string; description: string; color: string }> = {
  artwork: {
    label: "Kunstwerken",
    description: "Foto's van kunstwerken, met hun kleine versie voor de galerie",
    color: "bg-primary",
  },
  collection: {
    label: "Collecties",
    description: "Omslagfoto's van collecties",
    color: "bg-amber-500",
  },
  site: {
    label: "Site-foto's",
    description: "Foto's die nu op de site staan (achtergrond, logo, maatwerk, pop-up, ...)",
    color: "bg-emerald-600",
  },
  order: {
    label: "Enkel in bestellingen",
    description: "Het kunstwerk is verwijderd, maar de foto staat nog in bestellingen, mails en herroepingen",
    color: "bg-sky-600",
  },
  support: {
    label: "Supporttickets",
    description: "Foto's bij supporttickets",
    color: "bg-teal-600",
  },
  other: {
    label: "In teksten",
    description: "Gebruikt in een beschrijving, het CV of een andere tekst",
    color: "bg-violet-500",
  },
  siteHistory: {
    label: "Oude site-foto's",
    description: "Stonden vroeger op de site; nog terug te zetten via het potloodje",
    color: "bg-stone-400",
  },
  unused: {
    label: "Ongebruikt",
    description: "Nergens meer gebruikt",
    color: "bg-red-400",
  },
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B"
  const units = ["B", "KB", "MB", "GB"]
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${parseFloat((bytes / Math.pow(1024, i)).toFixed(1)).toLocaleString("nl-BE")} ${units[i]}`
}
