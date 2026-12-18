import { ImageResponse } from "next/og"

import { createKolam } from "@/lib/kolam"
import { site } from "@/lib/site"

export const alt = `${site.name}: ${site.description}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function Image() {
  const kolam = createKolam(7)

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 60px 0 80px",
          background: "#0b3b32",
          color: "#f4faf7",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 540 }}>
          <div style={{ fontSize: 104, lineHeight: 1 }}>Vinoth</div>
          <div style={{ fontSize: 104, lineHeight: 1 }}>Kannan</div>
          <div style={{ fontSize: 32, marginTop: 32, color: "#b5d3c8" }}>
            {site.description}
          </div>
        </div>
        <svg width="500" height="500" viewBox={`0 0 ${kolam.size} ${kolam.size}`}>
          {kolam.dots.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={3} fill="#f27a92" />
          ))}
          {kolam.loops.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#f4faf7" strokeWidth={3.5} />
          ))}
        </svg>
      </div>
    ),
    size
  )
}
