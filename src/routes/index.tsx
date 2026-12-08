import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, HandCoins, Sparkles } from "lucide-react";
import { CATEGORIES, brl } from "@/lib/menu";
import { useProducts, toProduct } from "@/lib/products";
import { contentImage, contentValue, useSiteContent } from "@/lib/site-content";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Bom nas Tortas — Faça seu pedido" },
      { name: "description", content: "Tortas, docinhos, salgados, pães e kits festa. Monte seu pedido e envie direto pelo WhatsApp." },
      { property: "og:title", content: "Bom nas Tortas — Faça seu pedido" },
      { property: "og:description", content: "Tortas, docinhos, salgados e kits festa com pedido direto no WhatsApp." },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: products } = useProducts();
  const { data: copy } = useSiteContent();
  const kits = (products ?? []).filter((p) => p.active && p.category === "kits").map(toProduct);
  const categories = CATEGORIES.map((category) => ({
    ...category,
    name: contentValue(copy, `category.${category.id}.name`, category.name),
    tagline: contentValue(copy, `category.${category.id}.tagline`, category.tagline),
    image: contentImage(copy, `category.${category.id}.image`, category.image),
  }));
  return (
    <div className="space-y-8 pb-6">
      <section className="relative mx-4 mt-4 overflow-hidden rounded-[2rem] bg-hero text-primary-foreground shadow-soft">
        <img src={contentImage(copy, "home.hero.image", CATEGORIES[0]!.image)} alt="Torta artesanal Bom nas Tortas" width={1024} height={1024} className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="relative space-y-4 p-7 pt-16">
          <span className="inline-flex items-center gap-1 rounded-full bg-honey px-3 py-1 text-xs font-semibold text-accent-foreground">
            <Sparkles className="h-3 w-3" /> {contentValue(copy, "home.hero.badge", "Desde 2009")}
          </span>
          <h1 className="text-4xl font-extrabold leading-[1.05]">
            {contentValue(copy, "home.hero.title", "Sabor que celebra")} <span className="font-script text-5xl font-semibold text-honey">{contentValue(copy, "home.hero.highlight", "cada momento")}</span>
          </h1>
          <p className="max-w-xs text-sm opacity-90">{contentValue(copy, "home.hero.description", "Monte seu pedido em minutos e envie direto pelo WhatsApp.")}</p>
          <Link
            to="/cardapio"
            className="inline-flex items-center gap-2 rounded-full bg-honey px-6 py-3 font-semibold text-accent-foreground"
          >
            {contentValue(copy, "home.hero.cta", "Fazer pedido")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="px-4">
        <h2 className="mb-3 text-xl font-bold">{contentValue(copy, "home.categories.heading", "O que vai ser hoje?")}</h2>
        <div className="grid grid-cols-2 gap-3">
          {categories.map((c, i) => (
            <Link
              key={c.id}
              to="/cardapio"
              search={{ cat: c.id }}
              className={`group relative overflow-hidden rounded-3xl shadow-soft ${i === 0 ? "col-span-2 h-40" : "h-36"}`}
            >
              <img src={c.image} alt={c.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/30 to-transparent" />
              <div className="absolute bottom-3 left-4 text-primary-foreground">
                <p className="font-display text-lg font-bold">{c.name}</p>
                <p className="text-xs opacity-90">{c.tagline}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-4 grid gap-3 rounded-3xl bg-honey-soft p-5">
        <div className="flex gap-3">
          <CalendarClock className="h-5 w-5 shrink-0 text-primary" />
          <p className="text-sm"><b>{contentValue(copy, "home.notice.leadTitle", "Antecedência:")}</b> {contentValue(copy, "home.notice.lead", "tortas 1 a 2 dias · docinhos, pães e salgadas 2 a 3 dias.")}</p>
        </div>
        <div className="flex gap-3">
          <HandCoins className="h-5 w-5 shrink-0 text-primary" />
          <p className="text-sm"><b>{contentValue(copy, "home.notice.depositTitle", "Sinal de 50%")}</b> {contentValue(copy, "home.notice.deposit", "do valor para confirmar o pedido.")}</p>
        </div>
        <Link to="/informacoes" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
          {contentValue(copy, "home.notice.link", "Ver todas as informações →")}
        </Link>
      </section>

      <section className="px-4">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-xl font-bold">{contentValue(copy, "home.kits.heading", "Kits Festa")}</h2>
          <Link to="/cardapio" search={{ cat: "kits" }} className="text-sm font-semibold text-primary">{contentValue(copy, "home.kits.link", "Ver todos")}</Link>
        </div>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
          {kits.map((p) => (
            <Link
              key={p.id}
              to="/cardapio"
              search={{ cat: "kits" }}
              className="w-56 shrink-0 snap-start rounded-3xl border border-border bg-card p-4 shadow-soft"
            >
              <p className="font-display text-lg font-bold">{p.name}</p>
              <p className="line-clamp-2 text-xs text-muted-foreground">{p.items?.join(" • ") ?? p.desc}</p>
              <p className="mt-2 font-bold text-primary">{brl(p.variants[0]?.cash ?? 0)}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
