// Pop-up: shared by the site, the admin and the server.
// The layout of the BALANS expo pop-up in the style of the website is the
// default design; everything can be changed.

export const POPUP_FONTS = ["site", "classic"] as const
export type PopupFont = (typeof POPUP_FONTS)[number]

export const POPUP_FONT_LABELS: Record<PopupFont, string> = {
  site: "Zoals de website",
  classic: "Klassiek (Georgia)",
}

export const POPUP_CORNERS = ["rounded", "sharp"] as const
export type PopupCorners = (typeof POPUP_CORNERS)[number]

export const POPUP_CORNER_LABELS: Record<PopupCorners, string> = {
  rounded: "Afgerond, zoals de website",
  sharp: "Recht",
}

export const POPUP_FREQUENCIES = ["session", "days", "once", "always"] as const
export type PopupFrequency = (typeof POPUP_FREQUENCIES)[number]

export const POPUP_FREQUENCY_LABELS: Record<PopupFrequency, string> = {
  session: "Eén keer per bezoek",
  days: "Eén keer per aantal dagen",
  once: "Maar één keer per bezoeker",
  always: "Bij elke keer dat de site geladen wordt",
}

export const POPUP_PAGES = ["all", "home"] as const
export type PopupPages = (typeof POPUP_PAGES)[number]

export const POPUP_PAGES_LABELS: Record<PopupPages, string> = {
  all: "Op elke pagina",
  home: "Alleen op de homepagina",
}

export const POPUP_IMAGE_PLACEMENTS = ["below-header", "header-background"] as const
export type PopupImagePlacement = (typeof POPUP_IMAGE_PLACEMENTS)[number]

export const POPUP_IMAGE_PLACEMENT_LABELS: Record<PopupImagePlacement, string> = {
  "below-header": "Onder de titel",
  "header-background": "Achter de titel",
}

export interface PopupColors {
  // Title block: background, small texts (name, subtitle), the title, and
  // the accent (kicker, frame, ornament)
  headerBackground: string
  headerText: string
  title: string
  accent: string
  // Lower part: background, text, and the highlighted line (opening hours)
  background: string
  text: string
  highlight: string
  // Button
  button: string
  buttonText: string
}

export const POPUP_COLOR_KEYS: (keyof PopupColors)[] = [
  "headerBackground",
  "headerText",
  "title",
  "accent",
  "background",
  "text",
  "highlight",
  "button",
  "buttonText",
]

// Everything the visitor sees, and when. An empty text is not shown.
export interface PopupDesign {
  wordmark: string
  kicker: string
  title: string
  subtitle: string
  date: string
  time: string
  intro: string
  venue: string
  address: string
  ctaLabel: string
  // Starts with / (a page of the webshop) or https://; empty = no button
  ctaUrl: string
  signature: string
  imageUrl: string | null
  imageAlt: string
  imagePlacement: PopupImagePlacement
  colors: PopupColors
  font: PopupFont
  corners: PopupCorners
  showFrame: boolean
  showOrnament: boolean
  delaySeconds: number
  frequency: PopupFrequency
  frequencyDays: number
  pages: PopupPages
}

export const POPUP_LIMITS = {
  name: 80,
  wordmark: 60,
  kicker: 80,
  title: 40,
  subtitle: 120,
  date: 80,
  time: 80,
  intro: 600,
  venue: 80,
  address: 120,
  ctaLabel: 40,
  ctaUrl: 500,
  signature: 160,
  imageAlt: 200,
  delaySeconds: 60,
  frequencyDays: 365,
} as const

type TextField =
  | "wordmark"
  | "kicker"
  | "title"
  | "subtitle"
  | "date"
  | "time"
  | "intro"
  | "venue"
  | "address"
  | "ctaLabel"
  | "ctaUrl"
  | "signature"
  | "imageAlt"

const TEXT_FIELDS: TextField[] = [
  "wordmark",
  "kicker",
  "title",
  "subtitle",
  "date",
  "time",
  "intro",
  "venue",
  "address",
  "ctaLabel",
  "ctaUrl",
  "signature",
  "imageAlt",
]

