"use client"

import { useState } from "react"

import type { Bucket } from "@/lib/dashboard"
import { cn } from "@/lib/utils"

/** Amounts in the tooltip. Rupees are whole, since paise only add clutter here. */
function moneyFormat(currency: string) {
  return currency === "INR"
    ? new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 })
    : currencyFormat(currency)
}

/** Axis labels: ₹1.5L, ₹40K and so on, so they fit beside the chart. */
function axisFormat(currency: string) {
  return currency === "USD" ? currencyFormat(currency) : currencyFormat(currency, "compact")
}

function currencyFormat(currency: string, notation?: "compact") {
  const locale = currency === "INR" ? "en-IN" : "en-US"
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency, notation })
  } catch {
    // Not a currency code that Intl accepts: show plain numbers.
    return new Intl.NumberFormat(locale, { notation, maximumFractionDigits: 2 })
  }
}

/** A round axis maximum with about four gridlines. */
function niceScale(max: number) {
  if (max <= 0) return { top: 1, step: 0.25 }
  const raw = max / 4
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? 10 * power
  return { top: Math.ceil(max / step) * step, step }
}

export function BarChart({
  buckets,
  unit,
  currency,
  noun,
  caption,
  barClassName = "bg-dividend",
}: {
  buckets: Bucket[]
  unit: "day" | "month"
  /** A currency code, such as INR. */
  currency: string
  /** What one entry is called, singular and plural, such as ["payout", "payouts"]. */
  noun: [string, string]
  caption: string
  barClassName?: string
}) {
  const money = moneyFormat(currency)
  const axis = axisFormat(currency)
  const count = (n: number) => `${n} ${n === 1 ? noun[0] : noun[1]}`
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(0, ...buckets.map((b) => b.total))
  const { top, step } = niceScale(max)
  const ticks: number[] = []
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(v)

  // Leave room between axis labels: about eight across the chart.
  const labelEvery = Math.max(1, Math.ceil(buckets.length / 8))
  const current = active === null ? null : buckets[active]

  return (
    <figure className="w-full">
      <div className="flex gap-2">
        {/* y axis */}
        <div className="relative h-64 w-12 shrink-0 text-right text-xs text-muted-foreground tabular-nums sm:h-72">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0"
              style={{ bottom: `${(t / top) * 100}%`, transform: "translateY(50%)" }}
            >
              {axis.format(t)}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-64 sm:h-72" onMouseLeave={() => setActive(null)}>
            {/* gridlines */}
            {ticks.map((t) => (
              <div
                key={t}
                aria-hidden
                className={cn("absolute inset-x-0 border-t", t === 0 ? "border-foreground/25" : "border-border")}
                style={{ bottom: `${(t / top) * 100}%` }}
              />
            ))}

            {/* bars */}
            <div className="absolute inset-0 flex items-end gap-[2px]">
              {buckets.map((b, i) => (
                <button
                  key={b.key}
                  type="button"
                  aria-label={`${b.detail}: ${money.format(b.total)} from ${count(b.count)}`}
                  className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "block w-full max-w-10 rounded-t-[4px] transition-opacity",
                      barClassName,
                      active !== null && active !== i && "opacity-45",
                      "group-focus-visible:ring-3 group-focus-visible:ring-ring/50",
                    )}
                    style={{ height: b.total > 0 ? `max(2px, ${(b.total / top) * 100}%)` : 0 }}
                  />
                </button>
              ))}
            </div>

            {/* tooltip */}
            {current && active !== null && (
              <div
                role="status"
                className="pointer-events-none absolute top-0 z-10 w-max max-w-48 -translate-x-1/2 rounded-lg bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md ring-1 ring-foreground/10"
                style={{
                  left: `clamp(4rem, ${((active + 0.5) / buckets.length) * 100}%, calc(100% - 4rem))`,
                }}
              >
                <div className="text-muted-foreground">{current.detail}</div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums">{money.format(current.total)}</div>
                <div className="text-muted-foreground">{count(current.count)}</div>
              </div>
            )}
          </div>

          {/* x axis */}
          <div aria-hidden className="mt-2 flex gap-[2px] text-xs text-muted-foreground">
            {buckets.map((b, i) => (
              <span
                key={b.key}
                className={cn(
                  "min-w-0 flex-1 overflow-visible text-center whitespace-nowrap",
                  // On phones, keep every other label so they don't touch.
                  (i / labelEvery) % 2 === 1 && "max-sm:invisible",
                )}
              >
                {i % labelEvery === 0 ? b.label : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="sr-only">{caption}</figcaption>
    </figure>
  )
}
