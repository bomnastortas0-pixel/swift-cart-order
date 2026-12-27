import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProductSheet } from "@/components/ProductSheet";
import { useCart, type CartItem } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { toProduct, useProducts } from "@/lib/products";
import { isProductAvailable } from "@/lib/product-availability";
import { brl, type Product } from "@/lib/menu";
import {
  LOCATIONS,
  TIMES,
  isWithinHours,
  useBlockedDates,
  useLocationHours,
} from "@/lib/locations";
import { supabase } from "@/integrations/supabase/client";
import { buildMessage, whatsappUrl } from "@/lib/whatsapp";

export const Route = createFileRoute("/pedido-rapido")({
  head: () => ({
    meta: [
      { title: "Pedido rápido — Bom nas Tortas" },
      {
        name: "description",
        content: "Escolha kits, tortas e salgados, personalize e faça seu pedido rapidamente.",
      },
      { property: "og:title", content: "Pedido rápido — Bom nas Tortas" },
      {
        property: "og:description",
        content: "Monte seu pedido de kits, tortas e salgados pelo celular.",
      },
    ],
  }),
  component: PedidoRapido,
});

const QUICK_CATEGORIES = [
  { id: "kits", label: "Kits" },
  { id: "tortas", label: "Bolos e tortas" },
  { id: "salgados", label: "Salgados" },
] as const;

const QUICK_DRAFT_KEY = "bnt-quick-order-form";
const customerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(100),
  phone: z.string().trim().min(8, "Informe um telefone válido").max(30),
  landline: z.string().trim().max(30),
});

type QuickDraft = {
  name: string;
  phone: string;
  landline: string;
  date: string;
  time: string;
  location: string;
  payment: "cash" | "card";
  notes: string;
};

