import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LogOut, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useCart, type CartItem } from "@/lib/cart";
import { brl } from "@/lib/menu";
import { useIsAdmin } from "@/lib/useIsAdmin";

export const Route = createFileRoute("/conta")({
  head: () => ({
    meta: [
      { title: "Minha conta — Bom nas Tortas" },
      { name: "description", content: "Seus dados e histórico de pedidos." },
      { property: "og:title", content: "Minha conta — Bom nas Tortas" },
      { property: "og:description", content: "Seus dados e pedidos." },
    ],
  }),
  component: Conta,
});

type Order = { id: string; order_number: number; items: CartItem[]; total: number; payment: string; status: string; desired_date: string | null; desired_time: string | null; pickup_location: string | null; created_at: string };
type StatusEvent = { order_id: string; status: string; changed_at: string };

function Conta() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const { add } = useCart();
  const { isAdmin } = useIsAdmin();
  const [form, setForm] = useState({ full_name: "", phone: "", landline: "", address: "" });
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusHistory, setStatusHistory] = useState<Record<string, StatusEvent[]>>({});

  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name ?? "", phone: profile.phone ?? "", landline: profile.landline ?? "", address: profile.address ?? "" });
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const load = async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, items, total, payment, status, desired_date, desired_time, pickup_location, created_at, user_id, order_origin")
        .eq("user_id", user.id)
        .neq("order_origin", "manual")
        .order("created_at", { ascending: false })
        .limit(30);
      if (cancelled || error) return;
      const rows = (data as unknown as Order[]) ?? [];
      setOrders(rows);
      if (!rows.length) return;
      const { data: events } = await supabase.from("order_status_history").select("order_id, status, changed_at").in("order_id", rows.map((order) => order.id)).order("changed_at");
      if (cancelled) return;
      setStatusHistory((events ?? []).reduce<Record<string, StatusEvent[]>>((result, event) => {
        result[event.order_id] ??= [];
        result[event.order_id]!.push(event);
        return result;
      }, {}));
    };
    void load();
    return () => { cancelled = true; };
  }, [user]);

  if (loading) return <div className="p-10 text-center text-muted-foreground">Carregando…</div>;
  if (!user)
    return (
      <div className="px-6 pt-16 text-center">
        <h1 className="text-2xl font-bold">Sua conta</h1>
        <p className="mt-2 text-sm text-muted-foreground">Entre para salvar seus dados e ver seus pedidos.</p>
        <Link to="/entrar" className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
          Entrar ou criar conta
        </Link>
      </div>
    );

  const save = async () => {
    if (form.full_name.trim().length < 2) { toast.error("Informe seu nome completo"); return; }
    if (form.landline.trim().length < 8) { toast.error("Informe seu telefone fixo"); return; }
    if (form.phone.trim().length < 8) { toast.error("Informe seu celular ou WhatsApp"); return; }
    const { error } = await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        full_name: form.full_name.trim().slice(0, 100),
        phone: form.phone.trim().slice(0, 30),
        landline: form.landline.trim().slice(0, 30),
        address: form.address.trim().slice(0, 300),
        updated_at: new Date().toISOString(),
      });
    if (error) { toast.error("Não foi possível salvar"); return; }
    await refreshProfile();
    toast.success("Dados salvos!");
  };

  const reorder = (o: Order) => {
    o.items.forEach(({ key: _k, ...i }) => add(i));
    toast.success("Itens adicionados ao carrinho");
  };

  return (
    <div className="space-y-7 px-4 pb-10 pt-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-script text-xl text-muted-foreground">Olá,</p>
          <h1 className="text-3xl font-extrabold">{profile?.full_name?.split(" ")[0] || "cliente"}</h1>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>
        <Button variant="outline" size="sm" className="rounded-full" onClick={() => supabase.auth.signOut()}>
          <LogOut className="h-4 w-4" /> Sair
        </Button>
      </div>

      {isAdmin && (
        <Link to="/admin" className="block rounded-3xl bg-hero p-5 font-semibold text-primary-foreground shadow-soft">
          Painel do administrador →
          <span className="block text-xs font-normal opacity-80">Editar produtos, fotos, preços e pedidos</span>
        </Link>
      )}

      <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="font-bold">Meus dados</h2>
        <Input placeholder="Nome completo" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        <Input placeholder="Telefone fixo" aria-label="Telefone fixo" type="tel" value={form.landline} onChange={(e) => setForm({ ...form, landline: e.target.value })} />
        <Input placeholder="Celular / WhatsApp" aria-label="Celular / WhatsApp" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Button onClick={save} className="w-full rounded-2xl">Salvar</Button>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Meus pedidos</h2>
        {orders.length === 0 && <p className="text-sm text-muted-foreground">Você ainda não fez pedidos pelo app.</p>}
        {orders.map((o) => (
          <div key={o.id} className="rounded-3xl border border-border bg-card p-4">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Pedido #{String(o.order_number).padStart(4, "0")} · {new Date(o.created_at).toLocaleDateString("pt-BR")}</span>
              <span>{o.payment}</span>
            </div>
            <p className="mt-2 text-sm font-semibold capitalize">Status: {o.status}</p>
            <p className="text-xs text-muted-foreground">Retirada: {o.pickup_location ?? "Unidade não informada"}{o.desired_date ? ` · ${new Date(`${o.desired_date}T12:00:00`).toLocaleDateString("pt-BR")}` : ""}{o.desired_time ? ` às ${o.desired_time}` : ""}</p>
            {(statusHistory[o.id]?.length ?? 0) > 0 && <ol className="mt-2 space-y-1 border-l-2 border-border pl-3 text-xs text-muted-foreground">
              {statusHistory[o.id]!.map((event) => <li key={`${event.order_id}-${event.changed_at}-${event.status}`}><span className="font-medium capitalize">{event.status}</span> · {new Date(event.changed_at).toLocaleString("pt-BR")}</li>)}
            </ol>}
            <ul className="mt-2 text-sm">
              {o.items.map((i) => (
                <li key={i.key}>{i.qty}x {i.name}</li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between">
              <b className="text-primary">{brl(Number(o.total))}</b>
              <Button size="sm" variant="secondary" className="rounded-full" onClick={() => reorder(o)}>
                <RotateCcw className="h-4 w-4" /> Pedir de novo
              </Button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