// The colors of the website (app/globals.css): cream, brown, oker, and the
// petrol and gold of the buttons (.btn-green)
export const DEFAULT_POPUP_COLORS: PopupColors = {
  headerBackground: "#FCEED1",
  headerText: "#6B4426",
  title: "#CC4B1B",
  accent: "#AC4E16",
  background: "#FFF8EC",
  text: "#6B4426",
  highlight: "#15474C",
  button: "#15474C",
  buttonText: "#E0A247",
}

// The colors of the original BALANS expo concept
export const BALANS_POPUP_COLORS: PopupColors = {
  headerBackground: "#17474C",
  headerText: "#FDF3E6",
  title: "#DCA351",
  accent: "#DCA351",
  background: "#FDF3E6",
  text: "#17474C",
  highlight: "#A92924",
  button: "#17474C",
  buttonText: "#FDF3E6",
}

export function googleMapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

// The BALANS expo pop-up, in the style of the website
export const DEFAULT_POPUP_DESIGN: PopupDesign = {
  wordmark: "Art by Lé",
  kicker: "Open expo · Nieuwe collectie",
  title: "BALANS",
  subtitle: "Harmonie in verscheidenheid",
  date: "10 & 11 april 2027",
  time: "11–18 u · Vrije inloop",
  intro:
    "Ontdek een nieuwe collectie mixed media schilderijen waarin textuur, gevoel, contrast, rust en beweging samenkomen.",
  venue: "Kunsthuis K266",
  address: "Kapellei 266 · Halle-Zoersel",
  ctaLabel: "Bekijk de locatie",
  ctaUrl: googleMapsUrl("Kunsthuis K266, Kapellei 266, Halle-Zoersel, België"),
  signature: "Kunst die je niet alleen ziet, maar ook beleeft.",
  imageUrl: null,
  imageAlt: "",
  imagePlacement: "below-header",
  colors: DEFAULT_POPUP_COLORS,
  font: "site",
  corners: "rounded",
  showFrame: true,
  showOrnament: true,
  delaySeconds: 3,
  frequency: "session",
  frequencyDays: 7,
  pages: "all",
}

// Same look, without the BALANS texts: a starting point for something new
export const EMPTY_POPUP_DESIGN: PopupDesign = {
  ...DEFAULT_POPUP_DESIGN,
  wordmark: "Art by Lé",
  kicker: "",
  title: "",
  subtitle: "",
  date: "",
  time: "",
  intro: "",
  venue: "",
  address: "",
  ctaLabel: "",
  ctaUrl: "",
  signature: "",
}

// Color sets for the admin; the first one is the default
// A dark title block with one color for the block, the text and the button
function darkHeader(main: string, accent: string, background: string, highlight: string): PopupColors {
  return {
    headerBackground: main,
    headerText: background,
    title: accent,
    accent,
    background,
    text: main,
    highlight,
    button: main,
    buttonText: background,
  }
}

export const POPUP_PALETTES: { name: string; colors: PopupColors }[] = [
  { name: "Website (standaard)", colors: DEFAULT_POPUP_COLORS },
  { name: "BALANS petrol & goud", colors: BALANS_POPUP_COLORS },
  { name: "Atelier bruin", colors: darkHeader("#6B4426", "#E0A247", "#FCEED1", "#CC4B1B") },
  { name: "Bordeaux", colors: darkHeader("#6A0F0D", "#DCA351", "#FBF1E7", "#15474C") },
  { name: "Nacht", colors: darkHeader("#1F2328", "#DCA351", "#F5F1EA", "#A92924") },
]

const HEX_COLOR = /^#[0-9a-f]{6}$/i

// "/page" or "https://...", or empty
export function isValidPopupLink(url: string): boolean {
  return url === "" || (/^\/(?!\/)/.test(url) || /^https:\/\/[^\s]+$/.test(url))
}

export function isExternalLink(url: string): boolean {
  return /^https:\/\//.test(url)
}