function localDatePlus(days: number) {
  const value = new Date();
  value.setDate(value.getDate() + days);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function PedidoRapido() {
  const { items, setQty, remove, clear } = useCart();
  const { user, profile, loading: authLoading } = useAuth();
  const { data: products, isLoading: productsLoading } = useProducts();
  const { data: hours } = useLocationHours();
  const [category, setCategory] = useState<(typeof QUICK_CATEGORIES)[number]["id"]>("kits");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draft, setDraft] = useState<QuickDraft>({
    name: "",
    phone: "",
    landline: "",
    date: "",
    time: "10:00",
    location: LOCATIONS[0]!.name,
    payment: "cash",
    notes: "",
  });

  const leadDays = Math.max(1, ...items.map((item) => item.leadDays));
  const minDate = useMemo(() => localDatePlus(leadDays), [leadDays]);
  const maxDate = useMemo(() => localDatePlus(365 + leadDays), [leadDays]);
  const {
    data: blockedDates,
    isLoading: blockedLoading,
    isError: blockedError,
  } = useBlockedDates(
    LOCATIONS.find((location) => location.name === draft.location)?.id ?? "",
    minDate,
    maxDate,
  );
  const blockedSet = new Set(blockedDates ?? []);
  const unit = LOCATIONS.find((location) => location.name === draft.location) ?? LOCATIONS[0]!;
  const unitHours = hours?.find((entry) => entry.id === unit.id);
  const outsideHours = !isWithinHours(draft.time, unitHours);
  const cardUnavailable = items.some((item) => item.card === null);
  const total = items.reduce(
    (sum, item) =>
      sum + (draft.payment === "cash" ? item.cash : (item.card ?? item.cash)) * item.qty,
    0,
  );
  const categoryProducts = (products ?? [])
    .filter(
      (product) => product.active && product.category === category && isProductAvailable(product),
    )
    .map(toProduct);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(QUICK_DRAFT_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<QuickDraft>;
        setDraft((current) => ({ ...current, ...parsed }));
      }
    } catch {
      sessionStorage.removeItem(QUICK_DRAFT_KEY);
    }
    setDraftLoaded(true);
  }, []);

  useEffect(() => {
    if (!draftLoaded) return;
    sessionStorage.setItem(QUICK_DRAFT_KEY, JSON.stringify(draft));
  }, [draft, draftLoaded]);

  useEffect(() => {
    if (!draftLoaded || !profile) return;
    setDraft((current) => ({
      ...current,
      name: current.name || profile.full_name || "",
      phone: current.phone || profile.phone || "",
      landline: current.landline || profile.landline || "",
    }));
  }, [draftLoaded, profile]);

  useEffect(() => {
    if (!draftLoaded) return;
    setDraft((current) =>
      !current.date || current.date < minDate ? { ...current, date: minDate } : current,
    );
  }, [draftLoaded, minDate]);

  useEffect(() => {
    if (cardUnavailable && draft.payment === "card")
      setDraft((current) => ({ ...current, payment: "cash" }));
  }, [cardUnavailable, draft.payment]);

  const updateDraft = <K extends keyof QuickDraft>(key: K, value: QuickDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const placeOrder = async () => {
    if (saving) return;
    if (!user) {
      sessionStorage.setItem("bnt-login-return-to", "/pedido-rapido");
      toast.error("Entre na sua conta para registrar e enviar o pedido.");
      window.location.assign("/entrar");
      return;
    }
    if (!items.length) {
      toast.error("Escolha pelo menos um produto para continuar.");
      return;
    }
    if (items.some((item) => item.qty < 1 || item.qty > 99 || !Number.isInteger(item.qty))) {
      toast.error("A quantidade de cada item deve ser de 1 a 99.");
      return;
    }
    const customer = customerSchema.safeParse(draft);
    if (!customer.success) {
      toast.error(customer.error.issues[0]?.message ?? "Confira seus dados.");
      return;
    }
    if (draft.landline.trim() && draft.landline.replace(/\D/g, "").length < 8) {
      toast.error("O telefone fixo deve ter pelo menos 8 dígitos, ou deixe o campo vazio.");
      return;
    }
    if (!draft.date || draft.date < minDate || blockedSet.has(draft.date)) {
      toast.error("Escolha uma data disponível que respeite a antecedência dos produtos.");
      return;
    }
    if (blockedLoading || blockedError) {
      toast.error("Não foi possível verificar as datas de retirada. Tente novamente.");
      return;
    }
    if (!draft.location || !TIMES.includes(draft.time)) {
      toast.error("Escolha a unidade e o horário de retirada.");
      return;
    }
    if (draft.notes.length > 500) {
      toast.error("As observações podem ter até 500 caracteres.");
      return;
    }
    if (total <= 0) {
      toast.error("Confira os preços dos produtos escolhidos.");
      return;
    }

    const whatsappWindow = window.open("about:blank", "_blank");
    const notes = [
      outsideHours ? "Horário fora do funcionamento — encomenda sujeita a aprovação" : "",
      draft.notes.trim(),
    ]
      .filter(Boolean)
      .join(" | ");
    setSaving(true);
    const { data, error } = await supabase.rpc("create_order_from_catalog", {
      _lines: items.map((item) => ({
        product_id: item.productId,
        variant_id: item.variantId,
        qty: item.qty,
        details: item.details.filter((detail) => !detail.startsWith("Refrigerante: ")),
        ...(item.colorCount === 1 || item.colorCount === 2 ? { color_count: item.colorCount } : {}),
        ...(item.beverageChoice ? { beverage_choice: item.beverageChoice } : {}),
      })),
      _payment: draft.payment,
      _desired_date: draft.date,
      _desired_time: draft.time,
      _pickup_location: draft.location,
      _customer_name: customer.data.name,
      _customer_phone: customer.data.phone,
      _customer_landline: customer.data.landline,
      _notes: notes,
    });
    setSaving(false);

    const order = data as unknown as {
      order_number: number;
      total: number;
      items: CartItem[];
    } | null;
    if (error || !order) {
      whatsappWindow?.close();
      toast.error(
        error?.message
          ? `Não foi possível registrar: ${error.message}`
          : "Não foi possível registrar o pedido.",
      );
      return;
    }

    const message = buildMessage({
      items: order.items,
      payment: draft.payment,
      name: customer.data.name,
      phone: customer.data.phone,
      landline: customer.data.landline,
      location: `${unit.name} – ${unit.address}`,
      date: draft.date,
      time: draft.time,
      total: Number(order.total),
      notes,
      orderNumber: order.order_number,
    });
    const destination = whatsappUrl(message);
    clear();
    sessionStorage.removeItem(QUICK_DRAFT_KEY);
    toast.success(
      `Pedido #${String(order.order_number).padStart(4, "0")} registrado. Confira e envie no WhatsApp.`,
    );
    if (whatsappWindow) whatsappWindow.location.href = destination;
    else window.location.href = destination;
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl space-y-6 px-4 pb-12 pt-5 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
          <ArrowLeft className="h-4 w-4" /> Voltar ao site
        </Link>
        <Link
          to="/carrinho"
          className="inline-flex items-center gap-2 rounded-full bg-honey-soft px-4 py-2 text-sm font-bold text-primary"
        >
          <ShoppingBag className="h-4 w-4" /> Meu pedido (
          {items.reduce((sum, item) => sum + item.qty, 0)})
        </Link>
      </div>

      <header className="rounded-3xl bg-hero p-5 text-center text-primary-foreground shadow-soft sm:p-7">
        <img
          src="/logo-bom-nas-tortas.png"
          alt="Bom nas Tortas"
          width={220}
          height={152}
          className="mx-auto h-24 w-auto max-w-[200px] object-contain"
        />
        <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Pedido rápido</h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-primary-foreground/85 sm:text-base">
          Escolha kits, bolos e salgados, personalize os itens e agende sua retirada.
        </p>
      </header>

      {!authLoading && !user && (
        <section className="rounded-2xl border border-honey bg-honey-soft p-4 text-sm">
          <p className="font-bold">Para registrar o pedido, entre na sua conta.</p>
          <p className="mt-1 text-muted-foreground">
            Você pode montar o pedido agora; seus itens e dados temporários ficam salvos neste
            navegador durante o login.
          </p>
          <Link
            to="/entrar"
            onClick={() => sessionStorage.setItem("bnt-login-return-to", "/pedido-rapido")}
            className="mt-2 inline-block font-bold text-primary underline"
          >
            Entrar ou criar conta
          </Link>
        </section>
      )}

      <section className="space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary/70">
            Escolha os produtos
          </p>
          <h2 className="font-display text-2xl font-extrabold">O que vai no seu pedido?</h2>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {QUICK_CATEGORIES.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setCategory(entry.id)}
              className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold ${category === entry.id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
            >
              {entry.label}
            </button>
          ))}
        </div>
        {productsLoading ? (
          <p className="rounded-2xl bg-secondary p-6 text-center text-sm text-muted-foreground">
            Carregando produtos…
          </p>
        ) : categoryProducts.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categoryProducts.map((product) => {
              const lowest = product.variants.length
                ? Math.min(...product.variants.map((variant) => variant.cash))
                : 0;
              const card = (
                <>
                  <img
                    src={product.image}
                    alt=""
                    className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display font-bold">{product.name}</span>
                    <span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">
                      {product.desc}
                    </span>
                    <span className="mt-2 block text-sm font-extrabold text-primary">
                      A partir de {brl(lowest)}
                    </span>
                  </span>
                  <Plus className="h-5 w-5 shrink-0 text-primary" />
                </>
              );
              const className =
                "flex min-h-28 w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left shadow-sm transition hover:border-honey hover:shadow-soft";
              return product.builder ? (
                <Link
                  key={product.id}
                  to="/monte-sua-torta"
                  search={{ modelo: product.builder, returnTo: "pedido-rapido" }}
                  className={className}
                >
                  {card}
                </Link>
              ) : (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setSelectedProduct(product)}
                  className={className}
                >
                  {card}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Nenhum produto disponível nesta categoria no momento.
          </p>
        )}
      </section>

      <section className="grid gap-5 lg:grid-cols-[1fr_0.9fr]">
        <div className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5">
          <h2 className="font-display text-xl font-extrabold">Itens do pedido</h2>
          {!items.length ? (
            <p className="rounded-2xl bg-secondary/70 p-5 text-center text-sm text-muted-foreground">
              Toque em um produto para escolher tamanho, sabores e personalização.
            </p>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const price = draft.payment === "cash" ? item.cash : (item.card ?? item.cash);
                return (
                  <article key={item.key} className="rounded-2xl border border-border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold">{item.name}</h3>
                        <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                          {item.details.map((detail, index) => (
                            <li key={`${item.key}-${index}`}>{detail}</li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(item.key)}
                        aria-label={`Remover ${item.name}`}
                        className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-border">
                        <button
                          type="button"
                          className="p-2"
                          aria-label={`Diminuir ${item.name}`}
                          onClick={() => setQty(item.key, item.qty - 1)}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold">{item.qty}</span>
                        <button
                          type="button"
                          className="p-2"
                          aria-label={`Aumentar ${item.name}`}
                          onClick={() => setQty(item.key, item.qty + 1)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-bold text-primary">{brl(price * item.qty)}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <section className="space-y-4 rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary/70">
              Para concluir
            </p>
            <h2 className="font-display text-xl font-extrabold">Seus dados</h2>
          </div>
          <Input
            placeholder="Nome completo"
            aria-label="Nome completo"
            maxLength={100}
            value={draft.name}
            onChange={(event) => updateDraft("name", event.target.value)}
          />
          <Input
            placeholder="Celular / WhatsApp"
            aria-label="Celular ou WhatsApp"
            type="tel"
            maxLength={30}
            value={draft.phone}
            onChange={(event) => updateDraft("phone", event.target.value)}
          />
          <Input
            placeholder="Telefone fixo (opcional)"
            aria-label="Telefone fixo opcional"
            type="tel"
            maxLength={30}
            value={draft.landline}
            onChange={(event) => updateDraft("landline", event.target.value)}
          />
          <div className="space-y-2">
            <label className="block text-sm font-semibold">Local da retirada</label>
            <select
              value={draft.location}
              onChange={(event) => updateDraft("location", event.target.value)}
              className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
            >
              {LOCATIONS.map((location) => (
                <option key={location.id} value={location.name}>
                  {location.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-semibold">Data e horário</label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                aria-label="Data de retirada"
                min={minDate}
                max={maxDate}
                value={draft.date}
                onChange={(event) => updateDraft("date", event.target.value)}
              />
              <select
                value={draft.time}
                onChange={(event) => updateDraft("time", event.target.value)}
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                {TIMES.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-muted-foreground">
              Antecedência mínima: {leadDays} {leadDays === 1 ? "dia" : "dias"}.
            </p>
            {blockedLoading && (
              <p className="text-xs text-muted-foreground">Verificando disponibilidade…</p>
            )}
            {blockedError && (
              <p role="alert" className="text-xs font-semibold text-destructive">
                Não foi possível verificar bloqueios de data.
              </p>
            )}
            {blockedSet.has(draft.date) && (
              <p role="alert" className="text-xs font-semibold text-destructive">
                Esta data está bloqueada para a unidade escolhida.
              </p>
            )}
            {outsideHours && (
              <p role="status" className="text-xs font-semibold text-amber-800">
                Horário fora do funcionamento; a encomenda ficará sujeita à aprovação da equipe.
              </p>
            )}
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-semibold">Forma de pagamento</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateDraft("payment", "cash")}
                className={`rounded-xl border-2 p-3 text-sm font-semibold ${draft.payment === "cash" ? "border-honey bg-honey-soft" : "border-border"}`}
              >
                Pix / Dinheiro
              </button>
              <button
                type="button"
                disabled={cardUnavailable}
                onClick={() => updateDraft("payment", "card")}
                className={`rounded-xl border-2 p-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${draft.payment === "card" ? "border-honey bg-honey-soft" : "border-border"}`}
              >
                Cartão
              </button>
            </div>
          </div>
          <Textarea
            placeholder="Observações (opcional)"
            maxLength={500}
            value={draft.notes}
            onChange={(event) => updateDraft("notes", event.target.value)}
          />
          <div className="rounded-2xl bg-secondary/70 p-4">
            <div className="flex justify-between text-sm">
              <span>Itens</span>
              <span>{items.reduce((sum, item) => sum + item.qty, 0)}</span>
            </div>
            <div className="mt-2 flex justify-between text-xl font-extrabold">
              <span>Total</span>
              <span>{brl(total)}</span>
            </div>
          </div>
          <Button
            type="button"
            onClick={() => void placeOrder()}
            disabled={saving || blockedLoading || blockedError || blockedSet.has(draft.date)}
            className="h-12 w-full rounded-xl text-base font-bold"
          >
            {saving
              ? "Registrando pedido…"
              : user
                ? "Registrar pedido e continuar no WhatsApp"
                : "Entrar para enviar o pedido"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            O pedido só é registrado depois que você entrar na sua conta.
          </p>
        </section>
      </section>

      <ProductSheet product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </main>
  );
}
