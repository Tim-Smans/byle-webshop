"use client"

import Link from "next/link"
import { FC } from "react"
import { LayoutDashboard } from "lucide-react"
import { useAdmin } from "@/lib/hooks/use-admin"

// Link to the admin portal in the navbar, only for a logged in admin.
// Same look as the button in the mobile menu; icon only on small screens.
const AdminModeButton: FC = () => {
  const isAdmin = useAdmin()

  if (!isAdmin) return null

  return (
    <Link
      href="/admin"
      title="Naar het adminmenu"
      className="ml-1 inline-flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full bg-foreground font-heading text-sm font-semibold tracking-wide uppercase text-background shadow-sm transition-colors duration-200 hover:bg-foreground/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto sm:px-4"
    >
      <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden />
      <span className="sr-only sm:not-sr-only">Admin</span>
    </Link>
  )
}

export default AdminModeButton
