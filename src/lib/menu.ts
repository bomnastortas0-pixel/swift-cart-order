import tortaImg from "@/assets/torta.jpg";
import docinhosImg from "@/assets/docinhos.jpg";
import salgadosImg from "@/assets/salgados.jpg";
import pudimAsset from "@/assets/pudim.jpg.asset.json";

export const WHATSAPP_NUMBER = "5521987501145";
export const PHONES = [
  { label: "WhatsApp", number: "(21) 98750-1145", href: "https://wa.me/5521987501145" },
  { label: "WhatsApp / Fixo", number: "(21) 99106-9640", href: "tel:+5521991069640" },
  { label: "Fixo", number: "(21) 3021-5834", href: "tel:+552130215834" },
];
export const INSTAGRAM = "https://instagram.com/bomnastortas";

export type Variant = { id: string; label: string; cash: number; card: number | null; desc?: string | undefined };
export type Product = {
  id: string;
  name: string;
  desc: string;
  image: string;
  leadDays: number;
  variants: Variant[];
  flavors?: {
    options: string[];
    max: number;
    label: string;
    descriptions?: Record<string, string>;
  };
  builder?: "simples" | "color";
  items?: string[];
};
export type Category = { id: string; name: string; tagline: string; image: string; products: Product[] };

const same = (id: string, label: string, price: number, desc?: string): Variant => ({
  id,
  label,
  cash: price,
  card: price,
  desc,
});

export const TORTA_SIZES = [
  { id: "p", label: "Pequena", desc: "5 a 10 fatias · 14 cm", simples: 30, color: 40 },
  { id: "m", label: "Média", desc: "10 a 20 fatias · 20 cm", simples: 55, color: 65 },
  { id: "g", label: "Grande", desc: "20 a 30 fatias · 26 cm", simples: 85, color: 93 },
  { id: "q", label: "Quadrada", desc: "25 a 35 fatias · 20 × 30 cm", simples: 95, color: 105 },
];

export const RECHEIOS = [
  { name: "Abacaxi", desc: "Doce caseiro da fruta, sem pedaços nem caroço." },
  { name: "Ameixa", desc: "Doce caseiro da fruta, sem pedaços." },
  { name: "Amendoim", desc: "Doce de leite com amendoim triturado." },
  { name: "Beijinho de coco", desc: "Leite condensado com coco." },
  { name: "Bombom", desc: "Chocolate cremoso com pedaços de Serenata de Amor." },
  { name: "Brigadeiro", desc: "Chocolate cremoso com granulado." },
  { name: "Chocolate", desc: "Chocolate cremoso." },
  { name: "Musse de chocolate", desc: "Chocolate cremoso com cacau." },
  { name: "Crocante", desc: "Doce de leite com amendoim caramelizado." },
  { name: "Doce de leite", desc: "Doce de leite cremoso." },
  { name: "Doce de leite com coco", desc: "Doce de leite cremoso com coco." },
  { name: "Leite condensado", desc: "Leite condensado cremoso." },
  { name: "Limão", desc: "Musse de limão cremosa." },
  { name: "Maracujá", desc: "Musse de maracujá cremosa." },
  { name: "Morango", desc: "Musse de morango cremosa." },
];

export const KIT_FESTA_RECHEIOS = [
  {
    name: "Abacaxi",
    desc: "É feito com a fruta aonde fazemos doce caseiro, não contém pedaços, nem caroço.",
  },
  { name: "Ameixa", desc: "É feito com a fruta aonde fazemos doce caseiro, não contém pedaços." },
  { name: "Amendoim", desc: "Doce de leite com amendoim triturado." },
  { name: "Beijinho de coco", desc: "Leite condensado com coco." },
  { name: "Bombom", desc: "Chocolate cremoso com pedaços de bombom serenata de amor." },
  { name: "Brigadeiro", desc: "Chocolate cremoso com granulado." },
  { name: "Chocolate", desc: "Chocolate cremoso." },
  { name: "Musse Chocolate", desc: "Chocolate cremoso com cacau." },
  { name: "Crocante", desc: "Doce de leite com amendoim caramelizado." },
  { name: "Doce de leite", desc: "Doce de leite cremoso." },
  { name: "Doce de leite com coco", desc: "Doce de leite cremoso com coco." },
  { name: "Leite condensado", desc: "Leite condensado cremoso." },
  { name: "Limão", desc: "Musse de limão cremoso." },
  { name: "Maracujá", desc: "Musse de maracujá cremoso." },
  { name: "Morango", desc: "Musse de morango cremoso." },
];

