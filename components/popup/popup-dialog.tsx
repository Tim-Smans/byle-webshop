"use client"

import { FC, useEffect, useId, useRef } from "react"
import { cn } from "@/lib/utils"
import type { PopupDesign } from "@/lib/popup/types"
import PopupCard, { popupBoxProps, popupStyles } from "./popup-card"

interface Props {
    design: PopupDesign
    onClose: () => void
    // Admin test (see PopupCard)
    linksInNewTab?: boolean
}

// The pop-up as a modal <dialog>: Escape, a click next to it and the close
// button close it; focus goes back to where it was. Mount it to open it.
const PopupDialog: FC<Props> = ({ design, onClose, linksInNewTab = false }) => {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const titleId = useId()
    const introId = useId()
    const box = popupBoxProps(design)

    useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return
        const previousFocus = document.activeElement
        if (!dialog.open) dialog.showModal()
        dialog.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true })

        // Not dialog.close() here: its "close" event would arrive after a
        // remount (React strict mode) and close the pop-up again. Taking the
        // dialog out of the page takes it out of the top layer too.
        return () => {
            if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true })
        }
    }, [])

    const handleClick = (e: React.MouseEvent<HTMLDialogElement>) => {
        // Only a click on the backdrop lands on the <dialog> itself
        if (e.target !== e.currentTarget) return
        const r = e.currentTarget.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
            e.currentTarget.close()
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className={cn(box.className, popupStyles.dialog)}
            style={box.style}
            aria-labelledby={titleId}
            aria-describedby={design.intro ? introId : undefined}
            onClick={handleClick}
            onClose={onClose}
        >
            <PopupCard
                design={design}
                titleId={titleId}
                introId={introId}
                linksInNewTab={linksInNewTab}
                onClose={() => dialogRef.current?.close()}
                // An internal link stays on the site: close so the next page is visible
                onCtaClick={() => dialogRef.current?.close()}
            />
        </dialog>
    )
}

export default PopupDialog
