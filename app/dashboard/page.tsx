import type { Metadata } from "next"
import { ArrowRightIcon } from "lucide-react"

import { byCard, type CardPayment, dueLabel, inr } from "@/lib/credit-cards"
import { formatDate, today } from "@/lib/dashboard"
import { usd } from "@/lib/dividends"
import { getViewer } from "@/lib/supabase/viewer"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: { absolute: "Dashboard" } }

const card = "flex flex-col rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-heading text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function OpenLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="mt-auto inline-flex items-center gap-1.5 self-start pt-5 text-sm font-medium hover:underline"
    >
      {children}
      <ArrowRightIcon className="size-4" />
    </a>
  )
}

export default async function DashboardPage() {
  const { supabase, isMember } = await getViewer()
  if (!isMember) return null

  const now = today()
  const yearStart = `${now.slice(0, 4)}-01-01`

  const [dividends, payments] = await Promise.all([
    supabase
      .from("vested_dividends")
      .select("ticker, amount_usd, payout_date")
      .gte("payout_date", yearStart)
      .lte("payout_date", now)
      .order("payout_date", { ascending: false }),
    supabase
      .from("credit_card_payments")
      .select("id, card_name, issuer, amount, currency, paid_on, due_date")
      .order("paid_on", { ascending: true }),
  ])

  const divRows = (dividends.data ?? []).map((r) => ({ ...r, amount_usd: Number(r.amount_usd) }))
  const divTotal = divRows.reduce((sum, r) => sum + r.amount_usd, 0)
  const lastDividend = divRows[0]

  const payRows: CardPayment[] = (payments.data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }))
  const cards = byCard(payRows)
  const payYear = payRows.filter((r) => r.paid_on >= yearStart && r.paid_on <= now)
  const payTotal = payYear.reduce((sum, r) => sum + r.amount, 0)

  return (
    <>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">Overview</h1>
      <p className="mt-1 text-sm text-muted-foreground">This year so far, to {formatDate(now)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="overview-dividends" className={card}>
          <h2 id="overview-dividends" className="font-heading text-lg font-medium">
            Dividends from Vested
          </h2>
          <p className="text-sm text-muted-foreground">In US dollars, before withholding tax</p>
          {dividends.error ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              The dividends couldn&apos;t be loaded.
            </p>
          ) : (
            <>
              <dl className="mt-4 flex gap-8">
                <Stat label="Total" value={usd.format(divTotal)} />
                <Stat label="Payouts" value={divRows.length} />
              </dl>
              <p className="mt-4 text-sm text-muted-foreground">
                {lastDividend ? (
                  <>
                    Latest:{" "}
                    <span className="font-medium text-foreground">
                      {lastDividend.ticker} {usd.format(lastDividend.amount_usd)}
                    </span>{" "}
                    on {formatDate(lastDividend.payout_date)}
                  </>
                ) : (
                  "No dividends this year yet."
                )}
              </p>
            </>
          )}
          <OpenLink href="/dashboard/dividends/vested">Open dividends</OpenLink>
        </section>

        <section aria-labelledby="overview-cards" className={card}>
          <h2 id="overview-cards" className="font-heading text-lg font-medium">
            Credit card payments
          </h2>
          <p className="text-sm text-muted-foreground">Bills paid, in rupees</p>
          {payments.error ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              The payments couldn&apos;t be loaded.
            </p>
          ) : (
            <>
              <dl className="mt-4 flex gap-8">
                <Stat label="Total" value={inr.format(payTotal)} />
                <Stat label="Payments" value={payYear.length} />
              </dl>
              {cards.length > 0 ? (
                <ul className="mt-4 text-sm">
                  {cards.map((c) => (
                    <li key={c.name} className="flex justify-between gap-4 border-t py-2">
                      <span className="font-medium">{c.name}</span>
                      <span
                        className={cn(
                          "text-right",
                          c.nextDue && c.nextDue < now ? "font-medium text-destructive" : "text-muted-foreground",
                        )}
                      >
                        {c.nextDue ? `Due ${formatDate(c.nextDue)} · ${dueLabel(c.nextDue, now)}` : "No due date"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">No payments recorded yet.</p>
              )}
            </>
          )}
          <OpenLink href="/dashboard/credit-card/payments">Open credit card payments</OpenLink>
        </section>
      </div>
    </>
  )
}
