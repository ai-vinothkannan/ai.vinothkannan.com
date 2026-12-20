// Types and totals for the credit card payments dashboard.
// Due dates repeat monthly on the same day of the month, in India time.

export type CardPayment = {
  id: number
  card_name: string
  issuer: string | null
  amount: number
  currency: string
  paid_on: string
  due_date: string | null
}

export const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 })

/** The same day of the month, `months` later; the 31st becomes the month's last day. */
function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split("-").map(Number)
  const first = new Date(Date.UTC(y, m - 1 + months, 1))
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  first.setUTCDate(Math.min(d, lastDay))
  return first.toISOString().slice(0, 10)
}

export type Card = {
  name: string
  issuer: string | null
  total: number
  count: number
  lastPaidOn: string
  lastAmount: number
  /** The next due date after the last paid cycle, or null if no due date was recorded. */
  nextDue: string | null
}

/**
 * One entry per card, with the next due date worked out from the latest
 * payment's due date. A paid cycle moves the next due date a month on; a due
 * date that has passed without a recorded payment stays, so it shows as overdue.
 */
export function byCard(rows: CardPayment[]): Card[] {
  const map = new Map<string, Card & { lastDue: string | null }>()
  for (const row of [...rows].sort((a, b) => a.paid_on.localeCompare(b.paid_on))) {
    const c = map.get(row.card_name) ?? {
      name: row.card_name,
      issuer: row.issuer,
      total: 0,
      count: 0,
      lastPaidOn: row.paid_on,
      lastAmount: row.amount,
      nextDue: null,
      lastDue: null,
    }
    c.total += row.amount
    c.count += 1
    c.lastPaidOn = row.paid_on
    c.lastAmount = row.amount
    if (row.due_date && (!c.lastDue || row.due_date > c.lastDue)) c.lastDue = row.due_date
    map.set(row.card_name, c)
  }
  return [...map.values()]
    .map(({ lastDue, ...c }) => ({ ...c, nextDue: lastDue ? addMonths(lastDue, 1) : null }))
    .sort((a, b) => (a.nextDue ?? "9999").localeCompare(b.nextDue ?? "9999") || a.name.localeCompare(b.name))
}

/** Whole days from `from` to `to`, both YYYY-MM-DD. */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
}

export function dueLabel(nextDue: string, today: string) {
  const days = daysBetween(today, nextDue)
  if (days < 0) return `${-days} ${days === -1 ? "day" : "days"} overdue`
  if (days === 0) return "Due today"
  if (days === 1) return "Due tomorrow"
  return `In ${days} days`
}
