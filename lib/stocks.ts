// Types and helpers for the Indian stock trades dashboard (Groww exports).

import { TIME_ZONE } from "@/lib/dashboard"

export type StockTrade = {
  id: number
  stock_name: string
  symbol: string
  exchange: string
  trade_type: "BUY" | "SELL"
  quantity: number
  value_inr: number
  price_per_share_inr: number
  executed_at: string
}

export const tradeColumns =
  "id, stock_name, symbol, exchange, trade_type, quantity, value_inr, price_per_share_inr, executed_at"

export function toTrade(row: Record<string, unknown>): StockTrade {
  return {
    ...(row as StockTrade),
    quantity: Number(row.quantity),
    value_inr: Number(row.value_inr),
    price_per_share_inr: Number(row.price_per_share_inr),
  }
}

const dateInIndia = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE })
const timeInIndia = new Intl.DateTimeFormat("en-IN", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" })

/** The trade's calendar day in India time, as YYYY-MM-DD. */
export function tradeDate(executedAt: string) {
  return dateInIndia.format(new Date(executedAt))
}

export function tradeTime(executedAt: string) {
  return timeInIndia.format(new Date(executedAt))
}

/** Start of a YYYY-MM-DD day in India time, for filtering timestamps. */
export function indiaDayStart(date: string) {
  return `${date}T00:00:00+05:30`
}

export function totals(rows: StockTrade[]) {
  let sold = 0
  let bought = 0
  for (const r of rows) {
    if (r.trade_type === "SELL") sold += r.value_inr
    else bought += r.value_inr
  }
  return { sold, bought }
}

export const quantity = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 4 })
