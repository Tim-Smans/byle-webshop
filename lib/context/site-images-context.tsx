"use client"

import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react"
import { useAdmin } from "@/lib/hooks/use-admin"

interface SiteImagesContextType {
  // Slot -> url of the photo shown now (only slots an admin has changed)
  images: Record<string, string>
  isAdmin: boolean
  setImage: (slot: string, url: string) => void
}

const SiteImagesContext = createContext<SiteImagesContextType | null>(null)

export function useSiteImages() {
  const ctx = useContext(SiteImagesContext)
  if (!ctx) throw new Error("useSiteImages must be used inside SiteImagesProvider")
  return ctx
}

export function SiteImagesProvider({
  initialImages,
  children,
}: {
  initialImages: Record<string, string>
  children: ReactNode
}) {
  // One admin check for all editable photos on the page
  const isAdmin = useAdmin() === true
  // Changes made on this page, shown right away (the server catches up on refresh)
  const [changes, setChanges] = useState<Record<string, string>>({})

  const setImage = useCallback((slot: string, url: string) => {
    setChanges((prev) => ({ ...prev, [slot]: url }))
  }, [])

  const value = useMemo(
    () => ({ images: { ...initialImages, ...changes }, isAdmin, setImage }),
    [initialImages, changes, isAdmin, setImage]
  )

  return <SiteImagesContext.Provider value={value}>{children}</SiteImagesContext.Provider>
}
