import type { Metadata } from "next"

import { BarChart } from "@/components/dashboard/bar-chart"
import { RangeNav } from "@/components/dashboard/range-nav"
import {
  byCurrency,
  cardLabel,
  fetchTransactions,
  groupSpending,
  money,
  type SpendingGroup,
} from "@/lib/card-transactions"
import { bucketize, formatDate, parseRange, rangeBounds, ranges } from "@/lib/dashboard"
import { tradeTime } from "@/lib/stocks"
import { getViewer } from "@/lib/supabase/viewer"

export const metadata: Metadata = { title: "Card spending" }

const panel = "rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6"

/** The purchases table lists this many, so a long range stays quick to open. */
const historyLimit = 200

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-heading text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function GroupTable({ id, title, noun, groups }: { id: string; title: string; noun: string; groups: SpendingGroup[] }) {
  return (
    <section aria-labelledby={id} className={`self-start ${panel}`}>
      <h2 id={id} className="font-heading text-lg font-medium">
        {title}
      </h2>
      <table className="mt-3 w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b">
            <th className="w-full py-2 font-normal">{noun}</th>
            <th className="py-2 pr-3 text-right font-normal">Purchases</th>
            <th className="py-2 text-right font-normal">Spent</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <tr key={g.key} className="border-b last:border-0">
              <td className="py-2 pr-4 font-medium wrap-anywhere">{g.label}</td>
              <td className="py-2 pr-3 text-right tabular-nums">{g.count}</td>
              <td className="py-2 text-right font-medium whitespace-nowrap tabular-nums">
                {money(g.total, g.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default async function CardSpendingPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { supabase, isMember } = await getViewer()
  if (!isMember) return null

  const range = parseRange((await searchParams).range)
  const bounds = rangeBounds(range)
  const { rows, error } = await fetchTransactions(supabase, bounds)

  const start = bounds.start ?? rows.at(-1)?.transacted_on ?? bounds.end
  const currencies = byCurrency(rows)
  const label = ranges.find((r) => r.id === range)!.label
  const history = rows.slice(0, historyLimit)

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Card spending</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {bounds.start || rows.length ? `${formatDate(start)} to ${formatDate(bounds.end)}` : "No data yet"}
          </p>
        </div>
        <RangeNav range={range} />
      </div>

      {error ? (
        <p role="alert" className="mt-6 rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          The card spending couldn&apos;t be loaded. Try again in a moment.
        </p>
      ) : (
        rows.length === 0 && (
          <p className="mt-6 grid h-48 place-items-center rounded-xl bg-card text-sm text-muted-foreground ring-1 ring-foreground/10">
            No purchases in this period.
          </p>
        )
      )}

      {/* Currencies can't be added together, so each one gets its own chart. */}
      {currencies.map((c) => {
        const { unit, buckets } = bucketize(
          c.rows.map((r) => ({ date: r.transacted_on, amount: r.amount })),
          start,
          bounds.end,
        )
        return (
          <section key={c.currency} aria-labelledby={`spent-${c.currency}`} className={`mt-6 ${panel}`}>
            <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
              <div>
                <h2 id={`spent-${c.currency}`} className="font-heading text-lg font-medium">
                  Spent in {c.currency === "INR" ? "rupees" : c.currency}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {label}, per {unit}, card purchases
                </p>
              </div>
              <dl className="flex flex-wrap gap-x-8 gap-y-3">
                <Stat label="Spent" value={money(c.total, c.currency)} />
                <Stat label="Purchases" value={c.rows.length} />
              </dl>
            </div>
            <div className="mt-6">
              <BarChart
                buckets={buckets}
                unit={unit}
                currency={c.currency}
                noun={["purchase", "purchases"]}
                caption={`Card purchases per ${unit}, in ${c.currency}.`}
                barClassName="bg-spending"
              />
            </div>
          </section>
        )
      })}

      {rows.length > 0 && (
        <>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <GroupTable id="by-card" title="By card" noun="Card" groups={groupSpending(rows, cardLabel)} />
            <GroupTable
              id="by-merchant"
              title="By merchant"
              noun="Merchant"
              groups={groupSpending(rows, (r) => r.merchant)}
            />
          </div>

          <section aria-labelledby="history" className={`mt-6 ${panel}`}>
            <h2 id="history" className="font-heading text-lg font-medium">
              Purchases
            </h2>
            {rows.length > history.length && (
              <p className="text-sm text-muted-foreground">
                The latest {history.length} of {rows.length}
              </p>
            )}
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 pr-3 font-normal">Date</th>
                  <th className="py-2 pr-3 font-normal">Merchant</th>
                  <th className="py-2 pr-3 font-normal max-sm:hidden">Card</th>
                  <th className="py-2 text-right font-normal">Amount</th>
                </tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="py-2 pr-3 whitespace-nowrap text-muted-foreground">
                      {formatDate(r.transacted_on)}
                      {r.transacted_at && <span className="block text-xs">{tradeTime(r.transacted_at)}</span>}
                    </td>
                    <td className="py-2 pr-3">
                      <span className="font-medium wrap-anywhere">{r.merchant}</span>
                      <span className="block text-xs text-muted-foreground sm:hidden">{cardLabel(r)}</span>
                    </td>
                    <td className="py-2 pr-3 text-muted-foreground max-sm:hidden">{cardLabel(r)}</td>
                    <td className="py-2 text-right font-medium whitespace-nowrap tabular-nums">
                      {money(r.amount, r.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </>
  )
}
