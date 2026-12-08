import { describe, expect, it } from "vitest";
import { inventoryDelta, isLowInventory } from "./inventory";

describe("isLowInventory", () => {
  it("alerts when the balance reaches or falls below the unit threshold", () => {
    expect(isLowInventory({ quantity: 2, minimum_quantity: 2 })).toBe(true);
    expect(isLowInventory({ quantity: -1, minimum_quantity: 2 })).toBe(true);
    expect(isLowInventory({ quantity: 3, minimum_quantity: 2 })).toBe(false);
  });
});

describe("inventoryDelta", () => {
  it("applies direction to entry and exit movements", () => {
    expect(inventoryDelta("entry", 2.5)).toBe(2.5);
    expect(inventoryDelta("exit", 2.5)).toBe(-2.5);
  });

  it("rejects zero, negative and non-finite quantities", () => {
    expect(inventoryDelta("entry", 0)).toBeNull();
    expect(inventoryDelta("exit", -1)).toBeNull();
    expect(inventoryDelta("entry", Number.NaN)).toBeNull();
  });
});
