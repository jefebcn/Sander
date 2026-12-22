export type NavDirection = "forward" | "back" | "tab"

/** Top-level areas: moving between them is a "tab switch", not a drill-down. */
const AREA_ROOTS = ["/", "/sessions", "/tournaments", "/tournaments/fipav", "/trova", "/scopri", "/players", "/settimana", "/stagione", "/bagni", "/fipav", "/profile"]

function depth(path: string) {
  return path.split("/").filter(Boolean).length
}

/** Which way the page change should move, from the two paths alone. */
export function directionFor(from: string, to: string): NavDirection {
  if (from === to) return "tab"
  if (AREA_ROOTS.includes(from) && AREA_ROOTS.includes(to)) return "tab"
  if (depth(to) > depth(from)) return "forward"
  if (depth(to) < depth(from)) return "back"
  return "tab"
}
