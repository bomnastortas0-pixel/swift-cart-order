import { describe, it, expect } from "vitest";
import { paymentSummary, priceFor } from "./payment";

const item = { cash: 15, card: 17 };
describe("priceFor", () => {
  it("pix usa preço à vista", () => expect(priceFor("pix", item)).toBe(15));
  it("dinheiro usa preço à vista", () => expect(priceFor("dinheiro", item)).toBe(15));
  it("débito usa preço de cartão", () => expect(priceFor("debito", item)).toBe(17));
});

describe("paymentSummary", () => {
  it("soma recebimentos parciais em centavos e calcula o saldo", () => {
    expect(paymentSummary("100.00", [{ amount: "25.10" }, { amount: 30.25 }])).toEqual({ received: 55.35, balance: 44.65 });
  });

  it("não apresenta saldo negativo quando o total já foi recebido", () => {
    expect(paymentSummary(50, [{ amount: 25 }, { amount: 25 }])).toEqual({ received: 50, balance: 0 });
  });
});
