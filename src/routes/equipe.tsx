import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCheck,
  ChefHat,
  Clock3,
  PackageCheck,
  Phone,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { LOCATIONS } from "@/lib/locations";
import { getEmployeeNextProductionStatus, getProductionQueue } from "@/lib/production";
import { useTeamAccess } from "@/lib/useTeamAccess";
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

  const allOrders = getProductionQueue(query.data ?? [], "todas");
  const queue = getProductionQueue(allOrders, unit);
  const confirmed = queue.filter((order) => order.status === "confirmado").length;
  const inProgress = queue.filter((order) => order.status === "em produção").length;
  const ready = queue.filter((order) => order.status === "pronto para retirada").length;
  const updatedAt = query.dataUpdatedAt
    ? new Date(query.dataUpdatedAt).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

  return (
    <div className="space-y-5 px-4 pb-10 pt-5">
      <section className="relative overflow-hidden rounded-[2rem] bg-hero p-5 text-primary-foreground shadow-soft sm:p-6">
        <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-honey/20 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground/70">
              Bom nas Tortas ·{" "}
              {access.role === "admin"
                ? "Administração"
                : access.role === "manager"
                  ? "Gerência"
                  : "Equipe"}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Fila de produção</h1>
            <p className="mt-2 max-w-sm text-sm text-primary-foreground/80">
              Tudo que a equipe precisa para preparar e entregar os próximos pedidos.
            </p>
          </div>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Atualizar fila"
            title="Atualizar fila"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
            className="shrink-0 rounded-full"
          >
            <RefreshCw className={`h-4 w-4 ${query.isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
        <p className="relative mt-4 text-xs text-primary-foreground/70">
          Atualizado às {updatedAt} · atualização automática a cada minuto
        </p>
      </section>

      <section aria-label="Resumo dos pedidos" className="grid grid-cols-3 gap-2">
        <SummaryCard icon={Clock3} count={confirmed} label="A iniciar" tone="honey" />
        <SummaryCard icon={ChefHat} count={inProgress} label="Em produção" tone="brown" />
        <SummaryCard icon={PackageCheck} count={ready} label="Prontos" tone="green" />
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">Pedidos da unidade</h2>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">
            {queue.length} na fila
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <UnitFilter
            active={unit === "todas"}
            onClick={() => setUnit("todas")}
            label="Todas"
            count={allOrders.length}
          />
          {LOCATIONS.map((location) => {
            const count = allOrders.filter(
              (order) => order.pickup_location === location.name,
            ).length;
            return (
              <UnitFilter
                key={location.name}
                active={unit === location.name}
                onClick={() => setUnit(location.name)}
                label={location.name.replace(" em Itaúna", "").replace(" (da Torre)", "")}
                count={count}
              />
            );
          })}
        </div>
      </section>

      {query.isLoading && (
        <div className="animate-pulse space-y-3" aria-label="Carregando pedidos">
          <div className="h-40 rounded-3xl bg-secondary" />
          <div className="h-40 rounded-3xl bg-secondary" />
        </div>
      )}
      {query.isError && (
        <p
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-card p-4 text-sm text-destructive"
        >
          Não foi possível carregar a fila. Confirme se a migration
          20261208183700_team_roles_production foi aplicada no Supabase.
        </p>
      )}
      {!query.isLoading && !query.isError && queue.length === 0 && (
        <div className="rounded-3xl border border-dashed border-border bg-card px-5 py-10 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-honey-soft text-primary">
            <CheckCheck className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold">Tudo em dia!</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Não há pedidos confirmados nesta unidade agora.
          </p>
        </div>
      )}

      {queue.map((order, index) => {
        const nextForEmployee = getEmployeeNextProductionStatus(order.status);
        const options = access.isEmployee
          ? [order.status, ...(nextForEmployee ? [nextForEmployee] : [])]
          : allStages;
        const items = safeItems(order.items);
        const statusTone =
          order.status === "pronto para retirada"
            ? "border-l-emerald-500 bg-emerald-50/70"
            : order.status === "em produção"
              ? "border-l-amber-500 bg-amber-50/60"
              : "border-l-primary bg-card";
        const nextLabel =
          nextForEmployee === "em produção"
            ? "Iniciar produção"
            : nextForEmployee === "pronto para retirada"
              ? "Marcar como pronto"
              : "Registrar retirada";

        return (
          <article
            key={order.id}
            style={{ animationDelay: `${Math.min(index * 60, 360)}ms` }}
            className={`animate-enter space-y-4 rounded-3xl border border-border border-l-4 p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${statusTone}`}
          >
            <header className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-primary">
                  Pedido #{String(order.order_number).padStart(4, "0")}
                </p>
                <h3 className="mt-1 truncate text-lg font-bold">
                  {order.customer_name || "Cliente"}
                </h3>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Building2 className="h-3.5 w-3.5" />
                  {order.pickup_location || "Unidade não informada"}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-card/80 px-3 py-1.5 text-[11px] font-bold capitalize text-foreground shadow-sm">
                {order.status}
              </span>
            </header>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-card/80 p-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Retirada
                </p>
                <p className="mt-1 text-sm font-bold">
                  {order.desired_date
                    ? new Date(`${order.desired_date}T12:00:00`).toLocaleDateString("pt-BR")
                    : "Sem data"}
                </p>
              </div>
              <div className="rounded-2xl bg-card/80 p-3">
                <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <Clock3 className="h-3.5 w-3.5" />
                  Horário
                </p>
                <p className="mt-1 text-sm font-bold">{order.desired_time || "A combinar"}</p>
              </div>
            </div>

            <ul className="space-y-2 text-sm">
              {items.map((item, itemIndex) => (
                <li key={`${order.id}-${itemIndex}`} className="flex gap-2">
                  <span className="grid h-6 min-w-6 place-items-center rounded-full bg-honey-soft px-1 text-xs font-bold text-primary">
                    {item.qty}×
                  </span>
                  <span className="pt-0.5">
                    <b>{item.name}</b>
                    {item.details.length > 0 && (
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {item.details.join(" · ")}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>

            {order.notes && (
              <p className="rounded-2xl border border-border bg-card/70 p-3 text-xs leading-relaxed">
                <b>Observações:</b> {order.notes}
              </p>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-border/70 pt-3 text-sm">
              {order.customer_phone && (
                <a
                  className="inline-flex items-center gap-1.5 font-semibold text-primary underline-offset-2 hover:underline"
                  href={`https://wa.me/55${order.customer_phone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Phone className="h-4 w-4" />
                  WhatsApp
                </a>
              )}
              {order.customer_landline && (
                <a
                  className="inline-flex items-center gap-1.5 text-muted-foreground underline-offset-2 hover:underline"
                  href={`tel:${order.customer_landline.replace(/[^\d+]/g, "")}`}
                >
                  <Phone className="h-4 w-4" />
                  Fixo: {order.customer_landline}
                </a>
              )}
            </div>

            {access.isEmployee ? (
              <Button
                disabled={!nextForEmployee}
                onClick={() => nextForEmployee && void updateStatus(order, nextForEmployee)}
                className="h-11 w-full rounded-2xl bg-honey text-accent-foreground shadow-soft transition-transform hover:-translate-y-0.5 hover:bg-honey/90"
              >
                {order.status === "pronto para retirada" ? (
                  <CheckCheck className="mr-2 h-4 w-4" />
                ) : (
                  <ArrowRight className="mr-2 h-4 w-4" />
                )}
                {nextLabel}
              </Button>
            ) : (
              <label className="block text-xs font-semibold text-muted-foreground">
                Atualizar etapa
                <select
                  aria-label={`Etapa do pedido ${order.order_number}`}
                  value={order.status}
                  onChange={(event) => void updateStatus(order, event.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-input bg-card px-3 text-sm font-semibold capitalize text-foreground outline-none transition focus:ring-2 focus:ring-ring"
                >
                  {options.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </article>
        );
      })}

      {access.isAdmin && (
        <Link to="/admin" className="block">
          <Button variant="outline" className="w-full rounded-2xl">
            Abrir painel administrativo
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      )}
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  count,
  label,
  tone,
}: {
  icon: typeof Clock3;
  count: number;
  label: string;
  tone: "honey" | "brown" | "green";
}) {
  const tones = {
    honey: "bg-honey-soft text-primary",
    brown: "bg-primary/10 text-primary",
    green: "bg-emerald-100 text-emerald-800",
  };
  return (
    <div className="rounded-2xl border border-border bg-card p-3 shadow-sm transition-transform hover:-translate-y-0.5">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${tones[tone]}`}>
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-2 text-2xl font-extrabold leading-none">{count}</p>
      <p className="mt-1 text-[11px] font-medium leading-tight text-muted-foreground">{label}</p>
    </div>
  );
}

function UnitFilter({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`${label}: ${count} pedidos`}
      onClick={onClick}
      className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-all active:scale-95 ${active ? "border-primary bg-primary text-primary-foreground shadow-soft" : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground"}`}
    >
      {label}
      <span
        className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] ${active ? "bg-primary-foreground/20" : "bg-secondary"}`}
      >
        {count}
      </span>
    </button>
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
