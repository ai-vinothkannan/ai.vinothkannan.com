import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LogOutIcon } from "lucide-react"

import { signOut } from "@/app/dashboard/actions"
import { DividendChart } from "@/components/dashboard/dividend-chart"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import {
  bucketize,
  byHolding,
  type Dividend,
  formatDate,
  parseRange,
  rangeBounds,
  ranges,
  usd,
} from "@/lib/dividends"
import { createClient } from "@/lib/supabase/server"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
}

const container = "mx-auto w-full max-w-6xl px-5 sm:px-8"

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getClaims()
  if (!auth?.claims) redirect("/login")

  const email = typeof auth.claims.email === "string" ? auth.claims.email : ""
  const { data: member } = await supabase
    .from("dashboard_members")
    .select("email")
    .eq("email", email.toLowerCase())
    .maybeSingle()

  const range = parseRange((await searchParams).range)
  const bounds = rangeBounds(range)

  let rows: Dividend[] = []
  let loadError = false
  if (member) {
    let query = supabase
      .from("vested_dividends")
      .select("id, security_name, ticker, amount_usd, per_share_usd, payout_date")
      .lte("payout_date", bounds.end)
      .order("payout_date", { ascending: true })
    if (bounds.start) query = query.gte("payout_date", bounds.start)
    const { data, error } = await query
    loadError = Boolean(error)
    rows = (data ?? []).map((r) => ({
      ...r,
      amount_usd: Number(r.amount_usd),
      per_share_usd: r.per_share_usd === null ? null : Number(r.per_share_usd),
    }))
  }

  const start = bounds.start ?? rows[0]?.payout_date ?? bounds.end
  const { unit, buckets } = bucketize(rows, start, bounds.end)
  const holdings = byHolding(rows)
  const total = rows.reduce((sum, r) => sum + r.amount_usd, 0)
  const label = ranges.find((r) => r.id === range)!.label
  const recent = [...rows].reverse().slice(0, 10)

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
      </header>

      <main className={cn(container, "py-8")}>
        {!member ? (
          <div className="rounded-xl bg-card p-8 ring-1 ring-foreground/10">
            <h1 className="font-heading text-2xl font-semibold tracking-tight">No access</h1>
            <p className="mt-2 text-muted-foreground">
              You&apos;re signed in as {email}, but this account can&apos;t see the dashboard.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-heading text-3xl font-semibold tracking-tight">Dashboard</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {bounds.start || rows.length ? `${formatDate(start)} to ${formatDate(bounds.end)}` : "No data yet"}
                </p>
              </div>
              <nav aria-label="Time range">
                <div className="inline-flex flex-wrap rounded-lg bg-background p-1 ring-1 ring-foreground/10">
                  {ranges.map((r) => (
                    <a
                      key={r.id}
                      href={`?range=${r.id}`}
                      aria-current={r.id === range ? "page" : undefined}
                      className={cn(
                        "rounded-md px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
                        r.id === range && "bg-muted font-medium text-foreground"
                      )}
                    >
                      {r.label}
                    </a>
                  ))}
                </div>
              </nav>
            </div>

            {loadError && (
              <p role="alert" className="mt-6 rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
                The dividends couldn&apos;t be loaded. Try again in a moment.
              </p>
            )}

            <section aria-labelledby="dividends" className="mt-6 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
                <div>
                  <h2 id="dividends" className="font-heading text-lg font-medium">
                    Dividends from Vested
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {label}, per {unit}, in US dollars before withholding tax
                  </p>
                </div>
                <dl className="flex gap-8">
                  <div>
                    <dt className="text-xs text-muted-foreground">Total</dt>
                    <dd className="font-heading text-2xl font-semibold tabular-nums">{usd.format(total)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Payouts</dt>
                    <dd className="font-heading text-2xl font-semibold tabular-nums">{rows.length}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Holdings</dt>
                    <dd className="font-heading text-2xl font-semibold tabular-nums">{holdings.length}</dd>
                  </div>
                </dl>
              </div>
              <div className="mt-6">
                {rows.length ? (
                  <DividendChart buckets={buckets} unit={unit} />
                ) : (
                  <p className="grid h-48 place-items-center rounded-lg bg-muted/50 text-sm text-muted-foreground">
                    No dividends in this period.
                  </p>
                )}
              </div>
            </section>

            {rows.length > 0 && (
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <section aria-labelledby="holdings" className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
                  <h2 id="holdings" className="font-heading text-lg font-medium">
                    By holding
                  </h2>
                  <table className="mt-3 w-full text-sm">
                    <thead className="text-left text-xs text-muted-foreground">
                      <tr className="border-b">
                        <th className="py-2 font-normal">Holding</th>
                        <th className="py-2 text-right font-normal">Payouts</th>
                        <th className="py-2 text-right font-normal">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {holdings.map((h) => (
                        <tr key={h.ticker} className="border-b last:border-0">
                          <td className="max-w-0 py-2 pr-4">
                            <span className="font-medium">{h.ticker}</span>
                            <span className="block truncate text-xs text-muted-foreground">{h.name}</span>
                          </td>
                          <td className="py-2 text-right tabular-nums">{h.count}</td>
                          <td className="py-2 text-right font-medium tabular-nums">{usd.format(h.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section aria-labelledby="recent" className="self-start rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
                  <h2 id="recent" className="font-heading text-lg font-medium">
                    Latest payouts
                  </h2>
                  <table className="mt-3 w-full text-sm">
                    <thead className="text-left text-xs text-muted-foreground">
                      <tr className="border-b">
                        <th className="py-2 font-normal">Date</th>
                        <th className="py-2 font-normal">Holding</th>
                        <th className="py-2 text-right font-normal">Per share</th>
                        <th className="py-2 text-right font-normal">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recent.map((r) => (
                        <tr key={r.id} className="border-b last:border-0">
                          <td className="py-2 pr-3 whitespace-nowrap text-muted-foreground">{formatDate(r.payout_date)}</td>
                          <td className="py-2 pr-3 font-medium">{r.ticker}</td>
                          <td className="py-2 pr-3 text-right tabular-nums text-muted-foreground">
                            {r.per_share_usd === null ? "–" : `$${r.per_share_usd}`}
                          </td>
                          <td className="py-2 text-right font-medium tabular-nums">{usd.format(r.amount_usd)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
