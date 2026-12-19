import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  CalendarClock,
  CakeSlice,
  Gift,
  HandCoins,
  MapPin,
  ShoppingBasket,
  Sparkles,
} from "lucide-react";
import { CATEGORIES, FLYER_PRODUCTS, brl } from "@/lib/menu";
import { useProducts, toProduct } from "@/lib/products";
import { isProductAvailable } from "@/lib/product-availability";
import { contentImage, contentValue, useSiteContent } from "@/lib/site-content";
import { useHomeItems } from "@/lib/home";
import { LOCATIONS } from "@/lib/locations";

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
  const { data: homeItems } = useHomeItems();
  const t = (key: string, fallback: string) => contentValue(copy, key, fallback);
  const allDatabaseProducts = products ?? [];
  const knownProductIds = new Set(allDatabaseProducts.map((product) => toProduct(product).id));
  const databaseShowcase = allDatabaseProducts
    .filter((product) => isProductAvailable(product))
    .slice(0, 6)
    .map(toProduct);
  const showcase = databaseShowcase.length
    ? databaseShowcase
    : FLYER_PRODUCTS.filter(
        (product) => product.category === "kits" && !knownProductIds.has(product.id),
      ).slice(0, 6);
  const categories = CATEGORIES.map((category) => ({
    ...category,
    name: t(`category.${category.id}.name`, category.name),
    tagline: t(`category.${category.id}.tagline`, category.tagline),
    image: contentImage(copy, `category.${category.id}.image`, category.image),
  }));
  const now = Date.now();
  const promotion = (homeItems ?? []).find(
    (item) =>
      item.kind === "promo" &&
      item.active &&
      (!item.starts_at || Date.parse(item.starts_at) <= now) &&
      (!item.ends_at || Date.parse(item.ends_at) > now),
  );
  const heroImage = contentImage(copy, "home.hero.image", CATEGORIES[0]!.image);
  const quickLinks = [
    { label: "Ver cardápio", detail: "Todos os produtos", search: {}, icon: ShoppingBasket },
    { label: "Tortas", detail: "Monte do seu jeito", search: { cat: "tortas" }, icon: CakeSlice },
    {
      label: "Kits festa",
      detail: "Sua comemoração completa",
      search: { cat: "kits" },
      icon: Gift,
    },
  ];

  return (
    <div className="space-y-12 pb-12 sm:space-y-14 lg:space-y-16">
      <section className="animate-enter px-0 pt-2 sm:px-5 lg:pt-5">
        <div className="relative isolate min-h-[29rem] overflow-hidden sm:rounded-[2rem] lg:min-h-[34rem]">
          <img
            src={heroImage}
            alt=""
            width={1600}
            height={900}
            fetchPriority="high"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#2f2018]/95 via-[#2f2018]/60 to-[#2f2018]/10 md:bg-gradient-to-r md:from-[#2f2018]/95 md:via-[#2f2018]/65 md:to-[#2f2018]/5" />
          <div className="flex min-h-[29rem] items-end px-6 pb-9 pt-24 sm:px-10 sm:pb-12 lg:min-h-[34rem] lg:items-center lg:px-16">
            <div className="max-w-2xl text-background">
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-honey/50 bg-[#3c281d]/55 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-honey-soft backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                {t("home.hero.badge", "Desde 2009")}
              </p>
              <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-7xl">
                {t("home.hero.title", "Sabor que celebra")}
                <span className="mt-1 block font-script text-5xl font-semibold leading-none text-honey sm:text-7xl lg:text-8xl">
                  {t("home.hero.highlight", "cada momento")}
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                {t(
                  "home.hero.description",
                  "Monte seu pedido em minutos e envie direto pelo WhatsApp.",
                )}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/cardapio"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-honey px-6 py-3 font-bold text-primary shadow-soft transition-transform hover:-translate-y-0.5 active:scale-95"
                >
                  {t("home.hero.cta", "Fazer pedido")} <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/informacoes"
                  className="inline-flex min-h-12 items-center rounded-xl border border-white/45 bg-white/10 px-5 py-3 font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  {t("home.hero.secondaryCta", "Conhecer a Bom nas Tortas")}
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-white/85 sm:text-sm">
                {LOCATIONS.map((location) => (
                  <span key={location.id} className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-honey" /> {location.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <span className="pointer-events-none absolute bottom-6 right-8 hidden font-script text-3xl text-white/75 lg:block">
            {t("home.hero.signature", "Feito com carinho")}
          </span>
        </div>
      </section>

      <section aria-label="Acessos rápidos" className="px-4 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary/70">
                Acesse aqui
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-foreground sm:text-2xl">
                O que você procura?
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {quickLinks.map(({ label, detail, search, icon: Icon }) => (
              <Link
                key={label}
                to="/cardapio"
                search={search}
                className="group flex min-h-[6.5rem] items-center gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:border-honey hover:shadow-lg sm:gap-4 sm:p-5"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-honey-soft text-primary transition-colors group-hover:bg-honey">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-sm font-bold sm:text-base">{label}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground sm:text-sm">
                    {detail}
                  </span>
                </span>
                <ArrowRight className="hidden h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-1 sm:block" />
              </Link>
            ))}
            <Link
              to="/informacoes"
              className="group flex min-h-[6.5rem] items-center gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:border-honey hover:shadow-lg sm:gap-4 sm:p-5"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-honey-soft text-primary transition-colors group-hover:bg-honey">
                <MapPin className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm font-bold sm:text-base">Unidades</span>
                <span className="mt-0.5 block text-xs text-muted-foreground sm:text-sm">
                  Endereços e retirada
                </span>
              </span>
              <ArrowRight className="hidden h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-1 sm:block" />
            </Link>
          </div>
        </div>
      </section>

      <QuickOrderEntryCard />

      <section className="px-4 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary/70">
                {t("home.categories.eyebrow", "Explore mais")}
              </p>
              <h2 className="mt-1 font-script text-4xl font-bold text-primary sm:text-5xl">
                {t("home.categories.heading", "O que vai ser hoje?")}
              </h2>
            </div>
            <Link
              to="/cardapio"
              className="hidden items-center gap-1 text-sm font-bold text-primary sm:inline-flex"
            >
              {t("home.categories.allLink", "Todas as categorias")}{" "}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {categories.map((category, index) => (
              <Link
                key={category.id}
                to="/cardapio"
                search={{ cat: category.id }}
                style={{ animationDelay: `${index * 65}ms` }}
                className={`animate-enter group relative isolate min-h-44 overflow-hidden rounded-3xl bg-primary shadow-soft transition-transform duration-300 hover:-translate-y-1 sm:min-h-52 lg:min-h-60 ${index === 0 ? "col-span-2 row-span-2 lg:min-h-[31rem]" : ""}`}
              >
                <img
                  src={category.image}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#2f2018]/90 via-[#2f2018]/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5">
                  <h3 className="font-display text-lg font-bold sm:text-xl">{category.name}</h3>
                  <p className="mt-0.5 text-xs text-white/85 sm:text-sm">{category.tagline}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {showcase.length > 0 && (
        <section className="bg-secondary/55 px-4 py-10 sm:px-6 sm:py-12 lg:px-10">
          <div className="mx-auto max-w-7xl">
            <div className="mb-6 flex flex-col items-center text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary/70">
                {t("home.products.eyebrow", "Bom nas Tortas")}
              </p>
              <h2 className="mt-1 font-script text-4xl font-bold text-primary sm:text-5xl">
                {t("home.products.heading", "Da nossa vitrine")}
              </h2>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
                {t(
                  "home.products.description",
                  "Escolha seus favoritos e veja as opções disponíveis no cardápio.",
                )}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
              {showcase.map((product, index) => {
                const prices = product.variants
                  .map((variant) => variant.cash)
                  .filter((price) => Number.isFinite(price) && price >= 0);
                const lowestPrice = prices.length ? Math.min(...prices) : null;
                return (
                  <Link
                    key={product.id}
                    to="/cardapio"
                    search={{ cat: product.category }}
                    style={{ animationDelay: `${index * 55}ms` }}
                    className="animate-enter group overflow-hidden rounded-2xl border border-border/80 bg-card shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div className="relative overflow-hidden">
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {lowestPrice !== null && (
                        <span className="absolute left-2 top-2 rounded-full bg-honey px-2.5 py-1 text-[11px] font-bold text-primary shadow">
                          A partir de {brl(lowestPrice)}
                        </span>
                      )}
                    </div>
                    <div className="p-3 sm:p-4">
                      <p className="line-clamp-2 min-h-10 font-display text-sm font-bold leading-snug sm:text-base">
                        {product.name}
                      </p>
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary">
                        {t("home.products.viewOptions", "Ver opções")}{" "}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
            <div className="mt-6 text-center">
              <Link
                to="/cardapio"
                className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-background px-5 py-2.5 text-sm font-bold text-primary transition-colors hover:bg-honey-soft"
              >
                {t("home.products.link", "Ver cardápio completo")}{" "}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {promotion && (
        <section className="px-4 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-7xl">
            <Link
              to="/cardapio"
              className="group relative isolate flex min-h-52 items-center overflow-hidden rounded-[1.75rem] bg-primary p-6 text-primary-foreground shadow-soft sm:min-h-64 sm:px-10 lg:px-14"
            >
              {promotion.image_url && (
                <img
                  src={promotion.image_url}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                />
              )}
              <div className="absolute inset-0 -z-10 bg-gradient-to-r from-primary via-primary/90 to-primary/55" />
              <div className="max-w-2xl">
                {promotion.title && (
                  <h2 className="font-script text-4xl font-bold text-honey sm:text-5xl">
                    {promotion.title}
                  </h2>
                )}
                {promotion.body && (
                  <p className="mt-2 max-w-xl text-sm text-white/90 sm:text-base">
                    {promotion.body}
                  </p>
                )}
                <span className="mt-5 inline-flex items-center gap-2 rounded-lg bg-honey px-4 py-2.5 text-sm font-bold text-primary">
                  {t("home.products.link", "Ver cardápio completo")}{" "}
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          </div>
        </section>
      )}

      <section className="px-4 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-7xl gap-5 rounded-[2rem] border border-border bg-card p-5 shadow-soft sm:p-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-8 lg:p-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary/70">
              {t("home.service.eyebrow", "Com carinho, do nosso jeito")}
            </p>
            <h2 className="mt-1 font-script text-4xl font-bold text-primary sm:text-5xl">
              {t("home.service.heading", "Para cada ocasião")}
            </h2>
            <p className="mt-3 max-w-md text-sm text-muted-foreground">
              {t(
                "home.service.description",
                "Encomendas com retirada presencial em uma das nossas unidades.",
              )}
            </p>
            <Link
              to="/informacoes"
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary"
            >
              {t("home.service.link", "Ver endereços e orientações")}{" "}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-secondary p-4 sm:p-5">
              <CalendarClock className="h-5 w-5 text-primary" />
              <p className="mt-3 text-sm">
                <b>{t("home.notice.leadTitle", "Antecedência:")}</b>{" "}
                {t("home.notice.lead", "tortas 1 a 2 dias · docinhos, pães e salgadas 2 a 3 dias.")}
              </p>
            </div>
            <div className="rounded-2xl bg-honey-soft p-4 sm:p-5">
              <HandCoins className="h-5 w-5 text-primary" />
              <p className="mt-3 text-sm">
                <b>{t("home.notice.depositTitle", "Sinal de 50%")}</b>{" "}
                {t("home.notice.deposit", "do valor para confirmar o pedido.")}
              </p>
            </div>
            {LOCATIONS.map((location) => (
              <div
                key={location.id}
                className="rounded-2xl border border-border bg-background p-4 sm:p-5"
              >
                <MapPin className="h-5 w-5 text-primary" />
                <p className="mt-3 font-display text-sm font-bold">{location.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">{location.address}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function QuickOrderEntryCard() {
  const [quickUrl, setQuickUrl] = useState("");

  useEffect(() => {
    setQuickUrl(new URL("/pedido-rapido", window.location.origin).toString());
  }, []);

  return (
    <section aria-label="Pedido rápido" className="px-4 sm:px-6 lg:px-10">
      <div className="mx-auto grid max-w-7xl items-center gap-5 rounded-3xl border border-honey/60 bg-gradient-to-br from-[#fff9df] to-[#ffe9a6] p-5 shadow-soft sm:grid-cols-[1fr_auto] sm:p-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary/70">
            Bom nas Tortas
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-primary sm:text-3xl">
            Pedido rápido
          </h2>
          <p className="mt-2 max-w-xl text-sm text-primary/80 sm:text-base">
            Escolha kits, bolos e salgados, personalize seu pedido e agende a retirada.
          </p>
          <Link
            to="/pedido-rapido"
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5"
          >
            Fazer pedido rápido <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/80 p-3">
          <div className="rounded-xl bg-white p-2">
            {quickUrl ? <QRCodeSVG value={quickUrl} size={116} level="H" includeMargin /> : null}
          </div>
          <div className="max-w-28">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-primary">
              Código rápido
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Escaneie para abrir o pedido rápido.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
