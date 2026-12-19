import { describe, expect, it } from "vitest";
import { KIT_FESTA_RECHEIOS } from "./menu";
import { toProduct, type DbProduct } from "./products";

function makeProduct(overrides: Partial<DbProduct> = {}): DbProduct {
  return {
    id: "product-id",
    slug: "kit-0",
    category: "kits",
    name: "Kit Festa 0",
    description: "Kit para comemorações.",
    image_url: null,
    lead_days: 3,
    variants: [{ id: "kit", label: "Kit completo", cash: 80, card: 80 }],
    flavors: null,
    builder: null,
    items: ["1 torta pequena"],
    sort: 0,
    active: true,
    ...overrides,
  };
}

describe("recheios dos Kits Festa", () => {
  it("inclui os recheios e as descrições fornecidos para kits que levam torta", () => {
    const product = toProduct(makeProduct());

    expect(product.flavors?.options).toEqual(KIT_FESTA_RECHEIOS.map(({ name }) => name));
    expect(product.flavors?.descriptions).toEqual(
      Object.fromEntries(KIT_FESTA_RECHEIOS.map(({ name, desc }) => [name, desc])),
    );
    expect(product.flavors?.max).toBe(2);
    expect(product.flavors?.label).toBe("Escolha até 2 recheios");
  });

  it("não oferece recheios de torta no Kit Coffee Break", () => {
    const product = toProduct(
      makeProduct({ slug: "kit-coffee", name: "Kit Coffee Break", items: ["100 italianinhos"] }),
    );

    expect(product.flavors).toBeUndefined();
  });

  it("usa os recheios padrão mesmo que a configuração salva esteja vazia", () => {
    const product = toProduct(
      makeProduct({ flavors: { options: [], max: 4, label: "Escolha até 4 sabores" } }),
    );

    expect(product.flavors?.options).toEqual(KIT_FESTA_RECHEIOS.map(({ name }) => name));
    expect(product.flavors?.max).toBe(2);
  });

  it("completa os recheios padrão quando a configuração salva está incompleta", () => {
    const product = toProduct(
      makeProduct({
        flavors: { options: ["Brigadeiro", "Sabor especial"], max: 2, label: "Escolha 2 recheios" },
      }),
    );

    expect(product.flavors?.options).toEqual([
      ...KIT_FESTA_RECHEIOS.map(({ name }) => name),
      "Sabor especial",
    ]);
  });
});
