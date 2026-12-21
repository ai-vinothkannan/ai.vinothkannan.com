import type { Metadata } from "next"

import { BarChart } from "@/components/dashboard/bar-chart"
import { RangeNav } from "@/components/dashboard/range-nav"
import { inr } from "@/lib/credit-cards"
import { bucketize, formatDate, parseRange, rangeBounds, ranges, shiftDays } from "@/lib/dashboard"
import { indiaDayStart, quantity, type StockTrade, toTrade, totals, tradeColumns, tradeDate, tradeTime } from "@/lib/stocks"
import { getViewer } from "@/lib/supabase/viewer"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Stock trades" }

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-heading text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

export default async function StockTradesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { supabase, isMember } = await getViewer()
  if (!isMember) return null

  const range = parseRange((await searchParams).range)
  const bounds = rangeBounds(range)

  let query = supabase
    .from("stock_trades")
    .select(tradeColumns)
    .lt("executed_at", indiaDayStart(shiftDays(bounds.end, 1)))
    .order("executed_at", { ascending: true })
  if (bounds.start) query = query.gte("executed_at", indiaDayStart(bounds.start))
  const { data, error } = await query
  const rows: StockTrade[] = (data ?? []).map(toTrade)

  const firstDate = rows[0] ? tradeDate(rows[0].executed_at) : undefined
  const start = bounds.start ?? firstDate ?? bounds.end
  const { unit, buckets } = bucketize(
    rows.map((r) => ({ date: tradeDate(r.executed_at), amount: r.value_inr })),
    start,
    bounds.end,
  )
  const { sold, bought } = totals(rows)
  const label = ranges.find((r) => r.id === range)!.label
  const history = [...rows].reverse()

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Stock trades</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {bounds.start || rows.length ? `${formatDate(start)} to ${formatDate(bounds.end)}` : "No data yet"}
          </p>
        </div>
        <RangeNav range={range} />
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          The trades couldn&apos;t be loaded. Try again in a moment.
        </p>
      )}

      <section aria-labelledby="trades" className="mt-6 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
          <div>
            <h2 id="trades" className="font-heading text-lg font-medium">
              Traded value
            </h2>
            <p className="text-sm text-muted-foreground">
              {label}, per {unit}, buys and sells on Groww, in rupees
            </p>
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-3">
            <Stat label="Sold" value={inr.format(sold)} />
            <Stat label="Bought" value={inr.format(bought)} />
            <Stat label="Trades" value={rows.length} />
          </dl>
        </div>
        <div className="mt-6">
          {rows.length ? (
            <BarChart
              buckets={buckets}
              unit={unit}
              currency="INR"
              noun={["trade", "trades"]}
              caption={`Value of stock trades per ${unit}, in rupees.`}
              barClassName="bg-trade"
            />
          ) : (
            <p className="grid h-48 place-items-center rounded-lg bg-muted/50 text-sm text-muted-foreground">
              No trades in this period.
            </p>
          )}
        </div>
      </section>

      {history.length > 0 && (
        <section aria-labelledby="history" className="mt-6 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
          <h2 id="history" className="font-heading text-lg font-medium">
            Trades
          </h2>
          <div className="overflow-x-auto">
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 pr-3 font-normal">Date</th>
                  <th className="py-2 pr-3 font-normal">Stock</th>
                  <th className="py-2 pr-3 font-normal">Type</th>
                  <th className="py-2 pr-3 text-right font-normal max-sm:hidden">Qty</th>
                  <th className="py-2 pr-3 text-right font-normal max-md:hidden">Price</th>
                  <th className="py-2 text-right font-normal">Value</th>
                </tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="py-2 pr-3 whitespace-nowrap text-muted-foreground">
                      {formatDate(tradeDate(r.executed_at))}
                      <span className="block text-xs max-sm:hidden">{tradeTime(r.executed_at)}</span>
                    </td>
                    <td className="py-2 pr-3">
                      <span className="font-medium">{r.symbol}</span>
                      <span className="block text-xs text-muted-foreground max-sm:hidden">{r.stock_name}</span>
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={cn(
                          "rounded-4xl px-2 py-0.5 text-xs font-medium",
                          r.trade_type === "SELL" ? "bg-trade/15 text-trade" : "bg-payment/15 text-payment",
                        )}
                      >
                        {r.trade_type === "SELL" ? "Sell" : "Buy"}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums max-sm:hidden">{quantity.format(r.quantity)}</td>
                    <td className="py-2 pr-3 text-right whitespace-nowrap tabular-nums text-muted-foreground max-md:hidden">
                      {inr.format(r.price_per_share_inr)}
                    </td>
                    <td className="py-2 text-right font-medium whitespace-nowrap tabular-nums">
                      {inr.format(r.value_inr)}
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
