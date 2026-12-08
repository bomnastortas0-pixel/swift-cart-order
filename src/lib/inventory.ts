export type InventoryBalance = {
  item_id: string;
  unit_id: "bistro" | "padaria";
  quantity: number;
  minimum_quantity: number;
};

export type InventoryMovementType = "entry" | "exit";

export function isLowInventory(
  balance: Pick<InventoryBalance, "quantity" | "minimum_quantity">,
): boolean {
  return balance.quantity <= balance.minimum_quantity;
}

export function inventoryDelta(type: InventoryMovementType, quantity: number): number | null {
  if (!Number.isFinite(quantity) || quantity <= 0) return null;
  return type === "entry" ? quantity : -quantity;
}
