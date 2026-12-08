import { describe, expect, it } from "vitest";
import { buildMessage } from "./whatsapp";

const message = buildMessage({
  items: [{ key: "item-1", productId: "p1", name: "Torta", details: ["Média"], cash: 55, card: 55, qty: 1, leadDays: 2 }],
  payment: "cash",
  name: "Maria Silva",
  landline: "(21) 3021-0000",
  phone: "(21) 99999-0000",
  location: "Bistrô – Itaúna",
  date: "2026-12-10",
  time: "10:00",
  total: 55,
});

describe("buildMessage", () => {
  it("inclui telefone fixo e celular/WhatsApp em campos distintos", () => {
    expect(message).toContain("☎️ Telefone fixo: (21) 3021-0000");
    expect(message).toContain("📱 Celular / WhatsApp: (21) 99999-0000");
  });
});
