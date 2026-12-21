"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

const links = [
  { href: "/dashboard/stocks/trades", label: "India · Groww" },
  { href: "/dashboard/stocks/vested", label: "US · Vested" },
]

/** Switches between the Indian and US stock pages. */
export function StocksNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Stock markets" className="mb-6 inline-flex rounded-lg bg-muted p-1 text-sm">
      {links.map((link) => {
        const active = pathname.startsWith(link.href)
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
              active && "bg-background font-medium text-foreground shadow-sm",
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
