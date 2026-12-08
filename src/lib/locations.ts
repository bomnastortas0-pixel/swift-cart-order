import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const LOCATIONS = [
  {
    id: "bistro",
    name: "Bistrô em Itaúna",
    address: "Estrada da Conceição, 955, Lj 3 – Centro, Itaúna",
    ref: "Mesma calçada da Auto Escola Estrela, ao lado da Friza, em frente ao ponto de ônibus. A loja fica no canto, nas escadarias.",
  },
  {
    id: "padaria",
    name: "Padaria do Miguel (da Torre)",
    address: "Rua Liborina Silva, nº 25",
    ref: "Vindo da Praça Itaúna: após a garagem da COESA, conte 4 ruas à direita (na esquina tem a Lanchonete do Gordão), vire a 1ª à esquerda, suba direto, depois à direita; na próxima esquina é a padaria.",
  },
];

// Every half hour from 06:00 to 22:00 — customers may pick outside opening hours (subject to approval).
export const TIMES = Array.from({ length: 33 }, (_, i) => {
  const m = 360 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

export type LocationHours = { id: string; open_time: string; close_time: string; note: string };

export const isWithinHours = (time: string, h?: Pick<LocationHours, "open_time" | "close_time">) =>
  !h || (time >= h.open_time && time <= h.close_time);

export const hoursKey = ["location-hours"];
export function useLocationHours() {
  return useQuery({
    queryKey: hoursKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("location_hours").select("id, open_time, close_time, note");
      if (error) throw error;
      return (data ?? []) as LocationHours[];
    },
  });
}

export const blockedDatesKey = ["unit-date-blocks"];
export function useBlockedDates(unitId: string, from: string, to: string) {
  return useQuery({
    queryKey: [...blockedDatesKey, unitId, from, to],
    enabled: Boolean(unitId && from && to),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_unit_date_blocks", {
        _unit_id: unitId,
        _from: from,
        _to: to,
      });
      if (error) throw error;
      return (data ?? []).map((entry) => entry.blocked_date);
    },
  });
}
