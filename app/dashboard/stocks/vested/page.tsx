import type { Metadata } from "next"

import { BarChart } from "@/components/dashboard/bar-chart"
import { RangeNav } from "@/components/dashboard/range-nav"
import { bucketize, formatDate, parseRange, rangeBounds, ranges, shiftDays } from "@/lib/dashboard"
import { usd } from "@/lib/dividends"
import { indiaDayStart, tradeDate, tradeTime } from "@/lib/stocks"
import { getViewer } from "@/lib/supabase/viewer"
import { byPosition, orderColumns, orderLabel, shares, toOrder, type VestedOrder } from "@/lib/vested-orders"

export const metadata: Metadata = { title: "US stock buys" }

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-heading text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

export default async function VestedOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { supabase, isMember } = await getViewer()
  if (!isMember) return null

  const range = parseRange((await searchParams).range)
  const bounds = rangeBounds(range)

  let query = supabase
    .from("vested_orders")
    .select(orderColumns)
    .eq("order_type", "BUY")
    .lt("executed_at", indiaDayStart(shiftDays(bounds.end, 1)))
    .order("executed_at", { ascending: true })
  if (bounds.start) query = query.gte("executed_at", indiaDayStart(bounds.start))
  const { data, error } = await query
  const rows: VestedOrder[] = (data ?? []).map(toOrder)

  const firstDate = rows[0] ? tradeDate(rows[0].executed_at) : undefined
  const start = bounds.start ?? firstDate ?? bounds.end
  const { unit, buckets } = bucketize(
    rows.map((r) => ({ date: tradeDate(r.executed_at), amount: r.amount_usd })),
    start,
    bounds.end,
  )
  const total = rows.reduce((sum, r) => sum + r.amount_usd, 0)
  const positions = byPosition(rows)
  const label = ranges.find((r) => r.id === range)!.label
  const history = [...rows].reverse()

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">US stock buys</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {bounds.start || rows.length ? `${formatDate(start)} to ${formatDate(bounds.end)}` : "No data yet"}
          </p>
        </div>
        <RangeNav range={range} />
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
          The buy orders couldn&apos;t be loaded. Try again in a moment.
        </p>
      )}

      <section aria-labelledby="buys" className="mt-6 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
          <div>
            <h2 id="buys" className="font-heading text-lg font-medium">
              Invested on Vested
            </h2>
            <p className="text-sm text-muted-foreground">
              {label}, per {unit}, buy orders for US stocks, ETFs and vests, in US dollars
            </p>
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-3">
            <Stat label="Invested" value={usd.format(total)} />
            <Stat label="Orders" value={rows.length} />
            <Stat label="Holdings" value={positions.length} />
          </dl>
        </div>
        <div className="mt-6">
          {rows.length ? (
            <BarChart
              buckets={buckets}
              unit={unit}
              currency="USD"
              noun={["order", "orders"]}
              caption={`Money invested through Vested buy orders per ${unit}, in US dollars.`}
              barClassName="bg-trade"
            />
          ) : (
            <p className="grid h-48 place-items-center rounded-lg bg-muted/50 text-sm text-muted-foreground">
              No buy orders in this period.
            </p>
          )}
        </div>
      </section>

      {rows.length > 0 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="positions" className="self-start rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
            <h2 id="positions" className="font-heading text-lg font-medium">
              By holding
            </h2>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="py-2 font-normal">Holding</th>
                  <th className="py-2 text-right font-normal max-sm:hidden">Shares</th>
                  <th className="py-2 text-right font-normal">Orders</th>
                  <th className="py-2 text-right font-normal">Invested</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((p) => (
                  <tr key={p.key} className="border-b last:border-0">
                    <td className="max-w-0 py-2 pr-4">
                      <span className="block truncate font-medium">{p.label}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {p.type === "VEST" ? "Vest" : p.name}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums text-muted-foreground max-sm:hidden">
                      {p.quantity === null ? "–" : shares.format(p.quantity)}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{p.orders}</td>
                    <td className="py-2 text-right font-medium tabular-nums">{usd.format(p.invested)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section aria-labelledby="history" className="self-start rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
            <h2 id="history" className="font-heading text-lg font-medium">
              Buy orders
            </h2>
            <div className="overflow-x-auto">
              <table className="mt-3 w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr className="border-b">
                    <th className="py-2 pr-3 font-normal">Date</th>
                    <th className="py-2 pr-3 font-normal">Holding</th>
                    <th className="py-2 pr-3 text-right font-normal max-md:hidden">Price</th>
                    <th className="py-2 text-right font-normal">Amount</th>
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
                        <span className="font-medium">{orderLabel(r)}</span>
                        <span className="block text-xs text-muted-foreground">
                          {r.instrument_type === "VEST"
                            ? "Vest"
                            : r.quantity !== null
                              ? `${shares.format(r.quantity)} shares`
                              : "Stock"}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-right whitespace-nowrap tabular-nums text-muted-foreground max-md:hidden">
                        {r.price_per_share_usd === null ? "–" : usd.format(r.price_per_share_usd)}
                      </td>
                      <td className="py-2 text-right font-medium whitespace-nowrap tabular-nums">
                        {usd.format(r.amount_usd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
