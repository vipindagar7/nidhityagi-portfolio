/**
 * The canteen problem, solved by the corner method.
 *
 *   maximise    30x + 20y
 *   subject to  2x + y <= stove,  x + y <= helper,  x <= fryer,  x, y >= 0
 *
 * x is plates of samosa and y is cups of chai.
 */

export const PRICE = { samosa: 30, chai: 20 }

export type Limits = { stove: number; helper: number; fryer: number }
export type Corner = { x: number; y: number }

type HalfPlane = [a: number, b: number, c: number]

/** Corners of the feasible region, in order around it. */
export function cornersOf({ stove, helper, fryer }: Limits): Corner[] {
  const planes: HalfPlane[] = [
    [2, 1, stove],
    [1, 1, helper],
    [1, 0, fryer],
  ]
  // start with a box that is larger than any region, then cut along each limit
  let shape: Corner[] = [
    { x: 0, y: 0 },
    { x: 1000, y: 0 },
    { x: 1000, y: 1000 },
    { x: 0, y: 1000 },
  ]
  for (const [a, b, c] of planes) {
    const next: Corner[] = []
    shape.forEach((p, i) => {
      const q = shape[(i + 1) % shape.length]
      const dp = a * p.x + b * p.y - c
      const dq = a * q.x + b * q.y - c
      if (dp <= 1e-9) next.push(p)
      if ((dp < -1e-9 && dq > 1e-9) || (dp > 1e-9 && dq < -1e-9)) {
        const t = dp / (dp - dq)
        next.push({ x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) })
      }
    })
    shape = next
  }
  return shape
    .map((p) => ({ x: Math.round(p.x * 1e6) / 1e6, y: Math.round(p.y * 1e6) / 1e6 }))
    .filter((p, i, all) => all.findIndex((q) => q.x === p.x && q.y === p.y) === i)
}

/** The corner with the largest profit. ties is true when a whole edge shares it. */
export function best(corners: Corner[]) {
  const scored = corners.map((c) => ({ ...c, profit: PRICE.samosa * c.x + PRICE.chai * c.y }))
  const profit = Math.max(...scored.map((c) => c.profit))
  const winners = scored.filter((c) => Math.abs(c.profit - profit) < 1e-6)
  return { ...winners[0], ties: winners.length > 1 }
}
