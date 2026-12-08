"use client"

import Image from "next/image"
import { ReactNode, useState } from "react"
import { Pencil } from "lucide-react"
import { useSiteImages } from "@/lib/context/site-images-context"
import { cn } from "@/lib/utils"
import { SiteImageDialog } from "./site-image-dialog"

interface Props {
  // Fixed name of this place on the site, e.g. "home.hero"
  slot: string
  // Shown in the edit popup, e.g. "Homepagina – grote achtergrondfoto"
  label: string
  // Built-in photo, shown as long as no admin changed it
  defaultSrc: string
  alt: string
  fill?: boolean
  width?: number
  height?: number
  sizes?: string
  priority?: boolean
  // Classes for the <Image>
  className?: string
  // Extra classes for the wrapper (absolute inset-0 with fill, relative otherwise)
  wrapperClassName?: string
  // Position of the pencil, default top right
  buttonClassName?: string
  // Overlays drawn over the photo (gradients, text); hovering them also shows the pencil
  children?: ReactNode
}

// A site photo (not an art piece) that admins can replace: on hover a pencil
// appears top right, which opens the history of this place + upload.
export function EditableImage({
  slot,
  label,
  defaultSrc,
  alt,
  fill,
  width,
  height,
  sizes,
  priority,
  className,
  wrapperClassName,
  buttonClassName,
  children,
}: Props) {
  const { images, isAdmin } = useSiteImages()
  const [open, setOpen] = useState(false)
  const src = images[slot] ?? defaultSrc

  return (
    <div className={cn(fill ? "absolute inset-0" : "relative", "group/siteimg", wrapperClassName)}>
      <Image
        src={src}
        alt={alt}
        fill={fill}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        sizes={sizes}
        priority={priority}
        className={className}
      />

      {children}

      {isAdmin && (
        // A span instead of a button: photos can sit inside a link (the logo).
        // Events (also from the popup, which React bubbles through its portal)
        // are stopped so the link, card or carousel around it does nothing.
        <span
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onMouseUp={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
        >
          <span
            role="button"
            tabIndex={0}
            title="Foto aanpassen"
            aria-label={`Foto aanpassen: ${label}`}
            onClick={(e) => {
              // Don't follow the link around the photo
              e.preventDefault()
              setOpen(true)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                e.stopPropagation()
                setOpen(true)
              }
            }}
            className={cn(
              "absolute top-3 right-3 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full",
              "bg-background/90 text-foreground shadow-md ring-1 ring-border backdrop-blur-sm",
              "opacity-0 transition-opacity hover:bg-background group-hover/siteimg:opacity-100",
              "focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              // Touch screens have no hover: always show the pencil
              "[@media(hover:none)]:opacity-100",
              buttonClassName
            )}
          >
            <Pencil className="h-4 w-4" />
          </span>

          {open && (
            <SiteImageDialog
              open={open}
              onOpenChange={setOpen}
              slot={slot}
              label={label}
              defaultSrc={defaultSrc}
              currentSrc={src}
            />
          )}
        </span>
      )}
    </div>
  )
}
