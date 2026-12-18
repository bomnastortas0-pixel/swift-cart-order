import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowUpFromLine, Package, Plus, Save, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  inventoryDelta,
  isLowInventory,
  type InventoryBalance,
  type InventoryMovementType,
} from "@/lib/inventory";
import { LOCATIONS } from "@/lib/locations";
import { useTeamAccess } from "@/lib/useTeamAccess";

export const Route = createFileRoute("/estoque")({
  head: () => ({
    meta: [
      { title: "Estoque — Bom nas Tortas" },
      { name: "description", content: "Saldos e movimentações de estoque por unidade." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Inventory,
});

type InventoryItem = { id: string; name: string; unit: string; is_active: boolean };
type InventoryMovement = {
  id: string;
  item_id: string;
  unit_id: string;
  movement_type: string;
  quantity: number;
  delta: number;
  note: string;
  created_at: string;
};
type ItemDraft = {
  id: string | null;
  name: string;
  unit: string;
  is_active: boolean;
  minimum_bistro: string;
  minimum_padaria: string;
};

const emptyDraft = (): ItemDraft => ({
  id: null,
  name: "",
  unit: "unidade",
  is_active: true,
  minimum_bistro: "0",
  minimum_padaria: "0",
});
const unitLabel = (id: string) => LOCATIONS.find((location) => location.id === id)?.name ?? id;

function Inventory() {
  const { user, loading } = useAuth();
  const { isAdmin, isManager, isTeamMember, loading: roleLoading } = useTeamAccess();
  const canManage = isAdmin || isManager;
  const qc = useQueryClient();
  const [draft, setDraft] = useState<ItemDraft | null>(null);
  const [movement, setMovement] = useState({
    item_id: "",
    unit_id: "bistro",
    movement_type: "entry" as InventoryMovementType,
    quantity: "",
    note: "",
  });
  const [busy, setBusy] = useState(false);

  const itemsQuery = useQuery({
    queryKey: ["inventory-items"],
    enabled: Boolean(user && isTeamMember),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("id, name, unit, is_active")
        .order("name");
      if (error) throw error;
      return (data ?? []) as InventoryItem[];
    },
  });
  const balancesQuery = useQuery({
    queryKey: ["inventory-balances"],
    enabled: Boolean(user && isTeamMember),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_balances")
        .select("item_id, unit_id, quantity, minimum_quantity, updated_at");
      if (error) throw error;
      return (data ?? []) as InventoryBalance[];
    },
  });
  const movementsQuery = useQuery({
    queryKey: ["inventory-movements"],
    enabled: Boolean(user && isTeamMember),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_movements")
        .select("id, item_id, unit_id, movement_type, quantity, delta, note, created_at")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as InventoryMovement[];
    },
  });

  const refresh = async () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["inventory-items"] }),
      qc.invalidateQueries({ queryKey: ["inventory-balances"] }),
      qc.invalidateQueries({ queryKey: ["inventory-movements"] }),
    ]);

  const saveItem = async () => {
    if (!draft || !draft.name.trim() || !draft.unit.trim()) {
      toast.error("Informe o nome do item e a unidade de medida.");
      return;
    }
    const minimumBistro = Number(draft.minimum_bistro);
    const minimumPadaria = Number(draft.minimum_padaria);
    if (![minimumBistro, minimumPadaria].every((value) => Number.isFinite(value) && value >= 0)) {
      toast.error("Os limites mínimos devem ser números iguais ou maiores que zero.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("save_inventory_item", {
      // PostgREST accepts null to create an item; generated RPC types omit SQL nullability.
      // @ts-expect-error The SQL function explicitly handles a null item ID.
      _item_id: draft.id,
      _name: draft.name.trim(),
      _unit: draft.unit.trim(),
      _is_active: draft.is_active,
      _minimum_bistro: minimumBistro,
      _minimum_padaria: minimumPadaria,
    });
    setBusy(false);
    if (error) {
      toast.error(`Não foi possível salvar o item: ${error.message}`);
      return;
    }
    toast.success(draft.id ? "Item atualizado." : "Item cadastrado nas duas unidades.");
    setDraft(null);
    await refresh();
  };

  const recordMovement = async () => {
    const amount = Number(movement.quantity.replace(",", "."));
    if (!movement.item_id) {
      toast.error("Escolha um item de estoque.");
      return;
    }
    if (inventoryDelta(movement.movement_type, amount) === null) {
      toast.error("Informe uma quantidade maior que zero.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("record_inventory_movement", {
      _item_id: movement.item_id,
      _unit_id: movement.unit_id,
      _movement_type: movement.movement_type,
      _quantity: amount,
      _note: movement.note.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(`Não foi possível registrar a movimentação: ${error.message}`);
      return;
    }
    toast.success(movement.movement_type === "entry" ? "Entrada registrada." : "Saída registrada.");
    setMovement((previous) => ({ ...previous, quantity: "", note: "" }));
    await refresh();
  };

  if (loading || roleLoading)
    return <p className="p-10 text-center text-muted-foreground">Carregando acesso…</p>;
  if (!user)
    return (
      <div className="px-6 pt-16 text-center">
        <h1 className="text-2xl font-bold">Estoque da equipe</h1>
        <p className="mt-2 text-sm text-muted-foreground">Entre para continuar.</p>
        <Link
          to="/entrar"
          className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
        >
          Entrar
        </Link>
      </div>
    );
  if (!isTeamMember)
    return (
      <div className="px-6 pt-16 text-center">
        <h1 className="text-2xl font-bold">Acesso restrito</h1>
        <p className="mt-2 text-sm text-muted-foreground">Esta área é exclusiva da equipe.</p>
      </div>
    );

  const items = itemsQuery.data ?? [];
  const balances = balancesQuery.data ?? [];
  const lowCount = items.reduce(
    (count, item) =>
      count +
      (item.is_active
        ? LOCATIONS.filter((location) => {
            const balance = balances.find(
              (row) => row.item_id === item.id && row.unit_id === location.id,
            );
            return balance ? isLowInventory(balance) : false;
          }).length
        : 0),
    0,
  );
  const loadingData = itemsQuery.isLoading || balancesQuery.isLoading;
  const queryError = itemsQuery.isError || balancesQuery.isError || movementsQuery.isError;

  return (
    <div className="space-y-5 px-4 pb-10 pt-5">
      <header className="flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Package className="h-6 w-6" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Operação da equipe
          </p>
          <h1 className="text-3xl font-extrabold">Estoque</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Saldos separados para Bistrô e Padaria.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Itens cadastrados</p>
          <p className="mt-1 text-2xl font-extrabold">{items.length}</p>
        </div>
        <div
          className={`rounded-2xl border p-4 ${lowCount ? "border-amber-300 bg-amber-50" : "border-border bg-card"}`}
        >
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <TriangleAlert className="h-3.5 w-3.5" /> Saldos no mínimo ou abaixo
          </p>
          <p className="mt-1 text-2xl font-extrabold">{lowCount}</p>
        </div>
      </div>

      <section className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-bold">Saldos por unidade</h2>
            <p className="text-xs text-muted-foreground">
              Itens abaixo do mínimo ficam destacados.
            </p>
          </div>
          {canManage && (
            <Button size="sm" onClick={() => setDraft(emptyDraft())}>
              <Plus className="h-4 w-4" /> Novo item
            </Button>
          )}
        </div>
        {loadingData && <p className="text-sm text-muted-foreground">Carregando saldos…</p>}
        {queryError && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 p-3 text-sm text-destructive"
          >
            Não foi possível carregar o estoque. Confira se a migração do módulo foi aplicada no
            Supabase.
          </p>
        )}
        {!loadingData && !queryError && items.length === 0 && (
          <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
            Nenhum item cadastrado. Administradoras e gerentes podem adicionar os primeiros insumos
            ou produtos controlados.
          </p>
        )}
        {items.map((item) => {
          const itemBalances = LOCATIONS.map((location) =>
            balances.find((row) => row.item_id === item.id && row.unit_id === location.id),
          ).filter((value): value is InventoryBalance => Boolean(value));
          return (
            <article
              key={item.id}
              className={`space-y-3 rounded-2xl border p-3 ${item.is_active ? "border-border" : "border-dashed border-border opacity-60"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold">{item.name}</h3>
                  <p className="text-xs text-muted-foreground">
                    Unidade de medida: {item.unit}
                    {!item.is_active && " · inativo"}
                  </p>
                </div>
                {canManage && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setDraft({
                        id: item.id,
                        name: item.name,
                        unit: item.unit,
                        is_active: item.is_active,
                        minimum_bistro: String(
                          balances.find(
                            (row) => row.item_id === item.id && row.unit_id === "bistro",
                          )?.minimum_quantity ?? 0,
                        ),
                        minimum_padaria: String(
                          balances.find(
                            (row) => row.item_id === item.id && row.unit_id === "padaria",
                          )?.minimum_quantity ?? 0,
                        ),
                      })
                    }
                  >
                    Editar
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LOCATIONS.map((location) => {
                  const balance = itemBalances.find((row) => row.unit_id === location.id);
                  const isLow = balance ? isLowInventory(balance) : false;
                  return (
                    <div
                      key={location.id}
                      className={`rounded-xl p-3 ${isLow ? "bg-amber-100 text-amber-950" : "bg-secondary"}`}
                    >
                      <p className="text-xs font-medium">{location.name}</p>
                      <p className="mt-1 text-xl font-extrabold">
                        {balance?.quantity ?? "—"}{" "}
                        <span className="text-xs font-semibold">{item.unit}</span>
                      </p>
                      <p className="text-[11px]">
                        Mínimo: {balance?.minimum_quantity ?? "—"}
                        {isLow && " · repor"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </section>

      {canManage && (
        <section className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft">
          <div>
            <h2 className="font-bold">Registrar movimentação</h2>
            <p className="text-xs text-muted-foreground">
              Entrada ou saída manual; cada lançamento fica no histórico.
            </p>
          </div>
          <label className="block text-xs font-semibold">
            Item
            <select
              value={movement.item_id}
              onChange={(event) => setMovement({ ...movement, item_id: event.target.value })}
              className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Selecione</option>
              {items
                .filter((item) => item.is_active)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.unit})
                  </option>
                ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-semibold">
              Unidade
              <select
                value={movement.unit_id}
                onChange={(event) => setMovement({ ...movement, unit_id: event.target.value })}
                className="mt-1 h-10 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                {LOCATIONS.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold">
              Tipo
              <select
                value={movement.movement_type}
                onChange={(event) =>
                  setMovement({
                    ...movement,
                    movement_type: event.target.value as InventoryMovementType,
                  })
                }
                className="mt-1 h-10 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="entry">Entrada</option>
                <option value="exit">Saída</option>
              </select>
            </label>
          </div>
          <Input
            aria-label="Quantidade movimentada"
            type="number"
            min="0.001"
            step="0.001"
            placeholder="Quantidade"
            value={movement.quantity}
            onChange={(event) => setMovement({ ...movement, quantity: event.target.value })}
          />
          <Input
            aria-label="Observação da movimentação"
            maxLength={500}
            placeholder="Motivo ou referência (opcional)"
            value={movement.note}
            onChange={(event) => setMovement({ ...movement, note: event.target.value })}
          />
          <Button
            disabled={busy || !items.some((item) => item.is_active)}
            onClick={() => void recordMovement()}
            className="w-full"
          >
            {movement.movement_type === "entry" ? (
              <ArrowDownToLine className="h-4 w-4" />
            ) : (
              <ArrowUpFromLine className="h-4 w-4" />
            )}
            {busy ? "Salvando…" : "Registrar movimentação"}
          </Button>
          <p className="text-[11px] text-muted-foreground">
            Saldo negativo é permitido conforme a regra operacional e permanece sinalizado como
            estoque baixo. Transferências ainda não estão nesta etapa.
          </p>
        </section>
      )}

      <section className="space-y-2 rounded-3xl border border-border bg-card p-4 shadow-soft">
        <div>
          <h2 className="font-bold">Movimentações recentes</h2>
          <p className="text-xs text-muted-foreground">Últimos 50 lançamentos registrados.</p>
        </div>
        {movementsQuery.isLoading && (
          <p className="text-sm text-muted-foreground">Carregando histórico…</p>
        )}
        {(movementsQuery.data ?? []).length === 0 && !movementsQuery.isLoading && (
          <p className="text-sm text-muted-foreground">Ainda não há movimentações.</p>
        )}
        {(movementsQuery.data ?? []).map((entry) => (
          <div
            key={entry.id}
            className="flex items-start justify-between gap-3 border-t border-border py-2 text-sm"
          >
            <div className="min-w-0">
              <p className="font-semibold">
                {items.find((item) => item.id === entry.item_id)?.name ?? "Item"} ·{" "}
                {unitLabel(entry.unit_id)}
              </p>
              <p className="text-xs text-muted-foreground">
                {entry.movement_type === "entry" ? "Entrada" : "Saída"} ·{" "}
                {new Date(entry.created_at).toLocaleString("pt-BR")}
                {entry.note ? ` · ${entry.note}` : ""}
              </p>
            </div>
            <b className={entry.delta > 0 ? "text-emerald-700" : "text-destructive"}>
              {entry.delta > 0 ? "+" : ""}
              {entry.delta}
            </b>
          </div>
        ))}
      </section>

      {draft && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inventory-dialog-title"
            className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-3xl bg-background p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 id="inventory-dialog-title" className="text-lg font-bold">
                  {draft.id ? "Editar item" : "Novo item de estoque"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Defina mínimos independentes para cada unidade.
                </p>
              </div>
              <Button variant="ghost" onClick={() => setDraft(null)}>
                Fechar
              </Button>
            </div>
            <label className="block text-xs font-semibold">
              Nome
              <Input
                maxLength={120}
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              />
            </label>
            <label className="block text-xs font-semibold">
              Unidade de medida
              <Input
                maxLength={20}
                placeholder="kg, pacote, unidade…"
                value={draft.unit}
                onChange={(event) => setDraft({ ...draft, unit: event.target.value })}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold">
                Mínimo · Bistrô
                <Input
                  type="number"
                  min="0"
                  step="0.001"
                  value={draft.minimum_bistro}
                  onChange={(event) => setDraft({ ...draft, minimum_bistro: event.target.value })}
                />
              </label>
              <label className="text-xs font-semibold">
                Mínimo · Padaria
                <Input
                  type="number"
                  min="0"
                  step="0.001"
                  value={draft.minimum_padaria}
                  onChange={(event) => setDraft({ ...draft, minimum_padaria: event.target.value })}
                />
              </label>
            </div>
            {draft.id && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft.is_active}
                  onChange={(event) => setDraft({ ...draft, is_active: event.target.checked })}
                />{" "}
                Item ativo para movimentações
              </label>
            )}
            <Button disabled={busy} onClick={() => void saveItem()} className="w-full">
              <Save className="h-4 w-4" />
              {busy ? "Salvando…" : "Salvar item"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