export const KIT_FESTA_FLAVOR_SLUGS = new Set([
  "kit-0",
  "kit-1",
  "kit-2",
  "kit-basico",
  "kit-escola",
]);

export const COBERTURAS_SIMPLES = ["Morango", "Maracujá", "Chocolate", "Toda branca"];
export const CORES = [
  { name: "Rosa", color: "oklch(0.78 0.13 0)" },
  { name: "Vermelho", color: "oklch(0.58 0.21 25)" },
  { name: "Azul", color: "oklch(0.62 0.15 245)" },
  { name: "Verde", color: "oklch(0.66 0.16 145)" },
  { name: "Amarelo", color: "oklch(0.88 0.16 95)" },
  { name: "Lilás", color: "oklch(0.72 0.12 305)" },
  { name: "Laranja", color: "oklch(0.74 0.16 55)" },
  { name: "Preto", color: "oklch(0.22 0.01 50)" },
  { name: "Branco", color: "oklch(0.98 0.01 90)" },
  { name: "Chocolate", color: "oklch(0.38 0.07 45)" },
];

const SABORES_DOCINHOS = [
  "Cajuzinho",
  "Beijinho de coco",
  "Brigadeiro",
  "Amendoim",
  "Morango",
  "Leite ninho",
  "Casadinho",
  "Churros",
];

