import { describe, expect, it } from "vitest";
import { getEmployeeNextProductionStatus, getProductionQueue } from "./production";

describe("getProductionQueue", () => {
  const orders = [
    {
      id: "late",
      status: "confirmado",
      pickup_location: "Bistrô",
      desired_date: "2026-12-10",
      desired_time: "12:00",
    },
    {
      id: "ready",
      status: "pronto para retirada",
      pickup_location: "Padaria",
      desired_date: "2026-12-09",
      desired_time: "10:00",
    },
    {
      id: "early",
      status: "em produção",
      pickup_location: "Bistrô",
      desired_date: "2026-12-09",
      desired_time: "09:00",
    },
    {
      id: "awaiting",
      status: "aguardando pagamento",
      pickup_location: "Bistrô",
      desired_date: "2026-12-08",
      desired_time: "10:00",
    },
    {
      id: "undated",
      status: "confirmado",
      pickup_location: "Bistrô",
      desired_date: null,
      desired_time: null,
    },
  ];

  it("includes only confirmed production-stage orders and sorts by pickup schedule", () => {
    expect(getProductionQueue(orders).map((order) => order.id)).toEqual([
      "early",
      "ready",
      "late",
      "undated",
    ]);
  });

  it("filters to the selected unit", () => {
    expect(getProductionQueue(orders, "Bistrô").map((order) => order.id)).toEqual([
      "early",
      "late",
      "undated",
    ]);
  });

  it("does not mutate the input array", () => {
    const snapshot = orders.map((order) => order.id);
    getProductionQueue(orders);
    expect(orders.map((order) => order.id)).toEqual(snapshot);
  });
});

describe("getEmployeeNextProductionStatus", () => {
  it("allows only the next operational step", () => {
    expect(getEmployeeNextProductionStatus("confirmado")).toBe("em produção");
    expect(getEmployeeNextProductionStatus("em produção")).toBe("pronto para retirada");
    expect(getEmployeeNextProductionStatus("pronto para retirada")).toBe("retirado/concluído");
  });

  it("does not allow employees to reopen or alter earlier steps", () => {
    expect(getEmployeeNextProductionStatus("aguardando pagamento")).toBeNull();
    expect(getEmployeeNextProductionStatus("retirado/concluído")).toBeNull();
    expect(getEmployeeNextProductionStatus("cancelado")).toBeNull();
  });
});
