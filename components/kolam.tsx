"use client"

import { useMemo, useState } from "react"
import { RefreshCwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { createKolam } from "@/lib/kolam"

export function Kolam({ initialSeed }: { initialSeed: number }) {
  const [seed, setSeed] = useState(initialSeed)
  const { size, dots, loops } = useMemo(() => createKolam(seed), [seed])

  return (
    <figure className="flex flex-col items-center gap-5">
      <svg
        key={seed}
        viewBox={`20 20 ${size - 40} ${size - 40}`}
        role="img"
        aria-label="A symmetrical kolam: one looping white line drawn around a diamond of dots"
        className="w-full max-w-[34rem]"
      >
        {dots.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={3} className="fill-kumkum" />
        ))}
        {loops.map((d, i) => (
          <path
            key={i}
            d={d}
            pathLength={1}
            className="kolam-line"
            style={{ animationDelay: `${Math.min(i * 120, 900)}ms` }}
          />
        ))}
      </svg>
      <figcaption className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-floor-muted">
        A kolam, the line drawing made on doorsteps across Tamil Nadu.
        <Button
          variant="outline"
          size="sm"
          className="border-floor-foreground/30 bg-transparent text-floor-foreground hover:bg-floor-foreground/10 hover:text-floor-foreground dark:border-floor-foreground/30 dark:bg-transparent dark:hover:bg-floor-foreground/10"
          onClick={() => setSeed(Math.floor(Math.random() * 2 ** 31))}
        >
          <RefreshCwIcon data-icon="inline-start" />
          Draw another
        </Button>
      </figcaption>
    </figure>
  )
}
