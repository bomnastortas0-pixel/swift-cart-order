export const BEVERAGE_OPTIONS = [
  { name: "Sukita", pricePerBottle: 0 },
  { name: "Coca-Cola", pricePerBottle: 7 },
  { name: "Mineirinho", pricePerBottle: 5 },
  { name: "Guaraná Antarctica", pricePerBottle: 5 },
  { name: "Pepsi", pricePerBottle: 5 },
] as const;

export type BeverageChoice = (typeof BEVERAGE_OPTIONS)[number]["name"];

const BOTTLES_PER_KIT: Record<string, number> = {
  "kit-0": 1,
  "kit-1": 2,
  "kit-2": 4,
  "kit-escola": 1,
};

export function getBeverageBottleCount(productSlug: string): number {
  return BOTTLES_PER_KIT[productSlug] ?? 0;
}

export function getBeverageSurchargePerKit(productSlug: string, choice: BeverageChoice): number {
  const bottleCount = getBeverageBottleCount(productSlug);
  const option = BEVERAGE_OPTIONS.find(({ name }) => name === choice);
  return bottleCount * (option?.pricePerBottle ?? 0);
}

export function getBeverageSurcharge(
  productSlug: string,
  choice: BeverageChoice,
  kitQuantity: number,
): number {
  return getBeverageSurchargePerKit(productSlug, choice) * kitQuantity;
}
