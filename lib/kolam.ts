/**
 * Sikku kolam generator.
 *
 * Dots (pulli) sit on a diamond grid. Each edge between two neighbouring dots
 * is either open (the line crosses through it) or closed (the line turns back
 * around the dot). Following the line until it returns to its start gives one
 * closed loop. Edges are chosen per symmetry orbit, so every result has the
 * mirror and rotational symmetry of a hand-drawn kolam.
 */

type Point = [number, number]

export type Kolam = {
  size: number
  dots: Point[]
  loops: string[]
}

const CELL = 40
// Clockwise from the top: north, east, south, west.
const SIDES: Point[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
// Where the line passes when it wraps around a closed side.
const WRAP = 0.36
const HANDLE = 0.2

function random(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function build(seed: number, reach: number) {
  const inside = (x: number, y: number) => Math.abs(x) + Math.abs(y) <= reach
  const dots: Point[] = []
  for (let y = -reach; y <= reach; y++) {
    for (let x = -reach; x <= reach; x++) {
      if (inside(x, y)) dots.push([x, y])
    }
  }

  const next = random(seed)
  const orbits = new Map<string, boolean>()
  const isOpen = (x: number, y: number, side: number) => {
    const [dx, dy] = SIDES[side]
    if (!inside(x + dx, y + dy)) return false
    const a = Math.abs(2 * x + dx)
    const b = Math.abs(2 * y + dy)
    const key = `${Math.min(a, b)},${Math.max(a, b)}`
    if (!orbits.has(key)) orbits.set(key, next() < 0.7)
    return orbits.get(key)!
  }

  const open = new Map<string, boolean[]>()
  for (const [x, y] of dots) {
    open.set(
      `${x},${y}`,
      SIDES.map((_, side) => isOpen(x, y, side))
    )
  }
  return { dots, open }
}

function isConnected({ dots, open }: ReturnType<typeof build>) {
  const seen = new Set(["0,0"])
  const queue: Point[] = [[0, 0]]
  while (queue.length) {
    const [x, y] = queue.pop()!
    open.get(`${x},${y}`)!.forEach((isOpen, side) => {
      const to: Point = [x + SIDES[side][0], y + SIDES[side][1]]
      if (isOpen && !seen.has(`${to}`)) {
        seen.add(`${to}`)
        queue.push(to)
      }
    })
  }
  return seen.size === dots.length
}

export function createKolam(seed: number, reach = 4): Kolam {
  let grid = build(seed, reach)
  for (let i = 1; !isConnected(grid) && i < 500; i++) {
    grid = build(seed + i * 7919, reach)
  }

  const { dots, open } = grid
  const size = (2 * reach + 2) * CELL
  const at = (x: number, y: number) =>
    `${((x + reach + 1) * CELL).toFixed(1)} ${((y + reach + 1) * CELL).toFixed(1)}`

  const visited = new Set<string>()
  const loops: string[] = []

  for (const [startX, startY] of dots) {
    for (let startSide = 0; startSide < 4; startSide++) {
      for (const startTurn of [1, -1]) {
        let [x, y, side, turn] = [startX, startY, startSide, startTurn]
        if (!open.get(`${x},${y}`)![side]) continue
        if (visited.has(`${x},${y},${side},${turn}`)) continue

        let path = `M${at(x + SIDES[side][0] / 2, y + SIDES[side][1] / 2)}`

        while (!visited.has(`${x},${y},${side},${turn}`)) {
          visited.add(`${x},${y},${side},${turn}`)
          const sides = open.get(`${x},${y}`)!

          // Points the line passes through, with its direction at each.
          const stops: { p: Point; d: Point; r: number }[] = []
          const tangent = (s: number): Point => {
            const [nx, ny] = SIDES[s]
            return [-ny * turn, nx * turn]
          }
          const diagonal = (s: number, sign: number): Point => {
            const [nx, ny] = SIDES[s]
            const [tx, ty] = tangent(s)
            return [
              (tx + sign * nx) * Math.SQRT1_2,
              (ty + sign * ny) * Math.SQRT1_2,
            ]
          }
          stops.push({
            p: [SIDES[side][0] / 2, SIDES[side][1] / 2],
            d: diagonal(side, -1),
            r: HANDLE,
          })
          let s = side
          do {
            s = (s + turn + 4) % 4
            if (!sides[s]) {
              stops.push({
                p: [SIDES[s][0] * WRAP, SIDES[s][1] * WRAP],
                d: tangent(s),
                r: HANDLE,
              })
            }
          } while (!sides[s])
          stops.push({
            p: [SIDES[s][0] / 2, SIDES[s][1] / 2],
            d: diagonal(s, 1),
            r: HANDLE,
          })

          for (let i = 1; i < stops.length; i++) {
            const a = stops[i - 1]
            const b = stops[i]
            path += `C${at(x + a.p[0] + a.d[0] * a.r, y + a.p[1] + a.d[1] * a.r)} ${at(
              x + b.p[0] - b.d[0] * b.r,
              y + b.p[1] - b.d[1] * b.r
            )} ${at(x + b.p[0], y + b.p[1])}`
          }

          // The same stretch walked backwards is already drawn.
          visited.add(`${x},${y},${s},${-turn}`)
          x += SIDES[s][0]
          y += SIDES[s][1]
          side = (s + 2) % 4
          turn = -turn
        }
        loops.push(path + "Z")
      }
    }
  }

  return {
    size,
    dots: dots.map(([x, y]) => [(x + reach + 1) * CELL, (y + reach + 1) * CELL]),
    loops,
  }
}
