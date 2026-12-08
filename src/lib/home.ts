import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type HomeKind = "foto" | "promo" | "aviso" | "site_content";
export type HomeItem = {
  id: string;
  kind: HomeKind;
  title: string;
  body: string;
  image_url: string | null;
  sort: number;
  active: boolean;
  unit_id: string | null;
  starts_at: string | null;
  ends_at: string | null;
};

export const homeKey = ["home-items"];

export function useHomeItems() {
  return useQuery({
    queryKey: homeKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("home_items").select("*").order("sort").order("created_at");
      if (error) throw error;
      return (data ?? []) as unknown as HomeItem[];
    },
  });
}

export function resizeImage(file: File, max = 1000): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * scale;
      c.height = img.height * scale;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