export const CATEGORIES: Category[] = [
  {
    id: "tortas",
    name: "Tortas",
    tagline: "Monte do seu jeito",
    image: tortaImg,
    products: [
      {
        id: "torta-simples",
        name: "Torta Modelo Simples",
        desc: "O tradicional, feito com carinho. Até 2 recheios, cobertura e frase grátis.",
        image: tortaImg,
        leadDays: 2,
        builder: "simples",
        variants: TORTA_SIZES.map((s) => same(s.id, s.label, s.simples, s.desc)),
      },
      {
        id: "torta-color",
        name: "Torta Modelo Color",
        desc: "Até 2 cores e 2 recheios. Cores que tornam seu momento especial.",
        image: tortaImg,
        leadDays: 2,
        builder: "color",
        variants: TORTA_SIZES.map((s) => same(s.id, s.label, s.color, s.desc)),
      },
      {
        id: "torta-salgada",
        name: "Torta Salgada",
        desc: "Tradicional! Feita com frango e requeijão.",
        image: salgadosImg,
        leadDays: 3,
        variants: [
          { id: "r1", label: "Retangular 1", cash: 70, card: 75, desc: "10 a 25 fatias" },
          { id: "r2", label: "Retangular 2", cash: 110, card: 120, desc: "30 a 40 fatias" },
          { id: "r3", label: "Retangular 3", cash: 180, card: 190, desc: "60 a 80 fatias" },
        ],
      },
    ],
  },
  {
    id: "docinhos",
    name: "Docinhos",
    tagline: "Adoçam qualquer ocasião",
    image: docinhosImg,
    products: [
      {
        id: "docinhos",
        name: "Docinhos de festa",
        desc: "Sabores variam conforme o dia e a disponibilidade.",
        image: docinhosImg,
        leadDays: 3,
        flavors: { options: SABORES_DOCINHOS, max: 4, label: "Escolha até 4 sabores" },
        variants: [
          { id: "10", label: "10 docinhos", cash: 15, card: 17 },
          { id: "20", label: "20 docinhos", cash: 25, card: 27 },
          { id: "50", label: "50 docinhos", cash: 60, card: 67 },
          { id: "100", label: "100 docinhos", cash: 120, card: 130 },
        ],
      },
    ],
  },
  {
    id: "salgados",
    name: "Salgadinhos",
    tagline: "O cento mais pedido",
    image: salgadosImg,
    products: [
      {
        id: "salgadinhos",
        name: "Salgadinhos (cento)",
        desc: "Congelados para fritar em casa ou já fritinhos.",
        image: salgadosImg,
        leadDays: 2,
        variants: [same("congelado", "Cento congelado", 30), same("frito", "Cento frito", 40)],
      },
    ],
  },
  {
    id: "paes",
    name: "Pães",
    tagline: "Vai um pãozinho aí?",
    image: salgadosImg,
    products: [
      {
        id: "pao-cachorro",
        name: "Pão de cachorro-quente",
        desc: "Macio, fresquinho, do jeito certo.",
        image: salgadosImg,
        leadDays: 3,
        variants: [
          same("m100", "100 mini", 55),
          same("m50", "50 mini", 28),
          same("100", "100 médios", 65),
          same("50", "50 médios", 33),
        ],
      },
      {
        id: "pao-hamburguer",
        name: "Pão de hambúrguer",
        desc: "Perfeito para o seu evento.",
        image: salgadosImg,
        leadDays: 3,
        variants: [
          same("100", "100 pães", 65),
          same("50", "50 pães", 33),
          same("m100", "100 mini", 55),
          same("m50", "50 mini", 28),
        ],
      },
      {
        id: "pao-metro",
        name: "Pão tipo A metro",
        desc: "50 cm com gergelim.",
        image: salgadosImg,
        leadDays: 3,
        variants: [same("50cm", "50 cm c/ gergelim", 12)],
      },
    ],
  },
  {
    id: "kits",
    name: "Kits Festa",
    tagline: "Festa completa num clique",
    image: tortaImg,
    products: [
      {
        id: "kit-0",
        name: "Kit Festa 0",
        desc: "Ideal para comemorações pequenas.",
        image: tortaImg,
        leadDays: 3,
        items: ["1 torta pequena", "60 salgados", "10 docinhos", "1 refrigerante 2L"],
        variants: [same("kit", "Kit completo", 80)],
      },
      {
        id: "kit-1",
        name: "Kit Festa 1",
        desc: "O queridinho das festas.",
        image: tortaImg,
        leadDays: 3,
        items: ["1 torta média", "120 salgados", "20 docinhos", "2 refrigerantes 2L"],
        variants: [same("kit", "Kit completo", 142)],
      },
      {
        id: "kit-2",
        name: "Kit Festa 2",
        desc: "Para receber muita gente.",
        image: tortaImg,
        leadDays: 3,
        items: ["1 torta grande", "240 salgados", "40 docinhos", "4 refrigerantes 2L"],
        variants: [same("kit", "Kit completo", 270)],
      },
      {
        id: "kit-basico",
        name: "Kit Básico",
        desc: "Torta + salgados, simples e certeiro.",
        image: salgadosImg,
        leadDays: 3,
        variants: [
          same("media", "Torta média + 200 salgados", 142),
          same("grande", "Torta grande + 150 salgados", 142),
        ],
      },
      {
        id: "kit-escola",
        name: "Kit Escola",
        desc: "Salgados pré-assados.",
        image: salgadosImg,
        leadDays: 3,
        items: ["1 torta média", "20 empadinhas", "20 croissants", "50 mini italianinhos", "1 refrigerante"],
        variants: [same("kit", "Kit completo", 147)],
      },
      {
        id: "kit-coffee",
        name: "Kit Coffee Break",
        desc: "Para reuniões e eventos.",
        image: salgadosImg,
        leadDays: 3,
        items: ["100 italianinhos", "100 croissantzinhos", "100 salgados", "100 pães de queijo", "100 mini sonhos"],
        variants: [same("kit", "Kit completo", 280)],
      },
    ],
  },
  {
    id: "sobremesas",
    name: "Sobremesas",
    tagline: "Pudins, rabanadas e rocamboles",
    image: pudimAsset.url,
    products: [],
  },
];

