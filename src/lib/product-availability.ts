export type ScheduledProduct = {
  active: boolean;
  available_until?: string | null;
};

export function saoPauloToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

/** available_until is the first day the product must no longer appear to customers. */
export function isProductAvailable(product: ScheduledProduct, today = saoPauloToday()): boolean {
  return product.active && (!product.available_until || product.available_until > today);
}
