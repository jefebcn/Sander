import { describe, expect, it } from "vitest"
import { directionFor } from "./navDirection"

describe("directionFor", () => {
  it("cross-fades between areas and sibling tabs", () => {
    expect(directionFor("/", "/sessions")).toBe("tab")
    expect(directionFor("/players", "/settimana")).toBe("tab")
    expect(directionFor("/sessions", "/scopri")).toBe("tab")
    // The FIPAV calendar is the Tornei tab, one segment deeper than Partite.
    expect(directionFor("/sessions", "/tournaments/fipav")).toBe("tab")
  })
  it("slides forward into a detail and back out of it", () => {
    expect(directionFor("/sessions", "/sessions/abc")).toBe("forward")
    expect(directionFor("/", "/players/abc")).toBe("forward")
    expect(directionFor("/sessions/abc", "/sessions")).toBe("back")
    expect(directionFor("/players/abc", "/")).toBe("back")
  })
  it("cross-fades between two details", () => {
    expect(directionFor("/players/a", "/players/b")).toBe("tab")
  })
})
