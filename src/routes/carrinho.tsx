import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, Trash2, ShoppingBag, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { brl } from "@/lib/menu";
import { buildMessage, whatsappUrl } from "@/lib/whatsapp";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/carrinho")({
  head: () => ({
    meta: [
      { title: "Seu carrinho — Bom nas Tortas" },
      { name: "description", content: "Revise seu pedido e envie pelo WhatsApp da Bom nas Tortas." },
      { property: "og:title", content: "Seu carrinho — Bom nas Tortas" },
      { property: "og:description", content: "Finalize o pedido direto no WhatsApp." },
    ],
  }),
  component: Carrinho,
});

const schema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(100),
  phone: z.string().trim().min(8, "Informe seu telefone").max(30),
  address: z.string().trim().max(300).optional(),
});

function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Carrinho() {
  const { items, setQty, remove, clear } = useCart();
  const { user, profile } = useAuth();
  const [payment, setPayment] = useState<"cash" | "card">("cash");
  const [delivery, setDelivery] = useState("Retirada na loja");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    if (profile) {
      setName((v) => v || profile.full_name || "");
      setPhone((v) => v || profile.phone || "");
      setAddress((v) => v || profile.address || "");
    }
  }, [profile]);

  const lead = Math.max(1, ...items.map((i) => i.leadDays));
  const minDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + lead);
    return toISO(d);
  }, [lead]);
  useEffect(() => {
    if (!date || date < minDate) setDate(minDate);
  }, [minDate]);

  const total = items.reduce((s, i) => s + (payment === "cash" ? i.cash : i.card) * i.qty, 0);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 pt-20 text-center">
        <div className="grid h-24 w-24 place-items-center rounded-full bg-honey-soft">
          <ShoppingBag className="h-10 w-10 text-primary" />
        </div>
        <h1 className="mt-5 text-2xl font-bold">Seu carrinho está vazio</h1>
        <p className="mt-1 font-script text-xl text-muted-foreground">Vai um pãozinho aí?</p>
        <Link to="/cardapio" className="mt-6 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
          Ver cardápio
        </Link>
      </div>
    );
  }

  const send = async () => {
    const parsed = schema.safeParse({ name, phone, address });
    if (!parsed.success) { toast.error(parsed.error.issues[0]!.message); return; }
    if (delivery === "Entrega" && !address.trim()) { toast.error("Informe o endereço de entrega"); return; }
    if (date < minDate) { toast.error("Escolha uma data com a antecedência necessária"); return; }
    const text = buildMessage({ items, payment, name, phone, address, delivery, date, total, notes: notes.trim() });
    const win = window.open(whatsappUrl(text), "_blank");
    if (!win) window.location.href = whatsappUrl(text);
    if (user) {
      await supabase.from("orders").insert({
        user_id: user.id,
        items: items as unknown as never,
        total,
        payment: payment === "cash" ? "Pix / Dinheiro" : "Cartão",
        desired_date: date,
        notes: notes.trim() || null,
      });
    }
    clear();
    toast.success("Pedido enviado para o WhatsApp!");
  };

  return (
    <div className="space-y-6 px-4 pb-10 pt-5">
      <h1 className="text-3xl font-extrabold">Seu pedido</h1>

      <div className="space-y-3">
        {items.map((i) => {
          const price = payment === "cash" ? i.cash : i.card;
          return (
            <div key={i.key} className="rounded-3xl border border-border bg-card p-4 shadow-soft">
              <div className="flex justify-between gap-3">
                <p className="font-display text-lg font-bold leading-tight">{i.name}</p>
                <button onClick={() => remove(i.key)} aria-label="Remover" className="text-muted-foreground">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                {i.details.map((d) => (
                  <li key={d}>• {d}</li>
                ))}
              </ul>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center rounded-full border border-border">
                  <button className="p-2" onClick={() => setQty(i.key, i.qty - 1)} aria-label="Menos">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold">{i.qty}</span>
                  <button className="p-2" onClick={() => setQty(i.key, i.qty + 1)} aria-label="Mais">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="font-bold text-primary">{brl(price * i.qty)}</span>
              </div>
            </div>
          );
        })}
      </div>

      <section className="space-y-2">
        <h2 className="font-bold">Forma de pagamento</h2>
        <div className="grid grid-cols-2 gap-2">
          {([
            ["cash", "Pix / Dinheiro"],
            ["card", "Cartão"],
          ] as const).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setPayment(k)}
              className={`rounded-2xl border-2 p-3 font-semibold ${payment === k ? "border-honey bg-honey-soft" : "border-border bg-card"}`}
            >
              {l}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Alguns itens têm preço diferente no cartão. O sinal de 50% é combinado pelo WhatsApp.</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold">Retirada ou entrega</h2>
        <div className="grid grid-cols-2 gap-2">
          {["Retirada na loja", "Entrega"].map((d) => (
            <button
              key={d}
              onClick={() => setDelivery(d)}
              className={`rounded-2xl border-2 p-3 font-semibold ${delivery === d ? "border-honey bg-honey-soft" : "border-border bg-card"}`}
            >
              {d}
            </button>
          ))}
        </div>
        {delivery === "Entrega" && <p className="text-xs text-muted-foreground">Taxa e disponibilidade de entrega são confirmadas pela loja.</p>}
      </section>

      <section className="space-y-3">
        <h2 className="font-bold">Seus dados</h2>
        {!user && (
          <p className="rounded-2xl bg-secondary p-3 text-sm">
            <Link to="/entrar" className="font-semibold text-primary underline">Entre ou crie sua conta</Link> para salvar seus dados e o histórico de pedidos.
          </p>
        )}
        <Input placeholder="Seu nome" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        <Input placeholder="Telefone / WhatsApp" type="tel" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} />
        {delivery === "Entrega" && (
          <Input placeholder="Endereço completo" value={address} maxLength={300} onChange={(e) => setAddress(e.target.value)} />
        )}
        <div>
          <label className="mb-1 block text-sm font-medium">Data desejada</label>
          <Input type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} />
          <p className="mt-1 text-xs text-muted-foreground">Seu pedido precisa de pelo menos {lead} {lead === 1 ? "dia" : "dias"} de antecedência.</p>
        </div>
        <Textarea placeholder="Observações gerais (opcional)" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </section>

      <section className="space-y-2 rounded-3xl bg-hero p-5 text-primary-foreground shadow-soft">
        <div className="flex justify-between text-sm opacity-90">
          <span>Sinal para confirmar (50%)</span>
          <span>{brl(total / 2)}</span>
        </div>
        <div className="flex justify-between text-2xl font-bold">
          <span className="font-display">Total</span>
          <span>{brl(total)}</span>
        </div>
        <Button onClick={send} className="mt-2 h-14 w-full rounded-2xl bg-whatsapp text-base text-whatsapp-foreground hover:bg-whatsapp/90">
          <MessageCircle className="h-5 w-5" /> Enviar pedido no WhatsApp
        </Button>
      </section>
    </div>
  );
}
