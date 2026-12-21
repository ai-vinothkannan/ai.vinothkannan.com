// Types and helpers for Vested (US stocks) buy orders, parsed from Vested's
// "buy order is complete" emails by the daily sync task.

export type VestedOrder = {
  id: number
  instrument_type: "STOCK" | "VEST"
  name: string
  ticker: string | null
  quantity: number | null
  amount_usd: number
  price_per_share_usd: number | null
  executed_at: string
}

export const orderColumns = "id, instrument_type, name, ticker, quantity, amount_usd, price_per_share_usd, executed_at"

export function toOrder(row: Record<string, unknown>): VestedOrder {
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v))
  return {
    ...(row as VestedOrder),
    quantity: num(row.quantity),
    amount_usd: Number(row.amount_usd),
    price_per_share_usd: num(row.price_per_share_usd),
  }
}

/** A short label: the ticker for a stock or ETF, the vest's name for a vest. */
export function orderLabel(order: Pick<VestedOrder, "ticker" | "name">) {
  return order.ticker ?? order.name
}

export type Position = {
  key: string
  label: string
  name: string
  type: VestedOrder["instrument_type"]
  invested: number
  quantity: number | null
  orders: number
}

/** Money put into each stock, ETF or vest, largest first. */
export function byPosition(rows: VestedOrder[]): Position[] {
  const map = new Map<string, Position>()
  for (const r of rows) {
    const key = `${r.instrument_type}:${orderLabel(r)}`
    const p = map.get(key) ?? {
      key,
      label: orderLabel(r),
      name: r.name,
      type: r.instrument_type,
      invested: 0,
      quantity: r.instrument_type === "STOCK" ? 0 : null,
      orders: 0,
    }
    p.invested += r.amount_usd
    if (p.quantity !== null && r.quantity !== null) p.quantity += r.quantity
    p.orders += 1
    map.set(key, p)
  }
  return [...map.values()].sort((a, b) => b.invested - a.invested || a.label.localeCompare(b.label))
}

export const shares = new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 })
