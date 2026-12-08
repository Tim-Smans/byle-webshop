import "server-only"
import { readFileSync } from "node:fs"
import path from "node:path"
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer"
import { vatBreakdown } from "./invoice-lines"
import { VAT_EXEMPTION_NOTE } from "../shop/config"
import type { Invoice, InvoiceParty } from "./types"

const money = new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" })
const date = new Intl.DateTimeFormat("nl-BE", { dateStyle: "long", timeZone: "Europe/Brussels" })

const WEBSITE = "www.artbyle.be"

// Brand colours from the invoice template
const PAPER = "#FCF8F0"
const TEAL = "#15474C"
const GOLD = "#E0A247"
const WINE = "#6A0F0D"
const BLUSH = "#F4E5DC"
const INK = "#14282a"

// Georgia is not available in the PDF renderer; Times is the closest built-in serif
const SERIF = "Times-Roman"
const SERIF_BOLD = "Times-Bold"
const SERIF_ITALIC = "Times-Italic"

// Read once per server instance. The file is added to the server bundle via
// outputFileTracingIncludes in next.config.ts.
let logo: Buffer | null = null
function getLogo(): Buffer {
  logo ??= readFileSync(path.join(process.cwd(), "lib/invoicing/assets/invoice-logo.png"))
  return logo
}

const BODY_SIZE = 11

const styles = StyleSheet.create({
  page: {
    paddingTop: "15mm",
    paddingHorizontal: "16mm",
    // Leaves room for the fixed footer at the bottom of every page
    paddingBottom: "46mm",
    backgroundColor: PAPER,
    fontFamily: SERIF,
    fontSize: BODY_SIZE,
    color: INK,
  },
  outerFrame: {
    position: "absolute",
    top: "4mm",
    left: "4mm",
    right: "4mm",
    bottom: "4mm",
    borderWidth: "1mm",
    borderColor: TEAL,
  },
  innerFrame: {
    position: "absolute",
    top: "6.5mm",
    left: "6.5mm",
    right: "6.5mm",
    bottom: "6.5mm",
    borderWidth: "0.3mm",
    borderColor: GOLD,
  },

  header: { flexDirection: "row", alignItems: "center", marginBottom: "9mm" },
  headerCell: { width: "50%" },
  logo: { width: "80mm", height: "62mm", objectFit: "contain", objectPositionX: 0 },
  heading: { alignItems: "center" },
  title: { fontSize: 23, color: WINE, letterSpacing: 1.6, marginBottom: "3mm" },
  numberRow: { flexDirection: "row", alignItems: "center" },
  numberRule: { width: "12mm", height: 1, backgroundColor: GOLD, marginHorizontal: "3mm" },
  number: { fontSize: 16 },

  addresses: { flexDirection: "row", marginBottom: "9mm" },
  addressLeft: { width: "50%", paddingRight: "8mm" },
  addressRight: { width: "50%", paddingLeft: "8mm" },
  sectionTitle: {
    fontSize: 13,
    color: WINE,
    letterSpacing: 0.8,
    borderBottomWidth: 1,
    borderColor: GOLD,
    paddingBottom: "2mm",
    marginBottom: "3mm",
    lineHeight: 1,
  },
  bold: { fontFamily: SERIF_BOLD },
  party: { fontSize: BODY_SIZE, lineHeight: 1.4 },

  meta: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: "9mm", fontSize: 10 },
  metaItem: { flexDirection: "row", alignItems: "center", marginBottom: "2mm" },
  metaLabel: { fontFamily: SERIF_BOLD, backgroundColor: BLUSH, color: WINE, padding: "2mm", marginRight: "1.5mm" },

  // Every row draws its full frame (overlapping its neighbour by 1pt so lines
  // stay single), so rows split over pages never lose or leave stray borders
  row: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderColor: GOLD,
    marginTop: -1,
  },
  cell: { borderRightWidth: 1, borderColor: GOLD, padding: "3mm" },
  headCell: { backgroundColor: WINE, color: "#ffffff", letterSpacing: 0.5 },
  center: { textAlign: "center" },
  right: { textAlign: "right" },
  totalLabel: { backgroundColor: BLUSH, color: WINE, fontFamily: SERIF_BOLD, textAlign: "right" },
  totalValue: { backgroundColor: WINE, color: "#ffffff", fontFamily: SERIF_BOLD, textAlign: "right" },
  grandTotal: { fontSize: 14 },

  notes: { marginTop: "7mm", fontSize: BODY_SIZE, lineHeight: 1.5 },
  italic: { fontFamily: SERIF_ITALIC },

  footer: {
    position: "absolute",
    bottom: "13mm",
    left: "16mm",
    right: "16mm",
    alignItems: "center",
    fontSize: 9,
    lineHeight: 1.5,
    textAlign: "center",
  },
  ornament: {
    color: WINE,
    width: "55mm",
    textAlign: "center",
    borderBottomWidth: 1,
    borderColor: GOLD,
    paddingBottom: "2mm",
    marginBottom: "5mm",
  },
  website: { color: WINE, fontSize: 12, fontFamily: SERIF_BOLD },
})

