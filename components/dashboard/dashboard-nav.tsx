"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

/** `section` is the path that all of a tab's pages share, so the tab stays marked on each of them. */
export const dashboardLinks = [
  { href: "/dashboard", section: "/dashboard", label: "Overview" },
  { href: "/dashboard/dividends/vested", section: "/dashboard/dividends", label: "Dividends" },
  { href: "/dashboard/stocks/trades", section: "/dashboard/stocks", label: "Stocks" },
  { href: "/dashboard/credit-card/payments", section: "/dashboard/credit-card", label: "Credit cards" },
]

export function DashboardNav({ className }: { className?: string }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Dashboard" className={cn("-mb-px flex gap-1 overflow-x-auto", className)}>
      {dashboardLinks.map((link) => {
        const active = link.href === "/dashboard" ? pathname === link.href : pathname.startsWith(link.section)
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "border-b-2 border-transparent px-3 py-2.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
              active && "border-foreground font-medium text-foreground",
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
