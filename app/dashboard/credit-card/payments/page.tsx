import type { Metadata } from "next"

import { BarChart } from "@/components/dashboard/bar-chart"
import { RangeNav } from "@/components/dashboard/range-nav"
import { byCard, type CardPayment, dueLabel, inr } from "@/lib/credit-cards"
import { bucketize, formatDate, parseRange, rangeBounds, ranges, today } from "@/lib/dashboard"
import { getViewer } from "@/lib/supabase/viewer"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Credit card payments" }

export default async function CreditCardPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { supabase, isMember } = await getViewer()
  if (!isMember) return null

  const range = parseRange((await searchParams).range)
  const bounds = rangeBounds(range)
  const now = today()

  // The whole history is small, and the next due dates need all of it.
  const { data, error } = await supabase
    .from("credit_card_payments")
    .select("id, card_name, issuer, amount, currency, paid_on, due_date")
    .order("paid_on", { ascending: true })
  const all: CardPayment[] = (data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }))
  const cards = byCard(all)
  const rows = all.filter((r) => r.paid_on <= bounds.end && (!bounds.start || r.paid_on >= bounds.start))

  const start = bounds.start ?? rows[0]?.paid_on ?? bounds.end
  const { unit, buckets } = bucketize(
    rows.map((r) => ({ date: r.paid_on, amount: r.amount })),
    start,
    bounds.end,
  )
  const total = rows.reduce((sum, r) => sum + r.amount, 0)
  const label = ranges.find((r) => r.id === range)!.label
  const history = [...rows].reverse()

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Credit card payments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {bounds.start || rows.length ? `${formatDate(start)} to ${formatDate(bounds.end)}` : "No data yet"}
          </p>
        </div>
        <RangeNav range={range} />
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          The payments couldn&apos;t be loaded. Try again in a moment.
        </p>
      )}

      {cards.length > 0 && (
        <section aria-labelledby="cards" className="mt-6">
          <h2 id="cards" className="sr-only">
            Cards
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c) => {
              const overdue = c.nextDue !== null && c.nextDue < now
              return (
                <li key={c.name} className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium">{c.name}</p>
                    {c.issuer && <p className="truncate text-xs text-muted-foreground">{c.issuer}</p>}
                  </div>
                  {c.nextDue ? (
                    <>
                      <p className="mt-3 text-xs text-muted-foreground">Next due</p>
                      <p className="font-heading text-2xl font-semibold">{formatDate(c.nextDue)}</p>
                      <p className={cn("text-sm", overdue ? "font-medium text-destructive" : "text-muted-foreground")}>
                        {dueLabel(c.nextDue, now)}
                      </p>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-muted-foreground">No due date recorded</p>
                  )}
                  <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">
                    Last paid{" "}
                    <span className="font-medium text-foreground tabular-nums">{inr.format(c.lastAmount)}</span> on{" "}
                    {formatDate(c.lastPaidOn)}
                  </p>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="payments" className="mt-6 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
          <div>
            <h2 id="payments" className="font-heading text-lg font-medium">
              Bills paid
            </h2>
            <p className="text-sm text-muted-foreground">
              {label}, per {unit}, in rupees
            </p>
          </div>
          <dl className="flex gap-8">
            <div>
              <dt className="text-xs text-muted-foreground">Total</dt>
              <dd className="font-heading text-2xl font-semibold tabular-nums">{inr.format(total)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Payments</dt>
              <dd className="font-heading text-2xl font-semibold tabular-nums">{rows.length}</dd>
            </div>
          </dl>
        </div>
        <div className="mt-6">
          {rows.length ? (
            <BarChart
              buckets={buckets}
              unit={unit}
              currency="INR"
              noun={["payment", "payments"]}
              caption={`Credit card bills paid per ${unit}, in rupees.`}
              barClassName="bg-payment"
            />
          ) : (
            <p className="grid h-48 place-items-center rounded-lg bg-muted/50 text-sm text-muted-foreground">
              No payments in this period.
            </p>
          )}
        </div>
      </section>

      {history.length > 0 && (
        <section aria-labelledby="history" className="mt-6 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
          <h2 id="history" className="font-heading text-lg font-medium">
            Payments
          </h2>
          <div className="overflow-x-auto">
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 pr-3 font-normal">Paid on</th>
                  <th className="py-2 pr-3 font-normal">Card</th>
                  <th className="py-2 pr-3 font-normal max-sm:hidden">Due date</th>
                  <th className="py-2 text-right font-normal">Amount</th>
                </tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="py-2 pr-3 whitespace-nowrap text-muted-foreground">{formatDate(r.paid_on)}</td>
                    <td className="py-2 pr-3 font-medium">{r.card_name}</td>
                    <td className="py-2 pr-3 whitespace-nowrap text-muted-foreground max-sm:hidden">
                      {r.due_date ? formatDate(r.due_date) : "–"}
                    </td>
                    <td className="py-2 text-right font-medium whitespace-nowrap tabular-nums">
                      {inr.format(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}
