// Types and totals for the Vested dividends dashboard.

export type Dividend = {
  id: number
  security_name: string
  ticker: string
  amount_usd: number
  per_share_usd: number | null
  payout_date: string
}

export type Holding = { ticker: string; name: string; total: number; count: number; last: string }

/** Totals per ticker, largest first. */
export function byHolding(rows: Dividend[]): Holding[] {
  const map = new Map<string, Holding>()
  for (const row of rows) {
    const h = map.get(row.ticker) ?? { ticker: row.ticker, name: row.security_name, total: 0, count: 0, last: row.payout_date }
    h.total += row.amount_usd
    h.count += 1
    if (row.payout_date > h.last) h.last = row.payout_date
    map.set(row.ticker, h)
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.ticker.localeCompare(b.ticker))
}

export const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
