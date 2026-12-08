import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, HandCoins, MapPin } from "lucide-react";
import { CATEGORIES, brl } from "@/lib/menu";
import { useProducts, toProduct } from "@/lib/products";
import { contentImage, contentValue, useSiteContent } from "@/lib/site-content";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Bom nas Tortas — Faça seu pedido" },
      {
        name: "description",
        content:
          "Tortas, docinhos, salgados, pães e kits festa. Monte seu pedido e envie direto pelo WhatsApp.",
      },
      { property: "og:title", content: "Bom nas Tortas — Faça seu pedido" },
      {
        property: "og:description",
        content: "Tortas, docinhos, salgados e kits festa com pedido direto no WhatsApp.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: products } = useProducts();
  const { data: copy } = useSiteContent();
  const t = (k: string, f: string) => contentValue(copy, k, f);
  const kits = (products ?? []).filter((p) => p.active && p.category === "kits").map(toProduct);
  const categories = CATEGORIES.map((c) => ({
    ...c,
    name: t(`category.${c.id}.name`, c.name),
    tagline: t(`category.${c.id}.tagline`, c.tagline),
    image: contentImage(copy, `category.${c.id}.image`, c.image),
  }));

  return (
    <div className="space-y-12 pb-8">
      <section className="animate-enter px-4 pt-5">
        <div className="overflow-hidden rounded-[2rem] bg-card shadow-soft transition-shadow duration-300 hover:shadow-xl">
          <img
            src={contentImage(copy, "home.hero.image", CATEGORIES[0]!.image)}
            alt="Torta artesanal Bom nas Tortas"
            width={1024}
            height={1024}
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="space-y-4 p-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              {t("home.hero.badge", "Desde 2009")}
            </p>
            <h1 className="text-4xl font-bold leading-tight text-primary">
              {t("home.hero.title", "Sabor que celebra")}{" "}
              <span className="block font-script text-5xl font-semibold text-accent">
                {t("home.hero.highlight", "cada momento")}
              </span>
            </h1>
            <p className="mx-auto max-w-xs text-sm text-muted-foreground">
              {t(
                "home.hero.description",
                "Monte seu pedido em minutos e envie direto pelo WhatsApp.",
              )}
            </p>
            <Link
              to="/cardapio"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 font-semibold text-primary-foreground transition-transform active:scale-95"
            >
              {t("home.hero.cta", "Fazer pedido")} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4">
        <h2 className="mb-4 text-center text-2xl font-bold">
          {t("home.categories.heading", "O que vai ser hoje?")}
        </h2>
        <div className="grid grid-cols-2 gap-4">
          {categories.map((c, index) => (
            <Link
              key={c.id}
              to="/cardapio"
              search={{ cat: c.id }}
              style={{ animationDelay: `${index * 65}ms` }}
              className="animate-enter group rounded-3xl p-1 text-center transition-transform duration-200 hover:-translate-y-1 active:scale-[0.98]"
            >
              <div className="overflow-hidden rounded-3xl shadow-soft">
                <img
                  src={c.image}
                  alt={c.name}
                  loading="lazy"
                  className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <p className="mt-2 font-display text-base font-bold">{c.name}</p>
              <p className="text-xs text-muted-foreground">{c.tagline}</p>
            </Link>
          ))}
        </div>
      </section>

      {kits.length > 0 && (
        <section className="px-4">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-2xl font-bold">{t("home.kits.heading", "Kits Festa")}</h2>
            <Link
              to="/cardapio"
              search={{ cat: "kits" }}
              className="text-sm font-semibold text-primary"
            >
              {t("home.kits.link", "Ver todos")}
            </Link>
          </div>
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {kits.map((p) => (
              <Link
                key={p.id}
                to="/cardapio"
                search={{ cat: "kits" }}
                className="w-48 shrink-0 snap-start overflow-hidden rounded-3xl bg-card shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-lg active:scale-[0.98]"
              >
                <img
                  src={p.image}
                  alt={p.name}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="p-3">
                  <p className="font-display font-bold leading-tight">{p.name}</p>
                  <p className="mt-1 font-semibold text-primary">{brl(p.variants[0]?.cash ?? 0)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-4 space-y-4 rounded-[2rem] border border-border bg-card p-6">
        <div className="flex gap-3">
          <CalendarClock className="h-5 w-5 shrink-0 text-accent" />
          <p className="text-sm">
            <b>{t("home.notice.leadTitle", "Antecedência:")}</b>{" "}
            {t("home.notice.lead", "tortas 1 a 2 dias · docinhos, pães e salgadas 2 a 3 dias.")}
          </p>
        </div>
        <div className="flex gap-3">
          <HandCoins className="h-5 w-5 shrink-0 text-accent" />
          <p className="text-sm">
            <b>{t("home.notice.depositTitle", "Sinal de 50%")}</b>{" "}
            {t("home.notice.deposit", "do valor para confirmar o pedido.")}
          </p>
        </div>
        <div className="flex gap-3">
          <MapPin className="h-5 w-5 shrink-0 text-accent" />
          <p className="text-sm">
            <b>Retirada:</b> Bistrô Itaúna ou Padaria do Miguel.
          </p>
        </div>
        <Link to="/informacoes" className="block text-sm font-semibold text-primary">
          {t("home.notice.link", "Ver todas as informações →")}
        </Link>
      </section>
    </div>
  );
}
