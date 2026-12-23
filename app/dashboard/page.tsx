import type { Metadata } from "next"
import { ArrowRightIcon } from "lucide-react"

import { byCurrency, fetchTransactions, money } from "@/lib/card-transactions"
import { byCard, type CardPayment, dueLabel, inr } from "@/lib/credit-cards"
import { formatDate, today } from "@/lib/dashboard"
import { usd } from "@/lib/dividends"
import { toTrade, totals, tradeColumns, tradeDate } from "@/lib/stocks"
import { getViewer } from "@/lib/supabase/viewer"
import { orderLabel, toOrder } from "@/lib/vested-orders"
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

  const [dividends, payments, trades, orders, spending] = await Promise.all([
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
    supabase
      .from("stock_trades")
      .select(tradeColumns)
      .gte("executed_at", `${yearStart}T00:00:00+05:30`)
      .order("executed_at", { ascending: false }),
    supabase
      .from("vested_orders")
      .select("id, instrument_type, name, ticker, quantity, amount_usd, price_per_share_usd, executed_at")
      .eq("order_type", "BUY")
      .gte("executed_at", `${yearStart}T00:00:00+05:30`)
      .order("executed_at", { ascending: false }),
    fetchTransactions(supabase, { start: yearStart, end: now }),
  ])

  const divRows = (dividends.data ?? []).map((r) => ({ ...r, amount_usd: Number(r.amount_usd) }))
  const divTotal = divRows.reduce((sum, r) => sum + r.amount_usd, 0)
  const lastDividend = divRows[0]

  const payRows: CardPayment[] = (payments.data ?? []).map((r) => ({ ...r, amount: Number(r.amount) }))
  const cards = byCard(payRows)
  const payYear = payRows.filter((r) => r.paid_on >= yearStart && r.paid_on <= now)
  const payTotal = payYear.reduce((sum, r) => sum + r.amount, 0)

  const tradeRows = (trades.data ?? []).map(toTrade)
  const tradeTotals = totals(tradeRows)
  const lastTrade = tradeRows[0]

  const orderRows = (orders.data ?? []).map(toOrder)
  const orderTotal = orderRows.reduce((sum, r) => sum + r.amount_usd, 0)
  const lastOrder = orderRows[0]

  const spent = byCurrency(spending.rows)
  const lastPurchase = spending.rows[0]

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

        <section aria-labelledby="overview-stocks" className={card}>
          <h2 id="overview-stocks" className="font-heading text-lg font-medium">
            Stock trades
          </h2>
          <p className="text-sm text-muted-foreground">Indian stocks on Groww, in rupees</p>
          {trades.error ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              The trades couldn&apos;t be loaded.
            </p>
          ) : (
            <>
              <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
                <Stat label="Sold" value={inr.format(tradeTotals.sold)} />
                <Stat label="Bought" value={inr.format(tradeTotals.bought)} />
                <Stat label="Trades" value={tradeRows.length} />
              </dl>
              <p className="mt-4 text-sm text-muted-foreground">
                {lastTrade ? (
                  <>
                    Latest:{" "}
                    <span className="font-medium text-foreground">
                      {lastTrade.trade_type === "SELL" ? "Sold" : "Bought"} {lastTrade.symbol}{" "}
                      {inr.format(lastTrade.value_inr)}
                    </span>{" "}
                    on {formatDate(tradeDate(lastTrade.executed_at))}
                  </>
                ) : (
                  "No trades this year yet."
                )}
              </p>
            </>
          )}
          <OpenLink href="/dashboard/stocks/trades">Open stock trades</OpenLink>
        </section>

        <section aria-labelledby="overview-us-stocks" className={card}>
          <h2 id="overview-us-stocks" className="font-heading text-lg font-medium">
            US stock buys
          </h2>
          <p className="text-sm text-muted-foreground">Stocks, ETFs and vests on Vested, in US dollars</p>
          {orders.error ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              The buy orders couldn&apos;t be loaded.
            </p>
          ) : (
            <>
              <dl className="mt-4 flex gap-8">
                <Stat label="Invested" value={usd.format(orderTotal)} />
                <Stat label="Orders" value={orderRows.length} />
              </dl>
              <p className="mt-4 text-sm text-muted-foreground">
                {lastOrder ? (
                  <>
                    Latest:{" "}
                    <span className="font-medium text-foreground">
                      {orderLabel(lastOrder)} {usd.format(lastOrder.amount_usd)}
                    </span>{" "}
                    on {formatDate(tradeDate(lastOrder.executed_at))}
                  </>
                ) : (
                  "No buy orders this year yet."
                )}
              </p>
            </>
          )}
          <OpenLink href="/dashboard/stocks/vested">Open US stock buys</OpenLink>
        </section>

        <section aria-labelledby="overview-spending" className={card}>
          <h2 id="overview-spending" className="font-heading text-lg font-medium">
            Card spending
          </h2>
          <p className="text-sm text-muted-foreground">Credit card purchases, from the banks&apos; emails</p>
          {spending.error ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              The card spending couldn&apos;t be loaded.
            </p>
          ) : (
            <>
              <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
                {spent.length > 0 ? (
                  spent.map((c) => (
                    <Stat
                      key={c.currency}
                      label={spent.length > 1 ? `Spent in ${c.currency}` : "Spent"}
                      value={money(c.total, c.currency)}
                    />
                  ))
                ) : (
                  <Stat label="Spent" value={money(0, "INR")} />
                )}
                <Stat label="Purchases" value={spending.rows.length} />
              </dl>
              <p className="mt-4 text-sm text-muted-foreground">
                {lastPurchase ? (
                  <>
                    Latest:{" "}
                    <span className="font-medium text-foreground">
                      {lastPurchase.merchant} {money(lastPurchase.amount, lastPurchase.currency)}
                    </span>{" "}
                    on {formatDate(lastPurchase.transacted_on)}
                  </>
                ) : (
                  "No purchases this year yet."
                )}
              </p>
            </>
          )}
          <OpenLink href="/dashboard/credit-card/spending">Open card spending</OpenLink>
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
