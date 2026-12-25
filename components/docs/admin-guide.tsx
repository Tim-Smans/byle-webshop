import Link from "next/link"
import { Bullets, Flow, Note, PartHeader, Steps, SubTitle, Table, Topic, TopicIndex, Ui, Warn } from "./docs-ui"

// Only rendered on the server for logged-in admins (see app/docs/page.tsx)

const TOPICS = [
    { id: "a-dashboard", title: "Dashboard" },
    { id: "a-instellen", title: "Eenmalig instellen" },
    { id: "a-bestelling", title: "Een bestelling afhandelen" },
    { id: "a-statussen", title: "Statussen" },
    { id: "a-annulaties", title: "Annulaties" },
    { id: "a-herroepingen", title: "Herroepingen" },
    { id: "a-conflict", title: "Voorraadconflict" },
    { id: "a-mollie", title: "Mollie" },
    { id: "a-facturen", title: "Facturen" },
    { id: "a-mails", title: "Automatische e-mails" },
    { id: "a-kunstwerken", title: "Kunstwerken" },
    { id: "a-collecties", title: "Collecties" },
    { id: "a-kortingen", title: "Kortingen" },
    { id: "a-banner", title: "Banner" },
    { id: "a-popup", title: "Pop-up" },
    { id: "a-termijnen", title: "Termijnen" },
    { id: "a-problemen", title: "Als iets misloopt" },
    { id: "a-support", title: "Support" },
]

const linkClass = "underline underline-offset-4"

