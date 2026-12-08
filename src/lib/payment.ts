export type Payment = "pix" | "dinheiro" | "debito";
export type ReceiptMethod = Payment | "credito";
export type PaymentEntry = { amount: number | string };

export const RECEIPT_METHODS: { id: ReceiptMethod; label: string }[] = [
  { id: "pix", label: "Pix confirmado" },
  { id: "dinheiro", label: "Dinheiro" },
  { id: "debito", label: "Cartão de débito" },
  { id: "credito", label: "Cartão de crédito" },
];

export const PAYMENTS: { id: Payment; label: string }[] = [
  { id: "pix", label: "Pix" },
  { id: "dinheiro", label: "Dinheiro" },
  { id: "debito", label: "Cartão de débito" },
];

export const paymentLabel = (p: Payment) => PAYMENTS.find((x) => x.id === p)!.label;

/** Pix e dinheiro usam o preço à vista; débito usa o preço de cartão. */
export const priceFor = (p: Payment, item: { cash: number; card: number }) =>
  p === "debito" ? item.card : item.cash;

export function paymentSummary(total: number | string, entries: PaymentEntry[]) {
  const cents = (value: number) => Math.round((value + Number.EPSILON) * 100);
  const totalCents = cents(Number(total));
  const receivedCents = entries.reduce((sum, entry) => sum + cents(Number(entry.amount)), 0);
  return {
    received: Math.max(0, receivedCents) / 100,
    balance: Math.max(0, totalCents - receivedCents) / 100,
  };
}
