import { describe, expect, it } from "vitest";
import { isProductAvailable, saoPauloToday } from "./product-availability";

describe("product availability schedule", () => {
  it("uses the São Paulo calendar date", () => {
    expect(saoPauloToday(new Date("2026-12-19T02:30:00.000Z"))).toBe("2026-12-18");
  });

  it("keeps an item available until the configured removal date", () => {
    expect(isProductAvailable({ active: true, available_until: "2026-12-19" }, "2026-12-18")).toBe(true);
    expect(isProductAvailable({ active: true, available_until: "2026-12-19" }, "2026-12-19")).toBe(false);
  });

  it("respects manual hiding and products without an end date", () => {
    expect(isProductAvailable({ active: false, available_until: null }, "2026-12-18")).toBe(false);
    expect(isProductAvailable({ active: true, available_until: null }, "2026-12-18")).toBe(true);
  });
});
