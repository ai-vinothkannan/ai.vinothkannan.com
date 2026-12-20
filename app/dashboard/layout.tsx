import type { Metadata } from "next"
import { LogOutIcon } from "lucide-react"

import { signOut } from "@/app/dashboard/actions"
import { DashboardNav } from "@/components/dashboard/dashboard-nav"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { getViewer } from "@/lib/supabase/viewer"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Dashboard" },
  robots: { index: false, follow: false },
}

const container = "mx-auto w-full max-w-6xl px-5 sm:px-8"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { email, isMember } = await getViewer()

  return (
    <div className="min-h-svh bg-muted/40">
      <header className="border-b bg-background">
        <div className={cn(container, "flex h-16 items-center justify-between gap-4")}>
          <div className="flex min-w-0 items-baseline gap-3">
            <a href="/" className="text-lg font-semibold whitespace-nowrap">
              Vinoth Kannan
            </a>
            <span className="truncate text-sm text-muted-foreground max-sm:hidden">Dashboard</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="mr-2 truncate text-sm text-muted-foreground max-md:hidden">{email}</span>
            <ThemeToggle />
            <form action={signOut}>
              <Button type="submit" variant="ghost" size="default">
                <LogOutIcon />
                Sign out
              </Button>
            </form>
          </div>
        </div>
        {isMember && (
          <div className={container}>
            <DashboardNav className="-mx-3" />
          </div>
        )}
      </header>

      <main className={cn(container, "py-8")}>
        {isMember ? (
          children
        ) : (
          <div className="rounded-xl bg-card p-8 ring-1 ring-foreground/10">
            <h1 className="font-heading text-2xl font-semibold tracking-tight">No access</h1>
            <p className="mt-2 text-muted-foreground">
              You&apos;re signed in as {email}, but this account can&apos;t see the dashboard.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
