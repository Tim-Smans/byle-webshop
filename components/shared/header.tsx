"use client"

import Link from "next/link"
import { EditableImage } from "@/components/shared/editable-image"
import { FC, ReactNode, useState } from "react"
import { Menu, X, Heart, ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useFavorites } from "@/lib/context/favorites-context"
import { useCart } from "@/lib/context/cart-context"
import AdminModeButton from "../admin/admin-mode-button"
import AdminMenuLink from "../admin/admin-menu-link"

const navigation = [
  { name: "Home", href: "/" },
  { name: "Galerie", href: "/gallery" },
  { name: "Collecties", href: "/#collections" },
  { name: "Achter Art by Lé", href: "/#about" },
  { name: "Kunstwerk op maat", href: "/maatwerk" },
  { name: "Artist Statement", href: "/#statement" },
  { name: "Artist CV", href: "/cv" },
  { name: "Contact", href: "/contact" },
]

interface Props {
  // Announcement banner under the navigation (rendered by the root layout)
  banner?: ReactNode
}

const Header: FC<Props> = ({ banner }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false)
  const { favorites, openFavorites } = useFavorites()
  const { itemCount, openCart } = useCart()

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border print:hidden">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-1 lg:px-8">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 shrink-0">
          <div className="relative h-20 w-20">
            <EditableImage
              slot="site.logo"
              label="Logo (bovenaan en onderaan elke pagina)"
              defaultSrc="/images/iconthree.png"
              alt="Art by Lé"
              fill
              sizes="80px"
              className="object-cover rounded"
              buttonClassName="top-0 right-0 h-7 w-7"
            />
          </div>
          <span className="hidden sm:block font-heading text-lg tracking-widest text-foreground">
            Art by Lé
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden xl:flex xl:items-center xl:gap-x-6">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="whitespace-nowrap font-heading text-sm tracking-wide uppercase text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              {item.name}
            </Link>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="relative text-muted-foreground hover:text-foreground"
            onClick={openFavorites}
          >
            <Heart className={`h-[18px] w-[18px] ${favorites.itemCount > 0 ? "fill-current" : ""}`} />
            <span className="sr-only">Favorieten ({favorites.itemCount})</span>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="relative"
            onClick={openCart}
          >
            <ShoppingBag className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-accent text-[10px] font-sans font-medium text-accent-foreground flex items-center justify-center">
                {itemCount > 9 ? "9+" : itemCount}
              </span>
            )}
            <span className="sr-only">Winkelmand ({itemCount})</span>
          </Button>

          <AdminModeButton />

          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="icon"
            className="xl:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            <span className="sr-only">Menu</span>
          </Button>
        </div>
      </nav>

      {banner}

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-border bg-background">
          <div className="flex flex-col px-6 py-4">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="py-3 font-heading text-sm tracking-wide uppercase text-muted-foreground hover:text-foreground transition-colors duration-200 border-b border-border/50 last:border-0"
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.name}
              </Link>
            ))}
          </div>
          <AdminMenuLink onNavigate={() => setMobileMenuOpen(false)} />
        </div>
      )}
    </header>
  )
}

export default Header
