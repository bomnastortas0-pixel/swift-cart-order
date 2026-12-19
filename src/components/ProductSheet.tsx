import { useState, useEffect } from "react";
import { Minus, Plus, Check } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { brl, type Product } from "@/lib/menu";
import { useCart } from "@/lib/cart";
import {
  BEVERAGE_OPTIONS,
  getBeverageBottleCount,
  getBeverageSurchargePerKit,
  type BeverageChoice,
} from "@/lib/beverages";

export function ProductSheet({ product, onClose }: { product: (Product & { dbId?: string }) | null; onClose: () => void }) {
  const { add } = useCart();
  const [variant, setVariant] = useState(0);
  const [qty, setQty] = useState(1);
  const [flavors, setFlavors] = useState<string[]>([]);
  const [beverageChoice, setBeverageChoice] = useState<BeverageChoice>("Sukita");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    setVariant(0);
    setQty(1);
    setFlavors([]);
    setBeverageChoice("Sukita");
    setNotes("");
  }, [product?.id]);

  if (!product) return <Sheet open={false} />;
  const isCake = product.id.startsWith("torta-");
  const v = product.variants[variant]!;
  const beverageBottleCount = getBeverageBottleCount(product.id);
  const beverageSurcharge = getBeverageSurchargePerKit(product.id, beverageChoice);
  const cashPrice = v.cash + beverageSurcharge;
  const cardPrice = v.card === null ? null : v.card + beverageSurcharge;
  const flavorDescriptions = product.flavors?.descriptions;
  const toggleFlavor = (f: string) =>
    setFlavors((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : prev.length < (product.flavors?.max ?? 0) ? [...prev, f] : prev,
    );

  const submit = () => {
    const details = [v.label];
    if (flavors.length) details.push(`Sabores: ${flavors.join(", ")}`);
    if (product.items) details.push(product.items.join(" • "));
    if (beverageBottleCount > 0) {
      details.push(`Refrigerante: ${beverageChoice} (${beverageBottleCount} ${beverageBottleCount === 1 ? "garrafa" : "garrafas"} no kit)`);
    }
    if (notes.trim()) details.push(`Obs: ${notes.trim().slice(0, 300)}`);
    add({ productId: product.dbId ?? product.id, variantId: v.id, ...(beverageBottleCount > 0 ? { beverageChoice } : {}), name: product.name, details, cash: cashPrice, card: cardPrice, qty, leadDays: product.leadDays });
    toast.success(`${product.name} no carrinho!`);
    onClose();
  };

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto rounded-t-3xl p-0">
        <img src={product.image} alt={product.name} className="h-44 w-full object-cover" />
        <div className="space-y-5 p-5">
          <SheetHeader className="p-0 text-left">
            <SheetTitle className="font-display text-2xl">{product.name}</SheetTitle>
            <SheetDescription>{product.desc}</SheetDescription>
          </SheetHeader>

          {product.items && (
            <ul className="space-y-1 rounded-2xl bg-secondary p-4 text-sm">
              {product.items.map((i) => (
                <li key={i} className="flex gap-2">
                  <Check className="h-4 w-4 text-primary" /> {i}
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-2">
            <p className="text-sm font-semibold">Escolha a opção</p>
            {product.variants.map((opt, i) => (
              <button
                key={opt.id}
                onClick={() => setVariant(i)}
                className={`flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                  i === variant ? "border-honey bg-honey-soft" : "border-border bg-card"
                }`}
              >
                <span>
                  <span className="font-semibold">{opt.label}</span>
                  {opt.desc && (
                    <span className="block text-xs text-muted-foreground">{opt.desc}</span>
                  )}
                </span>
                <span className="text-right">
                  <span className="font-bold text-primary">{brl(opt.cash)}</span>
                  {opt.card === null && <span className="block text-[11px] text-muted-foreground">Pix / dinheiro</span>}
                  {opt.card !== null && opt.card !== opt.cash && (
                    <span className="block text-[11px] text-muted-foreground">
                      cartão {brl(opt.card)}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>

          {beverageBottleCount > 0 && (
            <div className="space-y-2" role="radiogroup" aria-label="Escolha o refrigerante do kit">
              <p className="text-sm font-semibold">Escolha o refrigerante ({beverageBottleCount} {beverageBottleCount === 1 ? "garrafa" : "garrafas"} por kit)</p>
              {BEVERAGE_OPTIONS.map((option) => (
                <button
                  key={option.name}
                  type="button"
                  role="radio"
                  aria-checked={beverageChoice === option.name}
                  onClick={() => setBeverageChoice(option.name)}
                  className={`flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                    beverageChoice === option.name ? "border-honey bg-honey-soft" : "border-border bg-card"
                  }`}
                >
                  <span className="font-semibold">{option.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {option.pricePerBottle === 0 ? "Sem acréscimo" : `+${brl(option.pricePerBottle)} por garrafa`}
                  </span>
                </button>
              ))}
            </div>
          )}

          {product.flavors && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">
                {product.flavors.label}{" "}
                <span className="text-muted-foreground">
                  ({flavors.length}/{product.flavors.max})
                </span>
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {product.flavors.options.map((f) => (
                  <button
                    key={f}
                    onClick={() => toggleFlavor(f)}
                    aria-pressed={flavors.includes(f)}
                    className={`rounded-2xl border px-3 py-2.5 text-left text-sm transition-all ${
                      flavors.includes(f)
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card"
                    }`}
                  >
                    <span className="block font-semibold">{f}</span>
                    {flavorDescriptions?.[f] && (
                      <span
                        className={`mt-1 block text-xs leading-snug ${
                          flavors.includes(f)
                            ? "text-primary-foreground/85"
                            : "text-muted-foreground"
                        }`}
                      >
                        {flavorDescriptions[f]}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Sabores sujeitos à disponibilidade do dia.
              </p>
            </div>
          )}

          <label className="block space-y-1 text-sm font-semibold">
            <span>{isCake ? "Observações da torta (opcional)" : "Observações do pedido (opcional)"}</span>
            <Textarea
              aria-label={isCake ? "Observações da torta" : "Observações do pedido"}
              placeholder={isCake ? "Escreva aqui algum detalhe que devemos saber sobre a torta…" : "Alguma observação?"}
              value={notes}
              maxLength={300}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-full border border-border">
              <button
                className="p-3"
                onClick={() => setQty(Math.max(1, qty - 1))}
                aria-label="Menos"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-6 text-center font-bold">{qty}</span>
              <button className="p-3" onClick={() => setQty(qty + 1)} aria-label="Mais">
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <Button onClick={submit} className="h-12 flex-1 rounded-full text-base">
              Adicionar · {brl(cashPrice * qty)}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
