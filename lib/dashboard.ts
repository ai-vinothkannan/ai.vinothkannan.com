// Date ranges and grouping shared by the private dashboards.
// Dates are calendar days (YYYY-MM-DD) in India time, where Vinoth lives.

export const TIME_ZONE = "Asia/Kolkata"

export const ranges = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "month", label: "This month" },
  { id: "year", label: "This year" },
  { id: "12m", label: "Last 12 months" },
  { id: "all", label: "All time" },
] as const

export type RangeId = (typeof ranges)[number]["id"]

export const defaultRange: RangeId = "year"

export function parseRange(value: string | string[] | undefined): RangeId {
  const id = Array.isArray(value) ? value[0] : value
  return ranges.some((r) => r.id === id) ? (id as RangeId) : defaultRange
}

/** Today's date in India time, as YYYY-MM-DD. */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date())
}

export function shiftDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function shiftMonths(date: string, months: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  return d.toISOString().slice(0, 10)
}

/** First and last day of a range, inclusive. `start` is null for all time. */
export function rangeBounds(range: RangeId, end = today()) {
  switch (range) {
    case "7d":
      return { start: shiftDays(end, -6), end }
    case "30d":
      return { start: shiftDays(end, -29), end }
    case "month":
      return { start: `${end.slice(0, 7)}-01`, end }
    case "year":
      return { start: `${end.slice(0, 4)}-01-01`, end }
    case "12m":
      return { start: shiftMonths(end, -11), end }
    case "all":
      return { start: null, end }
  }
}

export type Bucket = { key: string; label: string; detail: string; total: number; count: number }

const dayLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })
const dayDetail = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})
const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" })
const monthDetail = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })

/**
 * Totals per day for short ranges and per month for long ones. Every day or
 * month in the range gets a bucket, so gaps show as empty space.
 */
export function bucketize(rows: { date: string; amount: number }[], start: string, end: string) {
  const spanDays = (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1
  const unit: "day" | "month" = spanDays <= 62 ? "day" : "month"
  const buckets = new Map<string, Bucket>()

  if (unit === "day") {
    for (let d = start; d <= end; d = shiftDays(d, 1)) {
      const date = new Date(`${d}T00:00:00Z`)
      buckets.set(d, { key: d, label: dayLabel.format(date), detail: dayDetail.format(date), total: 0, count: 0 })
    }
  } else {
    for (let m = `${start.slice(0, 7)}-01`; m <= end; m = shiftMonths(m, 1)) {
      const date = new Date(`${m}T00:00:00Z`)
      const key = m.slice(0, 7)
      buckets.set(key, {
        key,
        label: monthLabel.format(date),
        detail: monthDetail.format(date),
        total: 0,
        count: 0,
      })
    }
  }

  for (const row of rows) {
    const key = unit === "day" ? row.date : row.date.slice(0, 7)
    const bucket = buckets.get(key)
    if (!bucket) continue
    bucket.total += row.amount
    bucket.count += 1
  }

  return { unit, buckets: [...buckets.values()] }
}

export function formatDate(date: string) {
  return dayDetail.format(new Date(`${date}T00:00:00Z`)).replace(/^\w+,?\s*/, "")
}
