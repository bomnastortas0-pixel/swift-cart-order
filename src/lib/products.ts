import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  CATEGORIES,
  KIT_FESTA_FLAVOR_SLUGS,
  KIT_FESTA_RECHEIOS,
  type Product,
  type Variant,
} from "./menu";

export const CATEGORY_META = CATEGORIES.map(({ products: _p, ...c }) => c);
export const categoryImage = (cat: string) =>
  CATEGORY_META.find((c) => c.id === cat)?.image ?? CATEGORY_META[0]!.image;

export type DbProduct = {
  id: string;
  slug: string | null;
  category: string;
  name: string;
  description: string;
  image_url: string | null;
  lead_days: number;
  variants: Variant[];
  flavors: {
    options: string[];
    max: number;
    label: string;
    descriptions?: Record<string, string>;
  } | null;
  builder: string | null;
  items: string[] | null;
  sort: number;
  active: boolean;
  available_until?: string | null;
};

export type LiveProduct = Product & { category: string; dbId: string };

const kitFillingDescriptions = Object.fromEntries(
  KIT_FESTA_RECHEIOS.map(({ name, desc }) => [name, desc]),
);

export const toProduct = (p: DbProduct): LiveProduct => {
  const hasCakeKit = p.category === "kits" && KIT_FESTA_FLAVOR_SLUGS.has(p.slug ?? "");
  const savedFlavors = p.flavors?.options.length ? p.flavors : undefined;
  const flavors = savedFlavors
    ? {
        ...savedFlavors,
        ...(hasCakeKit
          ? { descriptions: { ...kitFillingDescriptions, ...savedFlavors.descriptions } }
          : {}),
      }
    : hasCakeKit
      ? {
          options: KIT_FESTA_RECHEIOS.map(({ name }) => name),
          max: 2,
          label: "Escolha até 2 recheios",
          descriptions: kitFillingDescriptions,
        }
      : undefined;

  return {
    id: p.slug ?? p.id,
    dbId: p.id,
    category: p.category,
    name: p.name,
    desc: p.description,
    image: p.image_url || categoryImage(p.category),
    leadDays: p.lead_days,
    variants: p.variants ?? [],
    ...(flavors ? { flavors } : {}),
    ...(p.builder === "simples" || p.builder === "color" ? { builder: p.builder } : {}),
    ...(p.items?.length ? { items: p.items } : {}),
  };
};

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
