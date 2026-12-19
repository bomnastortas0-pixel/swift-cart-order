import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Wand2 } from "lucide-react";
import { z } from "zod";
import { CATEGORIES, FLYER_PRODUCTS, brl, type Product } from "@/lib/menu";
import { ProductSheet } from "@/components/ProductSheet";
import { useProducts, toProduct } from "@/lib/products";
import { isProductAvailable } from "@/lib/product-availability";
import { contentValue, useSiteContent } from "@/lib/site-content";

export const Route = createFileRoute("/cardapio")({
  validateSearch: z.object({ cat: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Cardápio — Bom nas Tortas" },
      { name: "description", content: "Tortas simples e color, torta salgada, docinhos, salgadinhos, pães e kits festa com preços." },
      { property: "og:title", content: "Cardápio — Bom nas Tortas" },
      { property: "og:description", content: "Veja todos os produtos e preços e monte seu pedido." },
    ],
  }),
  component: Cardapio,
});

function Cardapio() {
  const { cat } = Route.useSearch();
  const [active, setActive] = useState(cat ?? CATEGORIES[0]!.id);
  const [open, setOpen] = useState<Product | null>(null);
  const { data: copy } = useSiteContent();
  const categories = CATEGORIES.map((item) => ({
    ...item,
    name: contentValue(copy, `category.${item.id}.name`, item.name),
    tagline: contentValue(copy, `category.${item.id}.tagline`, item.tagline),
  }));
  const category = categories.find((c) => c.id === active) ?? categories[0]!;
  const { data, isLoading } = useProducts();
  const categoryProducts = (data ?? []).filter((p) => p.category === category.id);
  const databaseProducts = categoryProducts.filter((product) => isProductAvailable(product)).map(toProduct);
  const knownProductIds = new Set(categoryProducts.map((product) => toProduct(product).id));
  const list = [
    ...databaseProducts,
    ...FLYER_PRODUCTS.filter(
      (product) => product.category === category.id && !knownProductIds.has(product.id),
    ),
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
      <div className="pt-5">
        <h1 className="text-3xl font-extrabold">Cardápio</h1>
        <p className="font-script text-xl text-muted-foreground">{category.tagline}</p>
      </div>

      <div className="sticky top-[65px] z-20 -mt-1 flex gap-2 overflow-x-auto bg-background/90 py-3 backdrop-blur">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setActive(c.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
              c.id === active ? "bg-primary text-primary-foreground shadow-soft" : "bg-secondary text-secondary-foreground"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading && <p className="py-10 text-center text-muted-foreground">Carregando…</p>}
        {!isLoading && list.length === 0 && <p className="py-10 text-center text-muted-foreground">Nenhum produto nesta categoria.</p>}
        {list.map((p) => {
          const min = p.variants.length ? Math.min(...p.variants.map((v) => v.cash)) : 0;
          const inner = (
            <>
              <img src={p.image} alt={p.name} loading="lazy" className="h-24 w-24 shrink-0 rounded-2xl object-cover" />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="font-display text-lg font-bold leading-tight">{p.name}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{p.items?.join(" • ") ?? p.desc}</p>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="text-sm">
                    {p.variants.length > 1 && <span className="text-muted-foreground">a partir de </span>}
                    <b className="text-primary">{brl(min)}</b>
                  </span>
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-honey text-accent-foreground">
                    {p.builder ? <Wand2 className="h-4 w-4" /> : <Plus className="h-5 w-5" />}
                  </span>
                </div>
              </div>
            </>
          );
          const cls = "flex w-full gap-4 rounded-3xl border border-border bg-card p-3 text-left shadow-soft transition-transform active:scale-[0.98]";
          return p.builder ? (
            <Link key={p.id} to="/monte-sua-torta" search={{ modelo: p.builder }} className={cls}>
              {inner}
            </Link>
          ) : (
            <button key={p.id} onClick={() => setOpen(p)} className={cls}>
              {inner}
            </button>
          );
        })}
      </div>

      <ProductSheet product={open} onClose={() => setOpen(null)} />
    </div>
  );
}
