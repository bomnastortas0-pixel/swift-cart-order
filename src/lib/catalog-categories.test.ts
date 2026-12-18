import { describe, expect, it } from "vitest";
import { CATEGORIES } from "./menu";
import { siteContentId } from "./site-content";

describe("categorias do catálogo", () => {
  it("oferece sobremesas no catálogo compartilhado com o administrador", () => {
    expect(CATEGORIES.find((category) => category.id === "sobremesas")?.name).toBe("Sobremesas");
  });

  it("preserva os identificadores dos textos existentes ao adicionar uma categoria", () => {
    expect(siteContentId("home.hero.badge")).toBe("f0000000-0000-4000-8000-000000000001");
    expect(siteContentId("info.heading")).toBe("f0000000-0000-4000-8000-000000000030");
    expect(siteContentId("builder.image")).toBe("f0000000-0000-4000-8000-000000000040");
  });
});