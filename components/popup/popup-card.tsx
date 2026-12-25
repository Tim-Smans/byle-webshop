/* eslint-disable @next/next/no-img-element -- photo from the images bucket, sized by CSS */
import { type CSSProperties, type FC, type ReactNode } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { isExternalLink, type PopupDesign } from "@/lib/popup/types"
import styles from "./popup.module.css"

// Classes and custom properties for the outer box (<dialog> on the site,
// <div> in the admin preview)
export function popupBoxProps(design: PopupDesign) {
    return {
        className: cn(
            styles.box,
            design.font === "site" ? styles.site : styles.classic,
            design.corners === "rounded" ? styles.rounded : styles.sharp
        ),
        style: {
            "--popup-header-bg": design.colors.headerBackground,
            "--popup-header-text": design.colors.headerText,
            "--popup-title": design.colors.title,
            "--popup-accent": design.colors.accent,
            "--popup-bg": design.colors.background,
            "--popup-text": design.colors.text,
            "--popup-highlight": design.colors.highlight,
            "--popup-button": design.colors.button,
            "--popup-button-text": design.colors.buttonText,
        } as CSSProperties,
    }
}

export { styles as popupStyles }

interface Props {
    design: PopupDesign
    // Id of the title, for aria-labelledby on the dialog
    titleId: string
    introId: string
    // Admin preview: the close button and the link do nothing
    preview?: boolean
    // Admin test: the button opens its page in a new tab, so unsaved changes stay
    linksInNewTab?: boolean
    onClose?: () => void
    onCtaClick?: () => void
}

// The content of the pop-up. Empty texts are left out.
const PopupCard: FC<Props> = ({ design, titleId, introId, preview = false, linksInNewTab = false, onClose, onCtaClick }) => {
    const hasImage = !!design.imageUrl
    const imageBehind = hasImage && design.imagePlacement === "header-background"
    const imageBelow = hasImage && design.imagePlacement === "below-header"

    const hasDetails = !!(design.date || design.time || design.intro || design.venue || design.address)
    const hasCta = !!(design.ctaUrl && design.ctaLabel)

    let cta: ReactNode = null
    if (hasCta) {
        if (preview) {
            cta = <span className={styles.cta}>{design.ctaLabel}</span>
        } else if (isExternalLink(design.ctaUrl) || linksInNewTab) {
            cta = (
                <a className={styles.cta} href={design.ctaUrl} target="_blank" rel="noopener noreferrer" onClick={onCtaClick}>
                    {design.ctaLabel}
                </a>
            )
        } else {
            cta = (
                <Link className={styles.cta} href={design.ctaUrl} onClick={onCtaClick}>
                    {design.ctaLabel}
                </Link>
            )
        }
    }

    return (
        <>
            <header className={cn(styles.hero, design.showFrame && styles.frame)}>
                {imageBehind && (
                    <>
                        <img className={styles.heroImage} src={design.imageUrl!} alt="" />
                        <span className={styles.heroShade} aria-hidden />
                    </>
                )}
                <button
                    type="button"
                    className={styles.dismiss}
                    aria-label="Pop-up sluiten"
                    onClick={onClose}
                    tabIndex={preview ? -1 : undefined}
                >
                    ×
                </button>
                {design.wordmark && <p className={styles.wordmark}>{design.wordmark}</p>}
                {design.kicker && <p className={styles.kicker}>{design.kicker}</p>}
                <h2 id={titleId} className={styles.title}>{design.title || "Titel"}</h2>
                {design.subtitle && <p className={styles.subtitle}>{design.subtitle}</p>}
            </header>

            {imageBelow && <img className={styles.photo} src={design.imageUrl!} alt={design.imageAlt} />}

            {(hasDetails || hasCta || design.signature) && (
                <section className={styles.detail}>
                    {design.date && <p className={styles.date}>{design.date}</p>}
                    {design.time && <p className={styles.time}>{design.time}</p>}
                    {(design.date || design.time) && (design.intro || design.venue || design.address || hasCta) && (
                        design.showOrnament ? (
                            <div className={styles.ornament} aria-hidden>
                                <span />
                            </div>
                        ) : (
                            <div className={styles.gap} aria-hidden />
                        )
                    )}
                    {design.intro && <p id={introId} className={styles.intro}>{design.intro}</p>}
                    {design.venue && <p className={styles.venue}>{design.venue}</p>}
                    {design.address && <p className={styles.address}>{design.address}</p>}
                    {cta}
                    {design.signature && (
                        <p className={cn(styles.signature, !hasDetails && !hasCta && styles.signatureOnly)}>
                            {design.signature}
                        </p>
                    )}
                </section>
            )}
        </>
    )
}

export default PopupCard