// Produtos dos folhetos incluídos no código para aparecerem mesmo antes do seed no banco.
export const FLYER_PRODUCTS: Array<Product & { category: string }> = [
  {
    id: "kit-natal-so-de-casa",
    category: "kits",
    name: "Kit Só de Casa!",
    desc: "Serve aprox. 5 a 10 pessoas.",
    image: tortaImg,
    leadDays: 1,
    items: ["1 torta pequena (decoração de Natal)", "1 pudim pequeno", "20 rabanadas comuns", "Grátis 1 rabanada recheada"],
    variants: [{ id: "kit", label: "Kit Só de Casa!", cash: 100, card: null }],
  },
  {
    id: "kit-ceia-baby",
    category: "kits",
    name: "Kit Ceia Baby",
    desc: "Serve aprox. 5 a 10 pessoas.",
    image: tortaImg,
    leadDays: 1,
    items: ["1 torta pequena (modelo de Natal)", "1 pudim pequeno", "20 rabanadas comuns", "100 salgados fritos"],
    variants: [{ id: "kit", label: "Kit Ceia Baby", cash: 135, card: null }],
  },
  {
    id: "kit-natal-completo",
    category: "kits",
    name: "Kit Natal Completo",
    desc: "Serve aprox. 10 a 20 pessoas.",
    image: tortaImg,
    leadDays: 1,
    items: ["1 torta média (modelo de Natal)", "1 pudim grande", "1 torta salgada retangular 1", "30 rabanadas comuns", "5 rabanadas recheadas", "1 panetone ou chocolate recheado", "100 salgados fritos", "50 bolinhos de bacalhau"],
    variants: [{ id: "kit", label: "Kit Natal Completo", cash: 400, card: null }],
  },
  {
    id: "kit-natal-simples",
    category: "kits",
    name: "Kit Natal Simples",
    desc: "Serve aprox. 5 a 10 fatias.",
    image: tortaImg,
    leadDays: 1,
    items: ["1 torta pequena", "1 pudim pequeno", "10 rabanadas comuns", "50 salgados fritos", "2 mini chocolates recheados"],
    variants: [{ id: "kit", label: "Kit Natal Simples", cash: 100, card: null }],
  },
  {
    id: "kit-dupla-perfeita",
    category: "kits",
    name: "Kit Dupla Perfeita",
    desc: "Serve aprox. 10 a 20 pessoas.",
    image: tortaImg,
    leadDays: 1,
    items: ["1 torta média (modelo de Natal)", "1 torta salgada retangular 1", "100 salgados fritos"],
    variants: [{ id: "kit", label: "Kit Dupla Perfeita", cash: 160, card: null }],
  },
  {
    id: "kit-pre-assadinhos",
    category: "kits",
    name: "Kit Pré Assadinhos",
    desc: "",
    image: salgadosImg,
    leadDays: 1,
    items: ["1 bandeja de italianinho", "1 bandeja mini pizza", "1 bandeja empadinha", "1 bandeja de croissant"],
    variants: [{ id: "kit", label: "Kit Pré Assadinhos", cash: 100, card: null }],
  },
  {
    id: "kit-natal-pp",
    category: "kits",
    name: "Kit Natal PP",
    desc: "Serve aprox. 5 a 10 fatias.",
    image: tortaImg,
    leadDays: 1,
    items: ["1 torta pequena (modelo de Natal)", "1 pudim pequeno"],
    variants: [{ id: "kit", label: "Kit Natal PP", cash: 55, card: null }],
  },
  {
    id: "kit-natal-grande",
    category: "kits",
    name: "Kit Natal Grande",
    desc: "Serve aprox. 20 a 30 fatias.",
    image: tortaImg,
    leadDays: 1,
    items: ["1 torta grande", "1 pudim grande", "1 torta salgada retangular 2"],
    variants: [{ id: "kit", label: "Kit Natal Grande", cash: 250, card: null }],
  },
  {
    id: "kit-dupla-natal",
    category: "kits",
    name: "Kit Dupla Natal",
    desc: "",
    image: tortaImg,
    leadDays: 1,
    items: ["1 torta média (modelo de Natal)", "30 rabanadas comuns"],
    variants: [{ id: "kit", label: "Kit Dupla Natal", cash: 110, card: null }],
  },
  {
    id: "kit-natal-kit",
    category: "kits",
    name: "Kit",
    desc: "",
    image: tortaImg,
    leadDays: 1,
    items: ["30 rabanadas fritas", "1 chocolate recheado", "1 pudim pequeno"],
    variants: [{ id: "kit", label: "Kit", cash: 100, card: null }],
  },
  {
    id: "bolinho-de-bacalhau",
    category: "salgados",
    name: "Bolinho de Bacalhau",
    desc: "Pagamento em dinheiro ou Pix. Temos poucas unidades! Encomendas feitas mediante a um sinal de 50%.",
    image: salgadosImg,
    leadDays: 1,
    variants: [
      { id: "frito-25", label: "Frito · 25 unidades", cash: 33, card: null },
      { id: "frito-50", label: "Frito · 50 unidades", cash: 65, card: null },
      { id: "frito-100", label: "Frito · 100 unidades", cash: 125, card: null },
      { id: "congelado-1kg", label: "Congelado · 1 kg", cash: 40, card: null },
    ],
  },
];

export const ALL_PRODUCTS = CATEGORIES.flatMap((c) => c.products);
export const findProduct = (id: string) => ALL_PRODUCTS.find((p) => p.id === id);

export const brl = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
