import { describe, expect, it } from "vitest";
import {
  BEVERAGE_OPTIONS,
  getBeverageBottleCount,
  getBeverageSurcharge,
  getBeverageSurchargePerKit,
} from "./beverages";

describe("adicionais de refrigerante dos kits", () => {
  it("usa as cinco marcas e os preços por garrafa informados", () => {
    expect(BEVERAGE_OPTIONS).toEqual([
      { name: "Sukita", pricePerBottle: 0 },
      { name: "Coca-Cola", pricePerBottle: 7 },
      { name: "Mineirinho", pricePerBottle: 5 },
      { name: "Guaraná Antarctica", pricePerBottle: 5 },
      { name: "Pepsi", pricePerBottle: 5 },
    ]);
  });

  it("considera a quantidade de garrafas incluídas em cada kit que as oferece", () => {
    expect(getBeverageBottleCount("kit-0")).toBe(1);
    expect(getBeverageBottleCount("kit-1")).toBe(2);
    expect(getBeverageBottleCount("kit-2")).toBe(4);
    expect(getBeverageBottleCount("kit-escola")).toBe(1);
    expect(getBeverageBottleCount("kit-basico")).toBe(0);
    expect(getBeverageBottleCount("kit-coffee")).toBe(0);
  });

  it("calcula o adicional por garrafa incluída e pela quantidade de kits", () => {
    expect(getBeverageSurchargePerKit("kit-0", "Coca-Cola")).toBe(7);
    expect(getBeverageSurchargePerKit("kit-1", "Mineirinho")).toBe(10);
    expect(getBeverageSurchargePerKit("kit-2", "Coca-Cola")).toBe(28);
    expect(getBeverageSurchargePerKit("kit-2", "Sukita")).toBe(0);
    expect(getBeverageSurcharge("kit-2", "Coca-Cola", 2)).toBe(56);
  });
});
