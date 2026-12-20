import { type RangeId, ranges } from "@/lib/dashboard"
import { cn } from "@/lib/utils"

export function RangeNav({ range }: { range: RangeId }) {
  return (
    <nav aria-label="Time range">
      <div className="inline-flex flex-wrap rounded-lg bg-background p-1 ring-1 ring-foreground/10">
        {ranges.map((r) => (
          <a
            key={r.id}
            href={`?range=${r.id}`}
            aria-current={r.id === range ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
              r.id === range && "bg-muted font-medium text-foreground",
            )}
          >
            {r.label}
          </a>
        ))}
      </div>
    </nav>
  )
}
