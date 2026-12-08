export type ProductionOrderFields = {
  status: string;
  pickup_location: string | null;
  desired_date: string | null;
  desired_time: string | null;
};

const ACTIVE_PRODUCTION_STATUSES = new Set(["confirmado", "em produção", "pronto para retirada"]);

export function getProductionQueue<T extends ProductionOrderFields>(orders: readonly T[], unit = "todas"): T[] {
  return orders
    .filter((order) => ACTIVE_PRODUCTION_STATUSES.has(order.status))
    .filter((order) => unit === "todas" || order.pickup_location === unit)
    .sort((a, b) => {
      const aSchedule = `${a.desired_date ?? "9999-12-31"} ${a.desired_time ?? "23:59"}`;
      const bSchedule = `${b.desired_date ?? "9999-12-31"} ${b.desired_time ?? "23:59"}`;
      return aSchedule.localeCompare(bSchedule);
    });
}