export default function AdminGuide() {
    return (
        <div>
            <PartHeader
                id="admin"
                eyebrow="Alleen voor de admin"
                title="De webshop beheren"
                intro="Alles wat je als beheerder doet: instellen, bestellingen afhandelen, herroepingen terugbetalen en facturen. Dit deel zie je alleen als je ingelogd bent."
            />
            <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-6 lg:gap-12 pt-6">
                <TopicIndex label="Inhoud voor de admin" items={TOPICS} />
                <div className="min-w-0 max-w-2xl">
                    <Topic id="a-dashboard" title="Dashboard">
                        <p>Op het <Link href="/admin" className={linkClass}>dashboard</Link> staat het blok <strong>Webshop</strong>:</p>
                        <Bullets>
                            <li><strong>Klaar te maken</strong>: betaalde bestellingen die je nog moet verzenden of laten afhalen. Oranje als er iets wacht.</li>
                            <li><strong>Open herroepingen</strong>: herroepingen die je nog moet afhandelen. Rood als er iets openstaat.</li>
                            <li><strong>Omzet deze maand</strong>: betaalde bestellingen min terugbetalingen.</li>
                            <li>De kaarten <strong>Bestellingen</strong>, <strong>Mollie</strong>, <strong>Verzending</strong>, <strong>Herroepingen &amp; retours</strong> en <strong>Facturen</strong>.</li>
                        </Bullets>
                        <p>Je hoeft het dashboard niet dagelijks te controleren: bij elke nieuwe bestelling, annulatie en herroeping krijg je een e-mail.</p>
                    </Topic>

                    <Topic id="a-instellen" title="Eenmalig instellen">
                        <SubTitle>Verzendtarieven</SubTitle>
                        <Steps>
                            <li>Ga naar <Link href="/admin/verzending" className={linkClass}>Verzending</Link>.</li>
                            <li>Kies onder <Ui>Land toevoegen</Ui> een land en vul een prijs in voor een <strong>klein</strong> en een <strong>groot</strong> werk. Komma of punt mag allebei.</li>
                            <li>Klik op <Ui>Toevoegen</Ui>. Met de schakelaar <strong>Actief</strong> zet je een land aan of uit; dat wordt meteen opgeslagen.</li>
                        </Steps>
                        <p>Alleen actieve landen kan een klant kiezen. Per bestelling wordt één keer verzending aangerekend: het tarief van het grootste werk.</p>
                        <SubTitle>Formaat van de kunstwerken</SubTitle>
                        <p>Open elk groot werk via <Ui>aanpassen</Ui> en kies bij <strong>Formaat voor verzending</strong> voor <strong>Groot</strong>. Alle bestaande werken staan standaard op Klein.</p>
                    </Topic>

                    <Topic id="a-bestelling" title="Een bestelling afhandelen">
                        <p>Je krijgt een e-mail <em>Nieuwe bestelling ABL-…</em>. Open <Link href="/admin/bestellingen" className={linkClass}>Bestellingen</Link>. Het tabblad <strong>Klaar te maken</strong> staat standaard open, met de oudste bestelling bovenaan. Klik op de bestelling.</p>
                        <p>Bovenaan staat telkens één kaart <strong>Volgende stap</strong> met alleen wat er nu moet gebeuren.</p>

                        <SubTitle>Bij verzenden</SubTitle>
                        <Flow steps={["Betaald", "Verzonden", "Geleverd", "Afgerond"]} />
                        <Steps>
                            <li>Pak het werk in en verzend het binnen 5 werkdagen.</li>
                            <li>Vul de trackingcode van bpost in (optioneel), laat <Ui>Klant een e-mail sturen</Ui> aangevinkt en klik op <Ui>Markeer als verzonden</Ui>. De klant krijgt de verzendmail met de knop <em>Volg je pakket bij bpost</em>.</li>
                            <li>Klik op de bestelpagina op <Ui>Volgen bij bpost</Ui> en kijk op welke dag het pakket afgeleverd werd. Vul die datum in bij <strong>Geleverd op</strong> en klik op <Ui>Markeer als geleverd</Ui>.</li>
                            <li>Klaar. De bestelling staat op <em>Afgerond</em> zodra de bedenktijd voorbij is; daar hoef je niets voor te doen.</li>
                        </Steps>

                        <SubTitle>Bij afhalen</SubTitle>
                        <Flow steps={["Betaald", "Afgehaald", "Afgerond"]} />
                        <Steps>
                            <li>Spreek een moment af met de klant. Het telefoonnummer en e-mailadres staan rechts op de bestelpagina. Een afspraak kan je noteren in <strong>Notitie</strong>, die alleen jij ziet.</li>
                            <li>Na het afhalen vul je de datum in en klik je op <Ui>Markeer als afgehaald</Ui>.</li>
                        </Steps>

                        <Warn>
                            <strong>Duid altijd &quot;geleverd&quot; of &quot;afgehaald&quot; aan.</strong> Die datum start de bedenktijd van 14 dagen. Zonder die datum blijft de klant onbeperkt kunnen herroepen.
                        </Warn>

                        <SubTitle>Verder op de bestelpagina</SubTitle>
                        <Bullets>
                            <li><strong>Geschiedenis</strong>: wie deed wat en wanneer (jij, de klant, Mollie of het systeem).</li>
                            <li><strong>Documenten</strong>: factuur en creditnota&apos;s, <Ui>Bevestiging opnieuw versturen</Ui> en <Ui>Bekijk zoals de klant</Ui>.</li>
                            <li><strong>Betaling</strong>: de betaalmethode en het nummer van de betaling bij Mollie.</li>
                            <li>Bij een bedrijfsklant staat er een herinnering om ook een Peppol e-factuur op te maken.</li>
                        </Bullets>
                    </Topic>

                    <Topic id="a-statussen" title="Statussen">
                        <Table
                            head={["Status", "Betekenis", "Wat jij doet"]}
                            rows={[
                                ["Wacht op betaling", "De klant is aan het betalen; de werken zijn 30 minuten gereserveerd.", "Niets."],
                                ["Betaald – klaarmaken", "Betaald, nog niet verzonden of afgehaald. De klant kan nog annuleren.", "Verzenden of afhaling afspreken."],
                                ["Verzonden", "Onderweg naar de klant.", "Leverdatum invullen zodra het pakket aankwam."],
                                ["Geleverd", "De bedenktijd loopt.", "Niets."],
                                ["Afgerond", "De bedenktijd is voorbij.", "Niets."],
                                ["Herroepen", "De klant herroept de volledige bestelling.", "Retour afwachten en terugbetalen."],
                                ["Terugbetaald", "Volledig terugbetaald (annulatie of herroeping).", "Niets."],
                                ["Betaling mislukt / Geannuleerd", "Nooit betaald. De werken staan weer te koop.", "Niets. Na 12 maanden worden deze bestellingen automatisch verwijderd."],
                            ]}
                        />
                    </Topic>

                    <Topic id="a-annulaties" title="Annulaties">
                        <SubTitle>Door de klant</SubTitle>
                        <p>Zolang een bestelling niet verzonden of afgehaald is, kan de klant ze zelf annuleren. Dat gaat volledig automatisch: Mollie betaalt terug, er wordt een creditnota gemaakt, de werken komen terug te koop en de klant krijgt een mail. Jij krijgt de mail <em>Bestelling … geannuleerd door de klant</em>: je hoeft niets te verzenden.</p>
                        <p>Annuleert de klant terwijl jij net op <Ui>Markeer als verzonden</Ui> klikt, dan wint wie eerst was. De andere krijgt een melding.</p>
                        <SubTitle>Door jou</SubTitle>
                        <p>Raakt een werk beschadigd vóór verzending, of is er een voorraadconflict? Klik onderaan de bestelpagina op <Ui>Bestelling annuleren en terugbetalen</Ui>. Het volledige bedrag gaat terug via Mollie, met creditnota en mail naar de klant. Met het vinkje <Ui>Werken terug te koop zetten</Ui> komen de werken terug in de shop.</p>
                        <Note>Komt een werk terug te koop, dan staat het nog in de collectie <strong>Verkocht</strong>. Zet het via <Ui>aanpassen</Ui> terug in de juiste collectie.</Note>
                    </Topic>

                    <Topic id="a-herroepingen" title="Herroepingen">
                        <p>Je krijgt een mail <em>Herroeping voor bestelling ABL-…</em> met de uiterste datum om terug te betalen. Open <Link href="/admin/herroepingen" className={linkClass}>Herroepingen &amp; retours</Link>. Per herroeping zie je hoeveel dagen je nog hebt; vanaf 3 dagen kleurt dat rood.</p>
                        <p>Op de bestelpagina staat een rode kaart <strong>Herroeping</strong>:</p>
                        <Steps>
                            <li>Wacht tot het werk terug is en controleer het. Klik dan op <Ui>Retour ontvangen</Ui>.</li>
                            <li>Het bedrag om terug te betalen staat er al. Bij herroeping van de volledige bestelling zitten de oorspronkelijke verzendkosten erin, zoals de wet vraagt.</li>
                            <li>Laat <Ui>Werk terug te koop zetten</Ui> aangevinkt als het werk opnieuw verkocht mag worden.</li>
                            <li>Klik op <Ui>Terugbetalen via Mollie</Ui> en bevestig. De creditnota en de mail naar de klant gaan automatisch.</li>
                        </Steps>
                        <Warn>Betaal uiterlijk <strong>14 dagen na de herroeping</strong> terug. Je mag wachten tot het werk terug is of de klant een verzendbewijs stuurt, maar niet langer.</Warn>
                        <SubTitle>Afwijzen</SubTitle>
                        <p>Klopt een herroeping niet, bijvoorbeeld omdat ze buiten de termijn viel of over maatwerk gaat? Klik op <Ui>Herroeping afwijzen</Ui> en geef een reden. Die reden is verplicht. Laat de klant daarna persoonlijk weten waarom.</p>
                    </Topic>

                    <Topic id="a-conflict" title="Voorraadconflict">
                        <p>Heel uitzonderlijk betaalt een klant pas nadat zijn reservatie van 30 minuten verlopen is, terwijl iemand anders het werk intussen al kocht. Dan:</p>
                        <Bullets>
                            <li>krijg je een mail met <em>⚠️ Terugbetaling nodig</em>;</li>
                            <li>staat er een rode melding op de bestelpagina;</li>
                            <li>krijgt de klant géén bevestiging dat het werk eraan komt.</li>
                        </Bullets>
                        <p>Neem contact op met de klant en gebruik <Ui>Bestelling annuleren en terugbetalen</Ui>. Het werk blijft bij de andere koper.</p>
                    </Topic>

                    <Topic id="a-mollie" title="Mollie">
                        <p>
                            Onder <Link href="/admin/mollie" className={linkClass}>Mollie</Link> zie je alle betalingen, terugbetalingen
                            en chargebacks, rechtstreeks uit Mollie en gekoppeld aan je bestellingen. Bovenaan staat of je in
                            <strong> Testmodus</strong> of <strong>Live</strong> werkt. Kies de periode met de knoppen
                            <em> Laatste 30 dagen</em>, <em>Deze maand</em>, <em>Dit jaar</em> of <em>Alles</em>.
                        </p>

                        <SubTitle>Aandacht nodig</SubTitle>
                        <p>Dit rode blok verschijnt alleen als er iets niet klopt:</p>
                        <Bullets>
                            <li>
                                <strong>Betaald bij Mollie, maar niet in de webshop</strong>, bijvoorbeeld als de melding van Mollie niet
                                aankwam. Klik op <Ui>Nu synchroniseren</Ui>: de bestelling gaat op betaald en de factuur en de
                                bevestiging worden verstuurd.
                            </li>
                            <li>
                                <strong>Terugbetalingen met een andere status dan bij Mollie.</strong> Klik op <Ui>Statussen bijwerken</Ui>.
                            </li>
                            <li>
                                <strong>Mislukte terugbetalingen.</strong> Meestal is je Mollie-saldo te laag. Vul het aan in Mollie en
                                betaal opnieuw terug vanaf de bestelling.
                            </li>
                        </Bullets>

                        <SubTitle>Cijfers</SubTitle>
                        <Table
                            head={["Cijfer", "Betekenis"]}
                            rows={[
                                ["Ontvangen", "Alle betaalde bestellingen in de periode."],
                                ["Terugbetaald", "Wat je via annulaties en herroepingen terugbetaalde."],
                                ["Netto", "Ontvangen min terugbetaald en chargebacks."],
                                ["Gemiddelde betaling", "Ontvangen gedeeld door het aantal betaalde bestellingen."],
                                ["Geslaagde betalingen", "Welk deel van de afgeronde betaalpogingen effectief betaald werd. Verlopen of geannuleerd betekent dat de klant het betalen niet afrondde."],
                                ["Chargebacks", "Betalingen die een klant via zijn bank of kaartuitgever terugdraaide. Hoort normaal 0 te zijn."],
                            ]}
                        />
                        <p>
                            Daaronder staan een grafiek van wat je per dag (of per maand) ontving, met het bedrag als je over een staaf
                            gaat, en de verdeling per betaalmethode en per status.
                        </p>

                        <SubTitle>Lijsten</SubTitle>
                        <Bullets>
                            <li>
                                <strong>Betalingen</strong>: filter op status of zoek op bestelnummer, naam of Mollie-id. Klik op het
                                bestelnummer om de bestelling te openen, of op het Mollie-id om de betaling in Mollie te bekijken.
                            </li>
                            <li><strong>Terugbetalingen</strong> en <strong>Chargebacks</strong>, telkens met de bijhorende bestelling.</li>
                            <li>
                                <strong>Ingeschakelde betaalmethoden</strong>, met het minimum- en maximumbedrag. Staat overschrijving aan,
                                dan krijg je een waarschuwing: zet die best uit in Mollie.
                            </li>
                        </Bullets>
                        <Note>
                            Je <strong>saldo</strong>, de <strong>uitbetalingen</strong> naar je rekening en de <strong>Mollie-kosten</strong>{" "}
                            staan niet op deze pagina. Die vind je in het Mollie-dashboard zelf, via <Ui>Open Mollie-dashboard</Ui>.
                        </Note>
                    </Topic>

                    <Topic id="a-facturen" title="Facturen">
                        <Bullets>
                            <li>Een factuur wordt automatisch gemaakt zodra een bestelling betaald is, en gaat mee met de bevestigingsmail.</li>
                            <li>Nummering per jaar en zonder gaten: <strong>2026-0001</strong>, <strong>2026-0002</strong>, …</li>
                            <li>Op elke factuur staat <em>Bijzondere vrijstellingsregeling kleine ondernemingen</em>, want er wordt geen btw aangerekend.</li>
                            <li>Een factuur kan niet gewijzigd of verwijderd worden. Bij een terugbetaling komt er automatisch een <strong>creditnota</strong> bij.</li>
                        </Bullets>
                        <p>Onder <Link href="/admin/facturen" className={linkClass}>Facturen</Link>:</p>
                        <Bullets>
                            <li>elke factuur en creditnota downloaden als PDF;</li>
                            <li><Ui>Exporteren naar Excel</Ui>: een lijst voor je boekhouder, oudste eerst;</li>
                            <li><Ui>Ontbrekende facturen aanmaken</Ui>: een vangnet als een betaalde bestelling geen factuur kreeg.</li>
                        </Bullets>
                        <Note><strong>Bedrijfsklanten:</strong> koopt een bedrijf met btw-nummer, maak dan ook een Peppol e-factuur op in je boekhoudsoftware. Dat doet de webshop niet.</Note>
                    </Topic>

                    <Topic id="a-mails" title="Automatische e-mails">
                        <Table
                            head={["E-mail", "Wanneer", "Naar"]}
                            rows={[
                                [<>Bevestiging van je bestelling<br /><span className="text-xs text-muted-foreground">met factuur, voorwaarden en modelformulier</span></>, "Betaling ontvangen", "Klant"],
                                ["Nieuwe bestelling", "Betaling ontvangen", "Jij"],
                                ["Je kunstwerk is onderweg", "Jij klikt op Markeer als verzonden (met het vinkje aan)", "Klant"],
                                ["Je bestelling is geannuleerd", "De klant annuleert", "Klant"],
                                ["Bestelling geannuleerd door de klant", "De klant annuleert", "Jij"],
                                ["Je herroeping is geregistreerd", "De klant herroept", "Klant"],
                                ["Herroeping voor bestelling", "De klant herroept", "Jij"],
                                ["Terugbetaling voor bestelling", "Jij betaalt terug", "Klant"],
                            ]}
                        />
                        <p>Antwoordt een klant op een mail, dan komt dat antwoord bij <strong>byle.art@outlook.com</strong> terecht.</p>
                    </Topic>

                    <Topic id="a-kunstwerken" title="Kunstwerken">
                        <Bullets>
                            <li><strong>Verkocht</strong>: na een betaling gaat een werk automatisch op verkocht en naar de collectie <strong>Verkocht</strong>. De knop &quot;verkocht&quot; in de galerie heb je alleen nog nodig voor verkopen buiten de webshop.</li>
                            <li><strong>Uitgelicht</strong> blijft staan als je een werk bewerkt.</li>
                            <li><strong>Formaat</strong> (klein of groot) bepaalt het verzendtarief. Kies het bij elk nieuw werk.</li>
                            <li><strong>Verzendinformatie</strong> in het formulier is een vrije tekst die bij het werk getoond wordt. De echte verzendkosten komen uit de tarieven onder Verzending.</li>
                        </Bullets>
                    </Topic>

                    <Topic id="a-collecties" title="Collecties">
                        <p>De collecties staan op de homepagina en in de filter van de galerie. Je beheert ze onder <Link href="/admin/collecties" className={linkClass}>Collecties</Link>.</p>
                        <Bullets>
                            <li><strong>Naam en beschrijving</strong>: klik op <Ui>Aanpassen</Ui>. De beschrijving staat op de homepagina onder de naam.</li>
                            <li><strong>Omslagfoto</strong>: klik op de foto of op <Ui>Foto</Ui>. Upload een nieuwe foto of zet een foto terug die er eerder stond. Op de homepagina kan dat ook met het potloodje op de foto.</li>
                            <li><strong>Volgorde</strong>: met de pijltjes. De homepagina en de galerie tonen de collecties in die volgorde.</li>
                            <li><strong>Nieuwe collectie</strong>: vul onderaan een naam in en klik op <Ui>Collectie aanmaken</Ui>. Daarna kies je meteen de foto.</li>
                            <li><strong>Verwijderen</strong> kan alleen als er geen kunstwerken meer in de collectie zitten. De collectie voor verkochte werken kan je niet verwijderen.</li>
                        </Bullets>
                    </Topic>

                    <Topic id="a-kortingen" title="Kortingen">
                        <p>Er zijn twee soorten korting. Je kan ze combineren.</p>

                        <SubTitle>Een werk in korting zetten</SubTitle>
                        <Steps>
                            <li>Open het werk via <Ui>aanpassen</Ui> in de galerie.</li>
                            <li>Zet de schakelaar bij <strong>Korting</strong> aan en vul een percentage in (1 tot 99). Je ziet meteen de nieuwe prijs.</li>
                            <li>Klik op <Ui>Update kunstwerk</Ui>.</li>
                        </Steps>
                        <p>In de galerie, bij de uitgelichte werken en op de pagina van het werk staat de normale prijs dan doorstreept naast de nieuwe prijs, met een label <strong>-20%</strong>. Alle werken in korting zie je onder <Link href="/admin/kortingen" className={linkClass}>Kortingen</Link>, waar je de korting ook met één klik stopt.</p>
                        <Warn>
                            De doorstreepte prijs moet de laagste prijs zijn die je de <strong>30 dagen ervoor</strong> vroeg (Belgische regels voor prijsverminderingen). Verhoog een prijs dus nooit vlak voor je er korting op geeft, en laat een korting niet maandenlang doorlopen: dan wordt de kortingsprijs de echte prijs.
                        </Warn>

                        <SubTitle>Kortingscodes</SubTitle>
                        <Steps>
                            <li>Ga naar <Link href="/admin/kortingen" className={linkClass}>Kortingen</Link>.</li>
                            <li>Vul onder <Ui>Nieuwe kortingscode</Ui> de code in (bv. <strong>ZOMER20</strong>) en kies een percentage of een vast bedrag.</li>
                            <li>Kies eventueel een minimumbedrag, hoe vaak de code gebruikt mag worden en van wanneer tot wanneer ze geldt.</li>
                            <li>Klik op <Ui>Code aanmaken</Ui>.</li>
                        </Steps>
                        <Bullets>
                            <li>De klant vult de code in bij het afrekenen. Die geldt alleen op de kunstwerken, nooit op de verzendkosten.</li>
                            <li>Staat een werk al in korting, dan komt de code er bovenop. Wil je dat niet, vink dan <strong>Niet geldig op werken die al in korting staan</strong> aan.</li>
                            <li>Een vast bedrag wordt over de werken verdeeld naar hun prijs. Meer korting dan de werken kosten kan niet.</li>
                            <li>Een betaling die mislukt of geannuleerd wordt, telt niet mee als gebruik.</li>
                            <li>Met de schakelaar zet je een code meteen aan of uit. Een code die al gebruikt is, kan je niet verwijderen; zet ze dan uit.</li>
                        </Bullets>

                        <SubTitle>Op de bestelling en de factuur</SubTitle>
                        <p>Op de bestelling, de bevestigingsmail en in de admin staat de korting als aparte lijn. Op de factuur staat per werk het bedrag dat de klant echt betaald heeft, met de normale prijs en de korting in de omschrijving.</p>
                        <p>Bij een herroeping krijgt de klant terug wat er voor dat werk betaald werd, dus na korting. Dat rekent de webshop zelf uit.</p>
                    </Topic>

                    <Topic id="a-banner" title="Banner">
                        <p>De banner is een balk onder het menu, op elke pagina. Je beheert hem onder <Link href="/admin/banner" className={linkClass}>Banner</Link>.</p>
                        <Steps>
                            <li>Kies onder <Ui>Nieuw bericht</Ui> een sjabloon, of begin met een lege tekst.</li>
                            <li>Kies een kleur, eventueel een link en een kortingscode. Het voorbeeld toont meteen hoe het eruitziet, ook op een gsm.</li>
                            <li>Klik op <Ui>Toevoegen aan de banner</Ui>.</li>
                            <li>Zet bovenaan de schakelaar <strong>Banner op de website</strong> aan.</li>
                        </Steps>
                        <Bullets>
                            <li>Met de grote schakelaar zet je de hele banner aan of uit. Elk bericht heeft daarnaast een eigen schakelaar.</li>
                            <li>Meerdere berichten wisselen elkaar om de 6 seconden af. De volgorde verander je met de pijltjes. Gaat een bezoeker met de muis over de banner, dan blijft het bericht staan.</li>
                            <li><strong>Kortingscode</strong>: de klant klikt op de code om ze te kopiëren. Bij het afrekenen wordt ze dan vanzelf toegepast. Verloopt de code, staat ze uit of is ze op, dan verdwijnt het bericht vanzelf.</li>
                            <li><strong>Aftelklok</strong>: telt af tot het einde van het bericht of van de kortingscode. Op de laatste dag tikken de seconden mee.</li>
                            <li><strong>Tonen vanaf / tot</strong>: plan een bericht vooraf. Het verschijnt en verdwijnt vanzelf (binnen een paar minuten).</li>
                            <li>De link <strong>Werken in korting</strong> opent de galerie met alleen de werken die in korting staan.</li>
                            <li>Een bezoeker kan de banner wegklikken. Zolang die op de site rondklikt, blijft hij weg; bij een volgend bezoek of na het vernieuwen van de pagina staat hij er weer.</li>
                            <li>Hou de tekst kort. Op een gsm schuift een lange tekst langzaam heen en weer.</li>
                        </Bullets>
                    </Topic>

                    <Topic id="a-popup" title="Pop-up">
                        <p>Een pop-up is een venster dat na een paar seconden opent, bijvoorbeeld om een expo aan te kondigen. Je beheert hem onder <Link href="/admin/popup" className={linkClass}>Pop-up</Link>. Standaard heeft hij de kleuren en lettertypes van de website.</p>
                        <Steps>
                            <li>Klik op <Ui>Nieuwe pop-up</Ui>. Kies bovenaan of je vertrekt van de BALANS-pop-up of van dezelfde stijl met lege teksten.</li>
                            <li>Vul de teksten in. Een leeg veld wordt niet getoond. Het voorbeeld rechts toont meteen hoe het eruitziet; wissel tussen computer en gsm, of klik op <Ui>Test als bezoeker</Ui>.</li>
                            <li>Kies eventueel een foto, een knop, andere kleuren of een ander lettertype.</li>
                            <li>Stel onder <strong>Wanneer en waar</strong> in vanaf wanneer, tot wanneer, na hoeveel seconden en hoe vaak bezoekers hem zien.</li>
                            <li>Zet de schakelaar aan en klik op <Ui>Opslaan</Ui>.</li>
                        </Steps>
                        <Bullets>
                            <li>Er is altijd hoogstens één pop-up te zien. Staan er meerdere aan in dezelfde periode, dan gaat de nieuwste voor. In de lijst zie je welke nu op de website staat.</li>
                            <li><strong>Hoe vaak</strong>: standaard één keer per bezoek. Je kan ook kiezen voor één keer per aantal dagen, of maar één keer per bezoeker.</li>
                            <li>De pop-up verschijnt nooit tijdens het afrekenen, op de winkelmand, bij een bestelling of in de admin.</li>
                            <li><strong>Knop</strong>: naar een pagina van de webshop, naar het adres op Google Maps, of naar een andere link (die opent in een nieuw tabblad).</li>
                            <li>Onder <strong>Stijl</strong> kies je een kleurenset (bv. <strong>BALANS petrol &amp; goud</strong>, de kleuren van het oorspronkelijke ontwerp) of elke kleur apart. Met <Ui>Standaardstijl</Ui> zet je kleuren, lettertype, hoeken, kader en ornament terug zoals de website.</li>
                            <li>Met het kopieer-icoontje maak je een kopie, om een nieuwe pop-up te beginnen van een bestaande.</li>
                        </Bullets>
                    </Topic>

                    <Topic id="a-termijnen" title="Termijnen">
                        <Table
                            head={["Wat", "Termijn"]}
                            rows={[
                                ["Reservatie tijdens het betalen", <strong key="t">30 minuten</strong>],
                                ["Verzenden na betaling", <strong key="t">5 werkdagen</strong>],
                                ["Bedenktijd van de klant", <strong key="t">14 dagen</strong>],
                                ["Klant stuurt het werk terug", <strong key="t">14 dagen na herroeping</strong>],
                                ["Jij betaalt terug", <strong key="t">14 dagen na herroeping</strong>],
                                ["Onbetaalde bestellingen bewaard", <strong key="t">12 maanden</strong>],
                                ["Facturen en bestellingen bewaren", <strong key="t">10 jaar</strong>],
                            ]}
                        />
                        <p>De bedenktijd loopt tot en met de 14<sup>e</sup> dag na de dag van levering. Op de bestelpagina staat de exacte einddatum.</p>
                    </Topic>

                    <Topic id="a-problemen" title="Als iets misloopt">
                        <SubTitle>De klant zegt dat de bevestigingsmail niet aankwam</SubTitle>
                        <p>Vraag eerst om in de map ongewenste e-mail te kijken. Gebruik anders <Ui>Bevestiging opnieuw versturen</Ui> op de bestelpagina. De mail gaat opnieuw, met de bijlagen.</p>
                        <SubTitle>Mollie toont &quot;betaald&quot;, maar de bestelling wacht nog op betaling</SubTitle>
                        <p>Open <Link href="/admin/mollie" className={linkClass}>Mollie</Link>: de betaling staat dan onder <strong>Aandacht nodig</strong>. Klik op <Ui>Nu synchroniseren</Ui>. De bestelling gaat op betaald, met factuur en mails. Je kan ook de bestelling openen via <Ui>Bekijk zoals de klant</Ui>; die pagina vraagt de status ook opnieuw op bij Mollie.</p>
                        <SubTitle>Een betaalde bestelling heeft geen factuur</SubTitle>
                        <p>Klik op <Link href="/admin/facturen" className={linkClass}>Facturen</Link> → <Ui>Ontbrekende facturen aanmaken</Ui>.</p>
                        <SubTitle>Terugbetalen lukt niet</SubTitle>
                        <p>Mollie betaalt terug vanuit je Mollie-saldo. Is dat te laag, dan weigert Mollie. Kijk in het Mollie-dashboard, vul je saldo aan en probeer opnieuw. Er is in dat geval niets terugbetaald. Mislukte terugbetalingen zie je ook onder <Link href="/admin/mollie" className={linkClass}>Mollie</Link> → <strong>Aandacht nodig</strong>.</p>
                        <SubTitle>Een terugbetaling blijft op &quot;in behandeling&quot; staan</SubTitle>
                        <p>Mollie voert een terugbetaling soms pas na een tijdje uit. Klik onder <Link href="/admin/mollie" className={linkClass}>Mollie</Link> op <Ui>Statussen bijwerken</Ui> om de actuele status uit Mollie over te nemen.</p>
                        <SubTitle>Een werk staat na een terugbetaling in de verkeerde collectie</SubTitle>
                        <p>Open het werk via <Ui>aanpassen</Ui> en kies de juiste collectie.</p>
                        <SubTitle>Iets anders</SubTitle>
                        <p>Een aantal instellingen staat vast in de code: de levertermijn, de reservatietijd, het btw-regime en de teksten van de voorwaarden. Wil je daar iets aan veranderen, maak dan een <a href="#a-support" className={linkClass}>supportticket</a> aan.</p>
                    </Topic>

                    <Topic id="a-support" title="Support">
                        <p>Werkt er iets niet, heb je een vraag of wil je iets veranderd zien aan de webshop? Open <Link href="/admin/support" className={linkClass}>Support</Link> en klik op <Ui>Nieuw ticket</Ui>.</p>
                        <Bullets>
                            <li>Geef een korte <strong>titel</strong> en beschrijf in de <strong>beschrijving</strong> wat er gebeurde, op welke pagina, en wat je had verwacht.</li>
                            <li>Voeg tot 10 <strong>foto&apos;s</strong> toe, bv. schermafbeeldingen. Je kan een schermafbeelding ook gewoon plakken (Ctrl+V) of foto&apos;s in het vak slepen.</li>
                            <li>Na <Ui>Ticket aanmaken</Ui> krijgt Tim meteen een mail met het ticket en de foto&apos;s.</li>
                        </Bullets>
                        <p>Open een ticket om het te <Ui>Bewerken</Ui> of de status te wijzigen:</p>
                        <Table
                            head={["Status", "Betekenis"]}
                            rows={[
                                ["Open", "Nieuw, nog niet bekeken."],
                                ["In behandeling", "Er wordt aan gewerkt."],
                                ["Wacht op info", "Er is meer uitleg of een antwoord nodig."],
                                ["Opgelost", "Het probleem is verholpen."],
                                ["Gesloten", "Afgesloten zonder (verdere) actie."],
                            ]}
                        />
                        <p>Tickets met de status Opgelost of Gesloten staan onder <strong>Afgehandeld</strong>.</p>
                    </Topic>
                </div>
            </div>
        </div>
    )
}
