import { describe, it, expect } from "vitest"
import { getInitials } from "./utils"

describe("getInitials", () => {
  it("uses name first and last word", () => {
    expect(getInitials({ name: "John Froe" })).toBe("JF")
  })

  it("handles single-word name", () => {
    expect(getInitials({ name: "john" })).toBe("J")
  })

  it("derives from email with dot segments", () => {
    expect(getInitials({ email: "john.froe@example.com" })).toBe("JF")
  })

  it("special-cases initial + lastname pattern like j.jfroe", () => {
    expect(getInitials({ email: "j.jfroe@example.com" })).toBe("JF")
  })

  it("derives from single-segment email", () => {
    expect(getInitials({ email: "john@example.com" })).toBe("JO")
  })

  it("handles underscore and dash separators", () => {
    expect(getInitials({ email: "j_froe@example.com" })).toBe("JF")
    expect(getInitials({ email: "john-froe@example.com" })).toBe("JF")
  })
})
