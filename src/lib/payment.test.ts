import { describe, it, expect } from "vitest";
import { priceFor } from "./payment";

const item = { cash: 15, card: 17 };
describe("priceFor", () => {
  it("pix usa preço à vista", () => expect(priceFor("pix", item)).toBe(15));
  it("dinheiro usa preço à vista", () => expect(priceFor("dinheiro", item)).toBe(15));
  it("débito usa preço de cartão", () => expect(priceFor("debito", item)).toBe(17));
});
