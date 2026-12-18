import { brl, WHATSAPP_NUMBER } from "./menu";
import type { CartItem } from "./cart";

export function buildMessage(opts: {
  items: CartItem[];
  payment: "cash" | "card";
  name: string;
  phone: string;
  landline: string;
  location: string;
  date: string;
  time: string;
  total: number;
  notes?: string;
  orderNumber?: number;
}) {
  const lines: string[] = [];
  lines.push("Olá, *Bom nas Tortas*! 🍰 Gostaria de fazer um pedido:");
  if (opts.orderNumber !== undefined) lines.push(`*Pedido #${String(opts.orderNumber).padStart(4, "0")}*`);
  lines.push("");
  opts.items.forEach((i, idx) => {
    const price = opts.payment === "cash" ? i.cash : (i.card ?? i.cash);
    lines.push(`*${idx + 1}. ${i.qty}x ${i.name}* — ${brl(price * i.qty)}`);
    i.details.forEach((d) => lines.push(`   • ${d}`));
  });
  lines.push("");
  lines.push(`💰 *Total:* ${brl(opts.total)}`);
  lines.push(`🤝 *Sinal (50%):* ${brl(opts.total / 2)}`);
  lines.push(`💳 *Pagamento:* ${opts.payment === "cash" ? "Pix / Dinheiro" : "Cartão (crédito ou débito)"}`);
  const [y, m, d] = opts.date.split("-");
  lines.push(`📅 *Retirada:* ${d}/${m}/${y} às ${opts.time}`);
  lines.push(`📍 *Local:* ${opts.location}`);
  lines.push("");
  lines.push(`👤 ${opts.name}`);
  lines.push(`☎️ Telefone fixo: ${opts.landline}`);
  lines.push(`📱 Celular / WhatsApp: ${opts.phone}`);
  if (opts.notes) lines.push(`📝 ${opts.notes}`);
  lines.push("");
  lines.push("Aguardo a confirmação e os dados para o sinal. Obrigado(a)!");
  return lines.join("\n");
}

export const whatsappUrl = (text: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
