export type Payment = "pix" | "dinheiro" | "debito";

export const PAYMENTS: { id: Payment; label: string }[] = [
  { id: "pix", label: "Pix" },
  { id: "dinheiro", label: "Dinheiro" },
  { id: "debito", label: "Cartão de débito" },
];

export const paymentLabel = (p: Payment) => PAYMENTS.find((x) => x.id === p)!.label;

/** Pix e dinheiro usam o preço à vista; débito usa o preço de cartão. */
export const priceFor = (p: Payment, item: { cash: number; card: number }) =>
  p === "debito" ? item.card : item.cash;
