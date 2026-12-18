import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, Trash2, ShoppingBag, MessageCircle, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCart, type CartItem } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { FLYER_PRODUCTS, brl } from "@/lib/menu";
import { buildMessage, whatsappUrl } from "@/lib/whatsapp";
import { supabase } from "@/integrations/supabase/client";
import { LOCATIONS, TIMES, useLocationHours, isWithinHours, useBlockedDates } from "@/lib/locations";
import { MapPin, Clock, AlertTriangle } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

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
  landline: z.string().trim().min(8, "Informe seu telefone fixo").max(30),
  phone: z.string().trim().min(8, "Informe seu celular ou WhatsApp").max(30),
  address: z.string().trim().max(300).optional(),
});

function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Carrinho() {
  const { items, setQty, remove, clear } = useCart();
  const { user, profile } = useAuth();
  const [payment, setPayment] = useState<"cash" | "card">("cash");
  const [loc, setLoc] = useState(LOCATIONS[0]!.id);
  const [time, setTime] = useState("10:00");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [landline, setLandline] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState("");
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const { data: hours } = useLocationHours();
  const hoursOf = (id: string) => hours?.find((h) => h.id === id);
  const outOfHours = !isWithinHours(time, hoursOf(loc));

  useEffect(() => {
    if (profile) {
      setName((v) => v || profile.full_name || "");
      setPhone((v) => v || profile.phone || "");
      setLandline((v) => v || profile.landline || "");
    }
  }, [profile]);

  const lead = Math.max(1, ...items.map((i) => i.leadDays));
  const minDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + lead);
    return toISO(d);
  }, [lead]);
  const maxDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 365 + lead);
    return toISO(d);
  }, [lead]);
  const { data: blockedDates, isLoading: blockedDatesLoading, isError: blockedDatesError } = useBlockedDates(loc, minDate, maxDate);
  const blockedDateSet = new Set(blockedDates ?? []);
  useEffect(() => {
    if (!date || date < minDate) setDate(minDate);
  }, [minDate, date]);

  const hasCashOnlyItems = items.some((item) => item.card === null);
  useEffect(() => { if (hasCashOnlyItems && payment === "card") setPayment("cash"); }, [hasCashOnlyItems, payment]);
  const total = items.reduce((s, i) => s + (payment === "cash" ? i.cash : (i.card ?? i.cash)) * i.qty, 0);

  if (items.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center px-6 pt-20 text-center">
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
    if (!user) {
      sessionStorage.setItem("bnt-login-return-to", "/carrinho");
      toast.error("Faça login para finalizar sua compra.");
      window.location.assign("/entrar");
      return;
    }
    const parsed = schema.safeParse({ name, phone, landline });
    if (!parsed.success) { toast.error(parsed.error.issues[0]!.message); return; }
    if (blockedDatesLoading || blockedDatesError) { toast.error("Não foi possível verificar as datas de retirada. Tente novamente mais tarde."); return; }
    if (!date || blockedDateSet.has(date)) { toast.error("Escolha uma data disponível para esta unidade"); return; }
    if (date < minDate) { toast.error("Escolha uma data com a antecedência necessária"); return; }
    const whatsappWindow = window.open("about:blank", "_blank");
    const location = LOCATIONS.find((l) => l.id === loc)!;
    const allNotes = [outOfHours ? "⚠️ Horário fora do funcionamento — encomenda sujeita a aprovação" : "", notes.trim()].filter(Boolean).join(" | ");
    let orderNumber: number | undefined;
    let finalItems = items;
    let finalTotal = total;
    const hasFlyerProduct = items.some((item) => FLYER_PRODUCTS.some((product) => product.id === item.productId));
    if (user && !hasFlyerProduct) {
      if (items.some((item) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.productId) || !item.variantId)) {
        whatsappWindow?.close();
        toast.error("Seu carrinho contém produtos antigos. Remova-os e adicione novamente pelo cardápio atualizado.");
        return;
      }
      const { data: orderData, error } = await supabase.rpc("create_order_from_catalog", {
        _lines: items.map((item) => ({
          product_id: item.productId,
          variant_id: item.variantId,
          qty: item.qty,
          details: item.details.filter((detail) => !detail.startsWith("Refrigerante: ")),
          ...(item.colorCount === 1 || item.colorCount === 2 ? { color_count: item.colorCount } : {}),
          ...(item.beverageChoice ? { beverage_choice: item.beverageChoice } : {}),
        })),
        _payment: payment,
        _desired_date: date,
        _desired_time: time,
        _pickup_location: location.name,
        _customer_name: name.trim(),
        _customer_phone: phone.trim(),
        _customer_landline: landline.trim(),
        _notes: allNotes,
      });
      const order = orderData as unknown as { order_number: number; total: number; items: CartItem[] } | null;
      if (error || !order) {
        whatsappWindow?.close();
        toast.error(error?.message ? `Não foi possível registrar o pedido: ${error.message}` : "Não foi possível registrar o pedido.");
        return;
      }
      orderNumber = order.order_number;
      finalTotal = Number(order.total);
      finalItems = order.items;
    }
    const text = buildMessage({ items: finalItems, payment, name, phone, landline, location: `${location.name} – ${location.address}`, date, time, total: finalTotal, notes: allNotes, ...(orderNumber === undefined ? {} : { orderNumber }) });
    const target = whatsappUrl(text);
    if (whatsappWindow) whatsappWindow.location.href = target;
    else window.location.href = target;
    clear();
    toast.success(orderNumber ? `Pedido #${String(orderNumber).padStart(4, "0")} registrado. Confira e envie no WhatsApp.` : hasFlyerProduct ? "Pedido preparado com os itens do folheto. Confira e envie pelo WhatsApp para confirmação." : "Confira os dados e envie seu pedido pelo WhatsApp.");
  };

  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 pb-10 pt-5 sm:px-6 lg:grid-cols-2 lg:px-8">
      <h1 className="text-3xl font-extrabold lg:col-span-2">Seu pedido</h1>

      <div className="space-y-3">
        {items.map((i) => {
          const price = payment === "cash" ? i.cash : (i.card ?? i.cash);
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
              disabled={k === "card" && hasCashOnlyItems}
              onClick={() => setPayment(k)}
              className={`rounded-2xl border-2 p-3 font-semibold ${payment === k ? "border-honey bg-honey-soft" : "border-border bg-card"} ${k === "card" && hasCashOnlyItems ? "cursor-not-allowed opacity-50" : ""}`}
            >
              {l}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{hasCashOnlyItems ? "Este pedido inclui itens com preço publicado somente para Pix/dinheiro; cartão indisponível." : "Alguns itens têm preço diferente no cartão. O sinal de 50% é combinado pelo WhatsApp."}</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold">Onde você vai retirar?</h2>
        {LOCATIONS.map((l) => (
          <button
            key={l.id}
            onClick={() => setLoc(l.id)}
            className={`flex w-full gap-3 rounded-2xl border-2 p-4 text-left ${loc === l.id ? "border-honey bg-honey-soft" : "border-border bg-card"}`}
          >
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <span>
              <span className="block font-semibold">{l.name}</span>
              <span className="block text-sm">{l.address}</span>
              {hoursOf(l.id) && (
                <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-primary">
                  <Clock className="h-3.5 w-3.5" /> {hoursOf(l.id)!.open_time} às {hoursOf(l.id)!.close_time}
                  {hoursOf(l.id)!.note && <span className="font-normal text-muted-foreground">· {hoursOf(l.id)!.note}</span>}
                </span>
              )}
              {loc === l.id && <span className="mt-1 block text-xs text-muted-foreground">{l.ref}</span>}
            </span>
          </button>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-bold">Seus dados</h2>
        {!user && (
          <div className="rounded-2xl border border-honey bg-honey-soft p-3 text-sm">
            <p className="font-semibold">Para comprar, você precisa entrar ou criar uma conta.</p>
            <Link
              to="/entrar"
              onClick={() => sessionStorage.setItem("bnt-login-return-to", "/carrinho")}
              className="mt-2 inline-block font-semibold text-primary underline"
            >
              Entrar para continuar com o pedido
            </Link>
          </div>
        )}
        <Input placeholder="Seu nome completo" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        <Input placeholder="Telefone fixo" aria-label="Telefone fixo" type="tel" value={landline} maxLength={30} onChange={(e) => setLandline(e.target.value)} />
        <Input placeholder="Celular / WhatsApp" aria-label="Celular / WhatsApp" type="tel" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} />
        <div>
          <label className="mb-1 block text-sm font-medium">Data e horário de retirada</label>
          <div className="grid grid-cols-2 gap-2">
            <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="justify-start overflow-hidden"><CalendarDays className="mr-2 h-4 w-4 shrink-0" />{date ? new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR") : "Escolher data"}</Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={date ? new Date(`${date}T12:00:00`) : undefined}
                  onSelect={(selected) => { if (selected) { setDate(toISO(selected)); setDatePickerOpen(false); } }}
                  disabled={(day) => { const key = toISO(day); return key < minDate || key > maxDate || blockedDateSet.has(key); }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            <select value={time} onChange={(e) => setTime(e.target.value)} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm">
              {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          {outOfHours && (
            <p role="alert" className="mt-2 flex gap-2 rounded-2xl border-2 border-destructive/40 bg-destructive/10 p-3 text-sm font-semibold text-destructive">
              <AlertTriangle className="h-5 w-5 shrink-0" /> Horário fora do funcionamento: encomenda sujeita a aprovação.
            </p>
          )}
          {blockedDateSet.has(date) && <p role="alert" className="text-xs font-semibold text-destructive">Essa data está bloqueada para {LOCATIONS.find((location) => location.id === loc)?.name ?? "a unidade escolhida"}. Escolha outra.</p>}
          {blockedDatesError && <p role="alert" className="text-xs font-semibold text-destructive">Não foi possível consultar bloqueios de data.</p>}
          {blockedDatesLoading && <p className="text-xs text-muted-foreground">Verificando disponibilidade de datas…</p>}
          <p className="mt-1 text-xs text-muted-foreground">Seu pedido precisa de pelo menos {lead} {lead === 1 ? "dia" : "dias"} de antecedência.</p>
        </div>
        <Textarea placeholder="Observações gerais (opcional)" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </section>

      <section className="space-y-2 rounded-3xl bg-hero p-5 text-primary-foreground shadow-soft lg:col-span-2">
        <div className="flex justify-between text-sm opacity-90">
          <span>Sinal para confirmar (50%)</span>
          <span>{brl(total / 2)}</span>
        </div>
        <div className="flex justify-between text-2xl font-bold">
          <span className="font-display">Total</span>
          <span>{brl(total)}</span>
        </div>
        {user ? (
          <Button disabled={blockedDatesLoading || blockedDatesError || blockedDateSet.has(date)} onClick={send} className="mt-2 h-14 w-full rounded-2xl bg-whatsapp text-base text-whatsapp-foreground hover:bg-whatsapp/90">
            <MessageCircle className="h-5 w-5" /> Enviar pedido no WhatsApp
          </Button>
        ) : (
          <Link
            to="/entrar"
            onClick={() => sessionStorage.setItem("bnt-login-return-to", "/carrinho")}
            className="mt-2 flex h-14 w-full items-center justify-center rounded-2xl bg-primary text-base font-semibold text-primary-foreground"
          >
            Entrar para comprar
          </Link>
        )}
      </section>
    </div>
  );
}
