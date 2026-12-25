"use client"

import { FC, useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { popupAllowedOn, type SitePopupData } from "@/lib/popup/types"
import PopupDialog from "./popup-dialog"

const DAY_MS = 24 * 60 * 60 * 1000

// Remembered per pop-up, so a new pop-up is shown again, but an edited one not
const storageKey = (id: string) => `artbyle-popup-${id}`

function alreadySeen(popup: SitePopupData): boolean {
    const key = storageKey(popup.id)
    try {
        switch (popup.design.frequency) {
            case "session":
                return sessionStorage.getItem(key) !== null
            case "once":
                return localStorage.getItem(key) !== null
            case "days": {
                const seenAt = Number(localStorage.getItem(key))
                return Number.isFinite(seenAt) && seenAt > 0 && Date.now() - seenAt < popup.design.frequencyDays * DAY_MS
            }
            case "always":
                return false
        }
    } catch {
        // Storage blocked (private mode, ...): then just show it
        return false
    }
}

function rememberSeen(popup: SitePopupData) {
    const key = storageKey(popup.id)
    try {
        if (popup.design.frequency === "session") sessionStorage.setItem(key, "1")
        else if (popup.design.frequency !== "always") localStorage.setItem(key, String(Date.now()))
    } catch {
        // Storage blocked: it may come back on the next page load
    }
}

function withinPlanning(popup: SitePopupData, now = Date.now()): boolean {
    return (
        (!popup.startsAt || new Date(popup.startsAt).getTime() <= now) &&
        (!popup.endsAt || new Date(popup.endsAt).getTime() > now)
    )
}

// Opens the pop-up after the chosen delay, at most as often as the admin chose.
// Lives in the root layout, so it keeps running while the visitor clicks around.
const SitePopup: FC<{ popup: SitePopupData }> = ({ popup }) => {
    const pathname = usePathname()
    const [open, setOpen] = useState(false)
    // Opened during this page load (needed for "always", which stores nothing)
    const shown = useRef(false)

    useEffect(() => {
        if (shown.current || open) return
        if (!popupAllowedOn(pathname, popup.design.pages)) return
        if (!withinPlanning(popup) || alreadySeen(popup)) return

        // Load the photo meanwhile, so it is there when the pop-up opens
        if (popup.design.imageUrl) new Image().src = popup.design.imageUrl

        // Counted from the page the visitor is on; leaving it restarts the wait
        const timer = setTimeout(() => {
            if (!withinPlanning(popup) || alreadySeen(popup)) return
            shown.current = true
            rememberSeen(popup)
            setOpen(true)
        }, popup.design.delaySeconds * 1000)
        return () => clearTimeout(timer)
    }, [pathname, popup, open])

    if (!open) return null
    return <PopupDialog design={popup.design} onClose={() => setOpen(false)} />
}

export default SitePopup
