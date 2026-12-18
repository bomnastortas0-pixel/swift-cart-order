import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES } from "@/lib/menu";

export type SiteContentField = {
  key: string;
  section: string;
  label: string;
  value: string;
  multiline?: boolean;
  image?: boolean;
};

// Keep existing field positions stable: saved content IDs depend on their index.
const categoryFields: SiteContentField[] = CATEGORIES.filter((category) => category.id !== "sobremesas").flatMap((category) => [
  { key: `category.${category.id}.name`, section: "Categorias", label: `Nome — ${category.name}`, value: category.name },
  { key: `category.${category.id}.tagline`, section: "Categorias", label: `Chamada — ${category.name}`, value: category.tagline },
  { key: `category.${category.id}.image`, section: "Categorias", label: `Imagem — ${category.name}`, value: category.image, image: true },
]);

export const SITE_CONTENT_FIELDS: SiteContentField[] = [
  { key: "home.hero.badge", section: "Página inicial", label: "Selo da capa", value: "Desde 2009" },
  { key: "home.hero.title", section: "Página inicial", label: "Título da capa", value: "Sabor que celebra" },
  { key: "home.hero.highlight", section: "Página inicial", label: "Destaque do título", value: "cada momento" },
  { key: "home.hero.description", section: "Página inicial", label: "Texto da capa", value: "Monte seu pedido em minutos e envie direto pelo WhatsApp.", multiline: true },
  { key: "home.hero.cta", section: "Página inicial", label: "Botão da capa", value: "Fazer pedido" },
  { key: "home.hero.image", section: "Página inicial", label: "Imagem da capa", value: CATEGORIES[0]!.image, image: true },
  { key: "home.categories.heading", section: "Página inicial", label: "Título das categorias", value: "O que vai ser hoje?" },
  { key: "home.notice.leadTitle", section: "Página inicial", label: "Rótulo do aviso de antecedência", value: "Antecedência:" },
  { key: "home.notice.lead", section: "Página inicial", label: "Aviso de antecedência", value: "tortas 1 a 2 dias · docinhos, pães e salgadas 2 a 3 dias.", multiline: true },
  { key: "home.notice.depositTitle", section: "Página inicial", label: "Rótulo do aviso de sinal", value: "Sinal de 50%" },
  { key: "home.notice.deposit", section: "Página inicial", label: "Aviso do sinal", value: "do valor para confirmar o pedido." },
  { key: "home.notice.link", section: "Página inicial", label: "Link para informações", value: "Ver todas as informações →" },
  { key: "home.kits.heading", section: "Página inicial", label: "Título dos kits", value: "Kits Festa" },
  { key: "home.kits.link", section: "Página inicial", label: "Link para todos os kits", value: "Ver todos" },
  ...categoryFields,
  { key: "info.heading", section: "Informações", label: "Título da página", value: "Leia com atenção" },
  { key: "info.rules", section: "Informações", label: "Regras (uma por linha)", value: [
    "Tortas: pedidos com 1 a 2 dias de antecedência (massa de chocolate: mínimo 24h).",
    "Docinhos, pães e torta salgada: 2 a 3 dias de antecedência.",
    "Sinal de 50% do valor para confirmar o pedido.",
    "Tortas: cancelamento ou alteração com 24h de antecedência. Pães: com 48h.",
    "Modificações podem alterar os valores do catálogo.",
    "A torta vai em embalagem de acrílico com tampa. Mantenha refrigerada.",
    "Pães: guarde bem fechados, em local fresco, de preferência na geladeira.",
    "Cores escuras podem deixar a boca colorida e ter gosto de corante.",
  ].join("\n"), multiline: true },
  { key: "info.frying.heading", section: "Informações", label: "Título de preparo", value: "Aprenda a fritar salgadinhos" },
  { key: "info.frying.steps", section: "Informações", label: "Passos de preparo (título | explicação, um por linha)", value: [
    "Não descongele | Frite direto do freezer. Use panela pequena e fina.",
    "Óleo bem quente | De 180 a 200 °C, suficiente para cobrir o salgado.",
    "Poucas unidades | No máximo 5 a 8 por vez. Se encher, estoura!",
    "Apenas 1 minuto | Criou casquinha leve, já retire. Dourado demais estoura.",
    "3 minutos no papel | O recheio termina de aquecer. Aguarde!",
  ].join("\n"), multiline: true },
  { key: "info.contacts.heading", section: "Informações", label: "Título de contato", value: "Fale conosco" },
  { key: "info.contacts.phone1", section: "Informações", label: "WhatsApp principal", value: "(21) 98750-1145" },
  { key: "info.contacts.phone2", section: "Informações", label: "WhatsApp / fixo", value: "(21) 99106-9640" },
  { key: "info.contacts.phone3", section: "Informações", label: "Telefone fixo", value: "(21) 3021-5834" },
  { key: "info.contacts.instagram", section: "Informações", label: "Instagram", value: "@bomnastortas" },
  { key: "info.closing", section: "Informações", label: "Mensagem de encerramento", value: "Qualidade e carinho em cada detalhe!" },
  { key: "builder.image", section: "Monte sua torta", label: "Imagem do topo", value: CATEGORIES[0]!.image, image: true },
  {
    key: "home.hero.secondaryCta",
    section: "Página inicial",
    label: "Botão secundário da capa",
    value: "Conhecer a Bom nas Tortas",
  },
  {
    key: "home.hero.signature",
    section: "Página inicial",
    label: "Assinatura da capa",
    value: "Feito com carinho",
  },
  {
    key: "home.products.eyebrow",
    section: "Página inicial",
    label: "Chamada acima da vitrine",
    value: "Bom nas Tortas",
  },
  {
    key: "home.products.heading",
    section: "Página inicial",
    label: "Título da vitrine de produtos",
    value: "Da nossa vitrine",
  },
  {
    key: "home.products.description",
    section: "Página inicial",
    label: "Descrição da vitrine",
    value: "Escolha seus favoritos e veja as opções disponíveis no cardápio.",
  },
  {
    key: "home.products.viewOptions",
    section: "Página inicial",
    label: "Link de opções do produto",
    value: "Ver opções",
  },
  {
    key: "home.products.link",
    section: "Página inicial",
    label: "Link para o cardápio",
    value: "Ver cardápio completo",
  },
  {
    key: "home.categories.eyebrow",
    section: "Página inicial",
    label: "Chamada acima das categorias",
    value: "Explore mais",
  },
  {
    key: "home.categories.allLink",
    section: "Página inicial",
    label: "Link para todas as categorias",
    value: "Todas as categorias",
  },
  {
    key: "home.service.eyebrow",
    section: "Página inicial",
    label: "Chamada da seção de atendimento",
    value: "Com carinho, do nosso jeito",
  },
  {
    key: "home.service.heading",
    section: "Página inicial",
    label: "Título da seção de atendimento",
    value: "Para cada ocasião",
  },
  {
    key: "home.service.description",
    section: "Página inicial",
    label: "Descrição da seção de atendimento",
    value: "Encomendas com retirada presencial em uma das nossas unidades.",
  },
  {
    key: "home.service.link",
    section: "Página inicial",
    label: "Link da seção de atendimento",
    value: "Ver endereços e orientações",
  },
  ...CATEGORIES.filter((category) => category.id === "sobremesas").flatMap((category) => [
    { key: `category.${category.id}.name`, section: "Categorias", label: `Nome — ${category.name}`, value: category.name },
    { key: `category.${category.id}.tagline`, section: "Categorias", label: `Chamada — ${category.name}`, value: category.tagline },
    { key: `category.${category.id}.image`, section: "Categorias", label: `Imagem — ${category.name}`, value: category.image, image: true },
  ]),
];

export type SiteContentMap = Record<string, string>;
export const siteContentKey = ["site-content"];

export function useSiteContent() {
  return useQuery({
    queryKey: siteContentKey,
    queryFn: async () => {
      const { data, error } = await supabase.from("home_items").select("id, title, body, image_url, kind").eq("kind", "site_content");
      if (error) throw error;
      return (data ?? []).reduce<SiteContentMap>((result, row) => {
        const key = row.title;
        result[key] = key.endsWith(".image") || key === "home.hero.image" ? row.image_url ?? "" : row.body;
        return result;
      }, {});
    },
  });
}

export function contentValue(content: SiteContentMap | undefined, key: string, fallback: string) {
  const value = content?.[key];
  return value === undefined ? fallback : value;
}

export function contentImage(content: SiteContentMap | undefined, key: string, fallback: string) {
  return content?.[key] || fallback;
}

export function siteContentId(key: string) {
  const index = SITE_CONTENT_FIELDS.findIndex((field) => field.key === key);
  const serial = String(index + 1).padStart(12, "0");
  return `f0000000-0000-4000-8000-${serial}`;
}