function pick<T extends string>(options: readonly T[], value: unknown, fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const number = Math.round(Number(value))
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
}

function cleanText(value: unknown, max: number, multiline: boolean): string {
  let text = typeof value === "string" ? value : ""
  text = multiline
    ? text.replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n")
    : text.replace(/\s+/g, " ")
  return text.trim().slice(0, max)
}

// Anything (a database row, a form) -> a complete, safe design. Unknown or
// broken values fall back to the default design.
export function normalizePopupDesign(input: unknown): PopupDesign {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>
  const rawColors = (raw.colors && typeof raw.colors === "object" ? raw.colors : {}) as Record<string, unknown>

  const design = { ...DEFAULT_POPUP_DESIGN }
  for (const field of TEXT_FIELDS) {
    design[field] = field in raw ? cleanText(raw[field], POPUP_LIMITS[field], field === "intro") : DEFAULT_POPUP_DESIGN[field]
  }
  if (!isValidPopupLink(design.ctaUrl)) design.ctaUrl = ""

  // Saved before the colors were split up: main, accent, background, highlight
  const isOldFormat = !("headerBackground" in rawColors) && "main" in rawColors
  const sourceColors = isOldFormat
    ? darkHeader(
        String(rawColors.main),
        String(rawColors.accent),
        String(rawColors.background),
        String(rawColors.highlight)
      )
    : rawColors

  const colors = { ...DEFAULT_POPUP_COLORS }
  for (const key of POPUP_COLOR_KEYS) {
    const value = sourceColors[key]
    if (typeof value === "string" && HEX_COLOR.test(value)) colors[key] = value.toUpperCase()
  }

  return {
    ...design,
    imageUrl: typeof raw.imageUrl === "string" && /^https:\/\//.test(raw.imageUrl) ? raw.imageUrl : null,
    imagePlacement: pick(POPUP_IMAGE_PLACEMENTS, raw.imagePlacement, DEFAULT_POPUP_DESIGN.imagePlacement),
    colors,
    font: pick(POPUP_FONTS, raw.font, DEFAULT_POPUP_DESIGN.font),
    corners: pick(POPUP_CORNERS, raw.corners, DEFAULT_POPUP_DESIGN.corners),
    showFrame: typeof raw.showFrame === "boolean" ? raw.showFrame : DEFAULT_POPUP_DESIGN.showFrame,
    showOrnament: typeof raw.showOrnament === "boolean" ? raw.showOrnament : DEFAULT_POPUP_DESIGN.showOrnament,
    delaySeconds: clampInt(raw.delaySeconds, 0, POPUP_LIMITS.delaySeconds, DEFAULT_POPUP_DESIGN.delaySeconds),
    frequency: pick(POPUP_FREQUENCIES, raw.frequency, DEFAULT_POPUP_DESIGN.frequency),
    frequencyDays: clampInt(raw.frequencyDays, 1, POPUP_LIMITS.frequencyDays, DEFAULT_POPUP_DESIGN.frequencyDays),
    pages: pick(POPUP_PAGES, raw.pages, DEFAULT_POPUP_DESIGN.pages),
  }
}

// Where a pop-up stands, for the admin
export type PopupStatusTone = "live" | "planned" | "warning" | "muted"
export interface PopupStatus {
  label: string
  tone: PopupStatusTone
  // The one visitors get now
  isLive: boolean
}

// The pop-up as the visitor gets it
export interface SitePopupData {
  id: string
  design: PopupDesign
  // The pop-up is not opened before / after these moments (the page may be
  // cached a little longer than the planning)
  startsAt: string | null
  endsAt: string | null
}

// Pages where a pop-up would only be in the way: checkout, orders, legal
// forms and the admin
const NEVER_ON = ["/admin", "/afrekenen", "/winkelmand", "/bestelling", "/herroepen", "/herroeping"]

export function popupAllowedOn(pathname: string, pages: PopupPages): boolean {
  if (NEVER_ON.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) return false
  return pages === "all" || pathname === "/"
}
