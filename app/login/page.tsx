import type { Metadata } from "next"

import { LoginForm } from "@/components/dashboard/login-form"
import { ThemeToggle } from "@/components/theme-toggle"
import { site } from "@/lib/site"

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
}

export default function LoginPage() {
  return (
    <main className="flex min-h-svh flex-col bg-muted/40">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <a href="/" className="text-lg font-semibold">
          {site.name}
        </a>
        <ThemeToggle />
      </header>
      <div className="flex flex-1 items-center justify-center px-5 pb-16">
        <div className="w-full max-w-sm rounded-xl bg-card p-6 text-card-foreground ring-1 ring-foreground/10 sm:p-8">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">The dashboard is private.</p>
          <LoginForm />
        </div>
      </div>
    </main>
  )
}
