import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useTeamAccess } from "@/lib/useTeamAccess";
import { supabase } from "@/integrations/supabase/client";
import { LOCATIONS } from "@/lib/locations";
import { getEmployeeNextProductionStatus, getProductionQueue } from "@/lib/production";
import { Button } from "@/components/ui/button";
import type { Json } from "@/integrations/supabase/types";

export const Route = createFileRoute("/equipe")({
  head: () => ({
    meta: [
      { title: "Produção da equipe — Bom nas Tortas" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TeamProduction,
});

type ProductionItem = { name: string; qty: number; details: string[] };
type ProductionOrder = {
  id: string;
  order_number: number;
  items: Json;
  desired_date: string | null;
  desired_time: string | null;
  pickup_location: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_landline: string | null;
  status: string;
  notes: string | null;
  created_at: string;
};

const allStages = ["confirmado", "em produção", "pronto para retirada", "retirado/concluído"];
const queryKey = ["team-production-orders"] as const;

function safeDetails(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((detail) => {
      if (typeof detail === "string") return detail;
      if (typeof detail === "number" || typeof detail === "boolean") return String(detail);
      if (detail && typeof detail === "object") {
        const entries = Object.entries(detail as Record<string, unknown>)
          .map(
            ([key, item]) =>
              [
                key,
                typeof item === "string" || typeof item === "number" ? String(item) : "",
              ] as const,
          )
          .filter(([, item]) => item.length > 0);
        return entries.length ? entries.map(([key, item]) => `${key}: ${item}`).join(" · ") : "";
      }
      return "";
    })
    .filter(Boolean);
}

function safeItems(value: Json): ProductionItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
    const item = raw as Record<string, Json>;
    const name = typeof item["name"] === "string" ? item["name"] : "Item do pedido";
    const quantity =
      typeof item["qty"] === "number" && Number.isFinite(item["qty"]) ? item["qty"] : 1;
    return [{ name, qty: quantity, details: safeDetails(item["details"]) }];
  });
}

function TeamProduction() {
  const { user, loading: authLoading } = useAuth();
  const access = useTeamAccess();
  const qc = useQueryClient();
  const [unit, setUnit] = useState("todas");

  const query = useQuery({
    queryKey,
    enabled: Boolean(user) && access.isTeamMember,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_production_orders", { _limit: 200 });
      if (error) throw error;
      return (data ?? []) as ProductionOrder[];
    },
    refetchInterval: 60_000,
  });

  const updateStatus = async (order: ProductionOrder, status: string) => {
    const { error } = await supabase.rpc("set_production_order_status", {
      _order_id: order.id,
      _status: status,
    });
    if (error) {
      toast.error(`Não foi possível atualizar o pedido: ${error.message}`);
      return;
    }
    toast.success(`Pedido #${String(order.order_number).padStart(4, "0")} atualizado`);
    await qc.invalidateQueries({ queryKey });
  };

  if (authLoading || access.loading)
    return <p className="p-10 text-center text-muted-foreground">Verificando acesso…</p>;
  if (!user) return <Restricted message="Entre com sua conta para acessar a produção." showLogin />;
  if (access.isError)
    return (
      <Restricted message="Não foi possível validar suas permissões. Tente novamente mais tarde." />
    );
  if (!access.isTeamMember)
    return (
      <Restricted message="Esta página é exclusiva para administradores, gerentes e funcionários." />
    );

  const queue = getProductionQueue(query.data ?? [], unit);

  return (
    <div className="space-y-5 px-4 pb-10 pt-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-wide text-primary">
          {access.role === "admin"
            ? "Administração"
            : access.role === "manager"
              ? "Gerência"
              : "Equipe"}
        </p>
        <h1 className="text-3xl font-extrabold">Fila de produção</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pedidos operacionais ordenados pela retirada. Valores e pagamentos não são exibidos nesta
          área.
        </p>
      </header>

      <label className="block text-sm font-semibold">
        Unidade
        <select
          aria-label="Filtrar produção por unidade"
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
          className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3"
        >
          <option value="todas">Todas as unidades</option>
          {LOCATIONS.map((location) => (
            <option key={location.name} value={location.name}>
              {location.name}
            </option>
          ))}
        </select>
      </label>

      {query.isLoading && <p className="text-center text-muted-foreground">Carregando pedidos…</p>}
      {query.isError && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 p-3 text-sm text-destructive"
        >
          Não foi possível carregar a fila. Confirme se a migration
          20261208183700_team_roles_production foi aplicada no Supabase.
        </p>
      )}
      {!query.isLoading && !query.isError && (
        <p className="text-xs text-muted-foreground">
          {queue.length} {queue.length === 1 ? "pedido" : "pedidos"} · ordenados por data e horário
          de retirada
        </p>
      )}
      {!query.isLoading && !query.isError && queue.length === 0 && (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Não há pedidos confirmados para produção nesta unidade.
        </p>
      )}

      {queue.map((order) => {
        const nextForEmployee = getEmployeeNextProductionStatus(order.status);
        const options = access.isEmployee
          ? [order.status, ...(nextForEmployee ? [nextForEmployee] : [])]
          : allStages;
        const items = safeItems(order.items);
        return (
          <article
            key={order.id}
            className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft"
          >
            <header className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-primary">
                  Pedido #{String(order.order_number).padStart(4, "0")}
                </p>
                <p className="font-bold">{order.customer_name || "Cliente"}</p>
                <p className="text-xs text-muted-foreground">
                  {order.pickup_location || "Unidade não informada"}
                </p>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold capitalize">
                {order.status}
              </span>
            </header>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-secondary p-3 text-sm">
              <span>Retirada</span>
              <b className="text-right">
                {order.desired_date
                  ? new Date(`${order.desired_date}T12:00:00`).toLocaleDateString("pt-BR")
                  : "Sem data"}
              </b>
              <span>Horário</span>
              <b className="text-right">{order.desired_time || "A combinar"}</b>
            </div>

            <ul className="space-y-1 text-sm">
              {items.map((item, index) => (
                <li key={`${order.id}-${index}`}>
                  <b>{item.qty}×</b> {item.name}
                  {item.details.length > 0 && (
                    <span className="block pl-5 text-xs text-muted-foreground">
                      {item.details.join(" · ")}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {order.notes && (
              <p className="rounded-xl border border-border p-3 text-xs">
                <b>Observações:</b> {order.notes}
              </p>
            )}
            <div className="space-y-1 border-t border-border pt-2 text-sm">
              {order.customer_phone && (
                <a
                  className="block text-primary underline"
                  href={`https://wa.me/55${order.customer_phone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp: {order.customer_phone}
                </a>
              )}
              {order.customer_landline && (
                <a
                  className="block text-muted-foreground underline"
                  href={`tel:${order.customer_landline.replace(/[^\d+]/g, "")}`}
                >
                  Telefone fixo: {order.customer_landline}
                </a>
              )}
            </div>
            <label className="block text-sm font-semibold">
              Etapa do pedido
              <select
                aria-label={`Etapa do pedido ${order.order_number}`}
                value={order.status}
                onChange={(event) => void updateStatus(order, event.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 capitalize"
              >
                {options.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
          </article>
        );
      })}

      {access.isAdmin && (
        <Link to="/admin" className="block">
          <Button variant="outline" className="w-full">
            Ir ao painel administrativo
          </Button>
        </Link>
      )}
    </div>
  );
}

function Restricted({ message, showLogin = false }: { message: string; showLogin?: boolean }) {
  return (
    <div className="space-y-4 px-6 pt-16 text-center">
      <h1 className="text-2xl font-bold">Área da equipe</h1>
      <p className="text-sm text-muted-foreground">{message}</p>
      {showLogin && (
        <Link
          to="/entrar"
          className="inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
        >
          Entrar
        </Link>
      )}
    </div>
  );
}
