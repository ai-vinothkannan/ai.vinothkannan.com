// Types and totals for credit card purchases, parsed from the banks'
// transaction emails by the daily sync task. Purchases can be in any currency,
// so amounts are only ever added up within one currency.

import type { createClient } from "@/lib/supabase/server"

export type CardTransaction = {
  id: number
  issuer: string
  card_name: string
  card_last4: string | null
  merchant: string
  amount: number
  currency: string
  /** The purchase's calendar day in India time. */
  transacted_on: string
  /** Null when the bank's email gives only a date. */
  transacted_at: string | null
}

const columns = "id, issuer, card_name, card_last4, merchant, amount, currency, transacted_on, transacted_at"

/** Supabase returns at most this many rows per request. */
const pageSize = 1000

/** Every purchase from `start` (null for all time) to `end`, newest first. */
export async function fetchTransactions(
  supabase: Awaited<ReturnType<typeof createClient>>,
  { start, end }: { start: string | null; end: string },
): Promise<{ rows: CardTransaction[]; error: boolean }> {
  const rows: CardTransaction[] = []
  for (let from = 0; ; from += pageSize) {
    let query = supabase
      .from("card_transactions")
      .select(columns)
      .lte("transacted_on", end)
      .order("transacted_on", { ascending: false })
      .order("transacted_at", { ascending: false, nullsFirst: false })
      .order("id", { ascending: false })
      .range(from, from + pageSize - 1)
    if (start) query = query.gte("transacted_on", start)
    const { data, error } = await query
    // Part of the purchases would give wrong totals, so show none.
    if (error) return { rows: [], error: true }
    rows.push(...data.map((r) => ({ ...r, amount: Number(r.amount), currency: r.currency.trim().toUpperCase() })))
    if (data.length < pageSize) return { rows, error: false }
  }
}

/** An amount in its own currency, such as ₹1,845.00 or $12.50. */
export function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { style: "currency", currency }).format(amount)
  } catch {
    // Not a currency code that Intl accepts.
    return `${currency} ${amount.toFixed(2)}`
  }
}

/** Rupees first, then the other currencies by code. */
function compareCurrency(a: string, b: string) {
  if (a === b) return 0
  if (a === "INR") return -1
  if (b === "INR") return 1
  return a.localeCompare(b)
}

export function byCurrency(rows: CardTransaction[]) {
  const map = new Map<string, { currency: string; total: number; rows: CardTransaction[] }>()
  for (const r of rows) {
    const c = map.get(r.currency) ?? { currency: r.currency, total: 0, rows: [] }
    c.total += r.amount
    c.rows.push(r)
    map.set(r.currency, c)
  }
  return [...map.values()].sort((a, b) => compareCurrency(a.currency, b.currency))
}

export type SpendingGroup = { key: string; label: string; currency: string; total: number; count: number }

/** Totals per label and currency, largest first. Labels that differ only in case count as one. */
export function groupSpending(rows: CardTransaction[], label: (row: CardTransaction) => string): SpendingGroup[] {
  const map = new Map<string, SpendingGroup>()
  for (const r of rows) {
    const name = label(r)
    const key = `${r.currency}:${name.toLowerCase()}`
    const g = map.get(key) ?? { key, label: name, currency: r.currency, total: 0, count: 0 }
    g.total += r.amount
    g.count += 1
    map.set(key, g)
  }
  return [...map.values()].sort(
    (a, b) => compareCurrency(a.currency, b.currency) || b.total - a.total || a.label.localeCompare(b.label),
  )
}

export function cardLabel(row: Pick<CardTransaction, "card_name" | "card_last4">) {
  return row.card_last4 ? `${row.card_name} ··${row.card_last4}` : row.card_name
}
