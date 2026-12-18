import { describe, it, expect } from "vitest"
import { parseSport, sportFromCookieString, padelLevelsFit, padelLevelLabel } from "./sport"

describe("parseSport", () => {
  it("reads padel and falls back to beach", () => {
    expect(parseSport("PADEL")).toBe("PADEL")
    expect(parseSport("BEACH")).toBe("BEACH")
    expect(parseSport("tennis")).toBe("BEACH")
    expect(parseSport(null)).toBe("BEACH")
  })
})

describe("sportFromCookieString", () => {
  it("finds the sport cookie among others", () => {
    expect(sportFromCookieString("a=1; sander_sport=PADEL; b=2")).toBe("PADEL")
  })
  it("is beach with no cookie", () => {
    expect(sportFromCookieString("a=1")).toBe("BEACH")
    expect(sportFromCookieString("")).toBe("BEACH")
  })
})

describe("padelLevelsFit", () => {
  it("fits levels at most one step apart", () => {
    expect(padelLevelsFit("PRINCIPIANTE", "INTERMEDIO")).toBe(true)
    expect(padelLevelsFit("AVANZATO", "AVANZATO")).toBe(true)
    expect(padelLevelsFit("PRINCIPIANTE", "AVANZATO")).toBe(false)
    expect(padelLevelsFit("AGONISTA", "INTERMEDIO")).toBe(false)
  })
  it("an unknown level fits everyone", () => {
    expect(padelLevelsFit(null, "AGONISTA")).toBe(true)
    expect(padelLevelsFit("PRINCIPIANTE", undefined)).toBe(true)
  })
})

describe("padelLevelLabel", () => {
  it("labels known keys only", () => {
    expect(padelLevelLabel("INTERMEDIO")).toBe("Intermedio")
    expect(padelLevelLabel("x")).toBeNull()
  })
})
