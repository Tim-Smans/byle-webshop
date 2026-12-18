"use client"

import Link from "next/link"
import { FC } from "react"
import { ArrowRight, LayoutDashboard } from "lucide-react"
import { useAdmin } from "@/lib/hooks/use-admin"

interface Props {
  onNavigate: () => void
}

// Link to the admin portal at the bottom of the mobile menu, only for a logged
// in admin. Does its own admin check, so it is up to date each time the menu
// opens (the header itself stays mounted after logging in or out).
const AdminMenuLink: FC<Props> = ({ onNavigate }) => {
  const isAdmin = useAdmin()

  if (!isAdmin) return null

  return (
    <div className="border-t border-border bg-muted px-6 py-4">
      <Link
        href="/admin"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-md bg-foreground px-4 py-3 font-heading text-sm font-semibold tracking-wide uppercase text-background hover:bg-foreground/90 transition-colors duration-200"
      >
        <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden />
        Adminmenu
        <ArrowRight className="ml-auto h-4 w-4 shrink-0" aria-hidden />
      </Link>
    </div>
  )
}

export default AdminMenuLink