function addressLines(party: InvoiceParty): string[] {
  return [
    party.street,
    [party.postalCode, party.city].filter(Boolean).join(" "),
    party.country,
  ].filter((line): line is string => Boolean(line))
}

function Party({ party, role }: { party: InvoiceParty; role: "seller" | "buyer" }) {
  const vat = party.vatNumber ? `Btw: ${party.vatNumber}` : null
  const enterprise = party.enterpriseNumber ? `Ondernemingsnr.: ${party.enterpriseNumber}` : null
  const details = (
    role === "seller"
      ? [vat, enterprise, party.email, party.phone]
      : [party.email, party.phone, vat, enterprise]
  ).filter((line): line is string => Boolean(line))

  const address = [party.companyName ? party.name : null, ...addressLines(party)].filter(Boolean)

  return (
    <Text style={styles.party}>
      <Text style={styles.bold}>{party.companyName || party.name}</Text>
      {address.length > 0 && `\n${address.join("\n")}`}
      {details.length > 0 && `\n\n${details.join("\n")}`}
    </Text>
  )
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text>{value}</Text>
    </View>
  )
}

interface Column {
  label: string
  width: string
  align?: "center" | "right"
}

function InvoiceDocument({ invoice }: { invoice: Invoice }) {
  const isCreditNote = invoice.type === "credit_note"
  // Based on the invoice itself, so invoices issued with VAT keep their layout
  const vatExempt = invoice.lines.every((line) => line.vatRate === 0)

  const columns: Column[] = vatExempt
    ? [
        { label: "OMSCHRIJVING", width: "61%" },
        { label: "AANTAL", width: "17%", align: "center" },
        { label: "BEDRAG", width: "22%", align: "right" },
      ]
    : [
        { label: "OMSCHRIJVING", width: "33%" },
        { label: "AANTAL", width: "14%", align: "center" },
        { label: "BTW", width: "11%", align: "center" },
        { label: "EXCL. BTW", width: "21%", align: "right" },
        { label: "INCL. BTW", width: "21%", align: "right" },
      ]

  const cellStyle = (index: number) => {
    const column = columns[index]
    return [styles.cell, { width: column.width }, column.align ? styles[column.align] : {}]
  }
  // Label cell of a totals row spans every column except the last
  const labelWidth = `${100 - parseFloat(columns[columns.length - 1].width)}%`
  const amountWidth = columns[columns.length - 1].width

  const totals: { label: string; value: number; grand?: boolean }[] = [
    ...(vatExempt
      ? []
      : [
          { label: "Totaal excl. btw", value: invoice.subtotalExclVat },
          ...vatBreakdown(invoice.lines).map(({ rate, base, vat }) => ({
            label: `Btw ${rate}% op ${money.format(base)}`,
            value: vat,
          })),
        ]),
    { label: isCreditNote ? "Te crediteren" : "Totaal", value: invoice.total, grand: true },
  ]

  const seller = invoice.seller
  const footerLine = [
    seller.name,
    seller.street,
    [seller.postalCode, seller.city].filter(Boolean).join(" "),
    seller.vatNumber && `Btw ${seller.vatNumber}`,
    seller.email,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <Document title={`${isCreditNote ? "Creditnota" : "Factuur"} ${invoice.invoiceNumber}`} author="Art by Lé">
      <Page size="A4" style={styles.page}>
        <View style={styles.outerFrame} fixed />
        <View style={styles.innerFrame} fixed />

        <View style={styles.header}>
          <View style={styles.headerCell}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop */}
            <Image style={styles.logo} src={{ data: getLogo(), format: "png" }} />
          </View>
          <View style={[styles.headerCell, styles.heading]}>
            <Text style={styles.title}>{isCreditNote ? "CREDITNOTA" : "FACTUUR"}</Text>
            <View style={styles.numberRow}>
              <View style={styles.numberRule} />
              <Text style={styles.number}>{invoice.invoiceNumber}</Text>
              <View style={styles.numberRule} />
            </View>
          </View>
        </View>

        <View style={styles.addresses}>
          <View style={styles.addressLeft}>
            <Text style={styles.sectionTitle}>VAN</Text>
            <Party party={invoice.seller} role="seller" />
          </View>
          <View style={styles.addressRight}>
            <Text style={styles.sectionTitle}>AAN</Text>
            <Party party={invoice.buyer} role="buyer" />
          </View>
        </View>

        <View style={styles.meta}>
          <MetaItem
            label={isCreditNote ? "DATUM CREDITNOTA" : "FACTUURDATUM"}
            value={date.format(new Date(invoice.issuedAt))}
          />
          <MetaItem label="BESTELNUMMER" value={invoice.orderNumber} />
          {invoice.creditedInvoiceNumber && (
            <MetaItem label="BETREFT FACTUUR" value={invoice.creditedInvoiceNumber} />
          )}
        </View>

        <View>
          <View style={styles.row} wrap={false}>
            {columns.map((column, index) => (
              <Text key={column.label} style={[...cellStyle(index), styles.headCell]}>
                {column.label}
              </Text>
            ))}
          </View>

          {invoice.lines.map((line, index) => {
            const values = vatExempt
              ? [line.description, String(line.quantity), money.format(line.totalInclVat)]
              : [
                  line.description,
                  String(line.quantity),
                  `${line.vatRate}%`,
                  money.format(line.totalExclVat),
                  money.format(line.totalInclVat),
                ]
            return (
              <View key={index} style={styles.row} wrap={false}>
                {values.map((value, column) => (
                  <Text key={column} style={cellStyle(column)}>
                    {value}
                  </Text>
                ))}
              </View>
            )
          })}

          {/* Totals stay together on one page */}
          <View wrap={false}>
            {totals.map((total) => (
              <View key={total.label} style={styles.row}>
                <Text
                  style={[styles.cell, styles.totalLabel, { width: labelWidth }, total.grand ? styles.grandTotal : {}]}
                >
                  {total.label}
                </Text>
                <Text
                  style={[styles.cell, styles.totalValue, { width: amountWidth }, total.grand ? styles.grandTotal : {}]}
                >
                  {money.format(total.value)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.notes} wrap={false}>
          {vatExempt && <Text style={styles.italic}>{VAT_EXEMPTION_NOTE}</Text>}
          <Text style={vatExempt ? { marginTop: "3mm" } : undefined}>
            {isCreditNote
              ? "Het bedrag van deze creditnota wordt terugbetaald via het oorspronkelijke betaalmiddel."
              : "Deze factuur werd volledig betaald via Mollie bij het plaatsen van de bestelling."}
          </Text>
        </View>

        <View style={styles.footer} fixed>
          <Text style={styles.ornament}>· • ·</Text>
          <Text>{footerLine}</Text>
          <Text style={styles.website}>{WEBSITE}</Text>
        </View>
      </Page>
    </Document>
  )
}

export async function renderInvoicePdf(invoice: Invoice): Promise<Buffer> {
  return renderToBuffer(<InvoiceDocument invoice={invoice} />)
}

export function invoiceFileName(invoice: Invoice): string {
  return `${invoice.type === "credit_note" ? "creditnota" : "factuur"}-${invoice.invoiceNumber}.pdf`
}
