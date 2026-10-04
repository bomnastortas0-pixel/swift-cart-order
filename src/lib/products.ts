import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, type Product, type Variant } from "./menu";

export const CATEGORY_META = CATEGORIES.map(({ products: _p, ...c }) => c);
export const categoryImage = (cat: string) => CATEGORY_META.find((c) => c.id === cat)?.image ?? CATEGORY_META[0]!.image;

export type DbProduct = {
  id: string;
  slug: string | null;
  category: string;
  name: string;
  description: string;
  image_url: string | null;
  lead_days: number;
  variants: Variant[];
  flavors: { options: string[]; max: number; label: string } | null;
  builder: string | null;
  items: string[] | null;
  sort: number;
  active: boolean;
};

export type LiveProduct = Product & { category: string; dbId: string };

export const toProduct = (p: DbProduct): LiveProduct => ({
  id: p.slug ?? p.id,
  dbId: p.id,
  category: p.category,
  name: p.name,
  desc: p.description,
  image: p.image_url || categoryImage(p.category),
  leadDays: p.lead_days,
  variants: p.variants ?? [],
  ...(p.flavors ? { flavors: p.flavors } : {}),
  ...(p.builder === "simples" || p.builder === "color" ? { builder: p.builder } : {}),
  ...(p.items?.length ? { items: p.items } : {}),
});

export const productsKey = ["products"];

export function useProducts() {
  return useQuery({
    queryKey: productsKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("sort");
      if (error) throw error;
      return (data as unknown as DbProduct[]) ?? [];
    },
  });
}
