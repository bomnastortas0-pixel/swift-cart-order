import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { z } from "zod";
import { Check, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import tortaImg from "@/assets/torta.jpg";
import { contentImage, useSiteContent } from "@/lib/site-content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TORTA_SIZES, RECHEIOS, COBERTURAS_SIMPLES, CORES, brl } from "@/lib/menu";
import { useCart } from "@/lib/cart";
import { useProducts } from "@/lib/products";
import { isProductAvailable } from "@/lib/product-availability";

const CakePreview3D = lazy(() =>
  import("@/components/CakePreview3D").then((module) => ({ default: module.CakePreview3D })),
);

export const Route = createFileRoute("/monte-sua-torta")({
  validateSearch: z.object({
    modelo: z.enum(["simples", "color"]).optional(),
    returnTo: z.enum(["pedido-rapido", "carrinho"]).optional(),
  }),
  head: () => ({
    meta: [
      { title: "Monte sua torta — Bom nas Tortas" },
      {
        name: "description",
        content: "Escolha tamanho, massa, recheios, cores e frase da sua torta.",
      },
      { property: "og:title", content: "Monte sua torta — Bom nas Tortas" },
      { property: "og:description", content: "Personalize sua torta modelo Simples ou Color." },
    ],
  }),
  component: Builder,
});

function Step({
  n,
  title,
  children,
  hint,
}: {
  n: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
          {n}
        </span>
        <h2 className="text-lg font-bold">{title}</h2>
        {hint && <span className="ml-auto text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

function Builder() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { data: copy } = useSiteContent();
  const { add } = useCart();
  const [modelo, setModelo] = useState<"simples" | "color">(search.modelo ?? "simples");
  const [size, setSize] = useState(1);
  const [massa, setMassa] = useState<"Branca" | "Chocolate">("Branca");
  const [recheios, setRecheios] = useState<string[]>([]);
  const [cobertura, setCobertura] = useState(COBERTURAS_SIMPLES[0]);
  const [cores, setCores] = useState<string[]>([]);
  const [frase, setFrase] = useState("");
  const [obs, setObs] = useState("");

  const { data } = useProducts();
  const builderProduct = data?.find(
    (product) => product.builder === modelo && isProductAvailable(product),
  );
  const selectedVariant =
    builderProduct?.variants.find((variant) => variant.id === TORTA_SIZES[size]!.id) ??
    builderProduct?.variants[size];
  const priceOf = (m: "simples" | "color", i: number) => {
    const t = TORTA_SIZES[i]!;
    const p = data?.find((x) => x.builder === m && isProductAvailable(x));
    const v = p?.variants.find((x) => x.id === t.id) ?? p?.variants[i];
    return v ? v.cash : t[m];
  };
  const s = TORTA_SIZES[size]!;
  const extra = modelo === "color" && cores.length === 2 ? 5 : 0;
  const price = priceOf(modelo, size) + extra;

  const toggle = (list: string[], set: (v: string[]) => void, v: string, max: number) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : list.length < max ? [...list, v] : list);

  const submit = () => {
    if (!builderProduct || !selectedVariant) {
      toast.error("Os preços deste produto ainda não foram carregados. Tente novamente.");
      return;
    }
    if (recheios.length === 0) {
      toast.error("Escolha pelo menos 1 recheio");
      return;
    }
    if (modelo === "color" && cores.length === 0) {
      toast.error("Escolha pelo menos 1 cor");
      return;
    }
    const details = [
      `Tamanho ${s.label} (${s.desc})`,
      `Massa ${massa}`,
      `Recheios: ${recheios.join(" + ")}`,
      modelo === "simples"
        ? `Cobertura: ${cobertura}`
        : `Cores: ${cores.join(", ")}${extra ? ` (+${brl(extra)})` : ""}`,
    ];
    if (frase.trim()) details.push(`Frase: "${frase.trim()}"`);
    if (obs.trim()) details.push(`Obs: ${obs.trim()}`);
    add({
      productId: builderProduct.id,
      variantId: selectedVariant.id,
      ...(modelo === "color" ? { colorCount: cores.length } : {}),
      name: `Torta Modelo ${modelo === "simples" ? "Simples" : "Color"}`,
      details,
      cash: price,
      card: price,
      qty: 1,
      leadDays: 2,
    });
    toast.success("Torta adicionada ao carrinho!");
    navigate({ to: search.returnTo === "pedido-rapido" ? "/pedido-rapido" : "/carrinho" });
  };

  return (
    <div className="space-y-7 px-4 pb-32 pt-5">
      <div className="relative overflow-hidden rounded-3xl">
        <img
          src={contentImage(copy, "builder.image", tortaImg)}
          alt="Torta"
          className="h-40 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/90 to-transparent" />
        <div className="absolute bottom-4 left-5 text-primary-foreground">
          <h1 className="text-3xl font-extrabold">Monte sua torta</h1>
          <p className="font-script text-xl">do seu jeito!</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-full bg-secondary p-1">
        {(["simples", "color"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setModelo(m)}
            className={`rounded-full py-2.5 text-sm font-semibold transition-all ${modelo === m ? "bg-primary text-primary-foreground shadow-soft" : ""}`}
          >
            Modelo {m === "simples" ? "Simples" : "Color"}
          </button>
        ))}
      </div>

      <Suspense
        fallback={
          <div className="grid h-[290px] place-items-center rounded-[1.75rem] bg-honey-soft text-sm font-medium text-muted-foreground sm:h-[360px]">
            Preparando a prévia 3D da sua torta…
          </div>
        }
      >
        <CakePreview3D
          sizeIndex={size}
          massa={massa}
          fillings={recheios}
          finish={cobertura ?? COBERTURAS_SIMPLES[0] ?? "Toda branca"}
          model={modelo}
          colors={cores}
          phrase={frase}
        />
      </Suspense>

      <Step n={1} title="Tamanho">
        <div className="grid grid-cols-2 gap-2">
          {TORTA_SIZES.map((t, i) => (
            <button
              key={t.id}
              onClick={() => setSize(i)}
              className={`rounded-2xl border-2 p-3 text-left transition-all ${i === size ? "border-honey bg-honey-soft" : "border-border bg-card"}`}
            >
              <p className="font-semibold">{t.label}</p>
              <p className="text-[11px] text-muted-foreground">{t.desc}</p>
              <p className="mt-1 font-bold text-primary">{brl(priceOf(modelo, i))}</p>
            </button>
          ))}
        </div>
      </Step>

      <Step n={2} title="Massa">
        <div className="grid grid-cols-2 gap-2">
          {(["Branca", "Chocolate"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMassa(m)}
              className={`rounded-2xl border-2 p-3 font-semibold transition-all ${massa === m ? "border-honey bg-honey-soft" : "border-border bg-card"}`}
            >
              {m === "Branca" ? "Branca (neutra)" : "Chocolate"}
            </button>
          ))}
        </div>
        {massa === "Chocolate" && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <AlertCircle className="h-4 w-4" /> Massa de chocolate: encomende com pelo menos 24h.
          </p>
        )}
      </Step>

      <Step n={3} title="Recheios" hint={`${recheios.length}/2`}>
        <div className="space-y-2">
          {RECHEIOS.map((r) => {
            const on = recheios.includes(r.name);
            return (
              <button
                key={r.name}
                onClick={() => toggle(recheios, setRecheios, r.name, 2)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all ${on ? "border-primary bg-secondary" : "border-border bg-card"}`}
              >
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${on ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
                >
                  {on && <Check className="h-3.5 w-3.5" />}
                </span>
                <span>
                  <span className="font-semibold">{r.name}</span>
                  <span className="block text-xs text-muted-foreground">{r.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Step>

      {modelo === "simples" ? (
        <Step n={4} title="Cobertura grátis">
          <div className="flex flex-wrap gap-2">
            {COBERTURAS_SIMPLES.map((c) => (
              <button
                key={c}
                onClick={() => setCobertura(c)}
                className={`rounded-full border px-4 py-2 text-sm font-medium ${cobertura === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
              >
                {c}
              </button>
            ))}
          </div>
        </Step>
      ) : (
        <Step n={4} title="Cores" hint="até 2 · 2ª cor +R$5">
          <div className="grid grid-cols-5 gap-3">
            {CORES.map((c) => {
              const idx = cores.indexOf(c.name);
              return (
                <button
                  key={c.name}
                  onClick={() => toggle(cores, setCores, c.name, 2)}
                  className="flex flex-col items-center gap-1"
                >
                  <span
                    className={`relative h-12 w-12 rounded-full border-2 shadow-soft transition-transform ${idx >= 0 ? "scale-110 border-primary" : "border-border"}`}
                    style={{ background: c.color }}
                  >
                    {idx >= 0 && (
                      <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                        {idx + 1}
                      </span>
                    )}
                  </span>
                  <span className="text-[10px]">{c.name}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            1ª cor: torta · 2ª cor: acabamento. Cores escuras podem colorir a boca.
          </p>
        </Step>
      )}

      <Step n={5} title="Frase de brinde" hint="opcional">
        <Input
          placeholder='Ex: "Parabéns, Ana!"'
          maxLength={40}
          value={frase}
          onChange={(e) => setFrase(e.target.value)}
        />
      </Step>

      <Step n={6} title="Observações da torta" hint="opcional">
        <Textarea
          aria-label="Observações da torta"
          placeholder="Escreva aqui algum detalhe que devemos saber sobre a sua torta…"
          maxLength={300}
          value={obs}
          onChange={(e) => setObs(e.target.value)}
        />
      </Step>

      <div className="fixed inset-x-4 bottom-20 z-30 mx-auto max-w-xl">
        <Button onClick={submit} className="h-14 w-full rounded-2xl text-base shadow-soft">
          Adicionar ao carrinho · {brl(price)}
        </Button>
      </div>
    </div>
  );
}
