import { createFileRoute } from "@tanstack/react-router";
import { Instagram, Phone, CheckCircle2 } from "lucide-react";
import { PHONES, INSTAGRAM } from "@/lib/menu";

export const Route = createFileRoute("/informacoes")({
  head: () => ({
    meta: [
      { title: "Informações — Bom nas Tortas" },
      { name: "description", content: "Prazos, sinal, cancelamento, armazenamento, como fritar salgadinhos e contatos." },
      { property: "og:title", content: "Informações — Bom nas Tortas" },
      { property: "og:description", content: "Tudo o que você precisa saber antes de encomendar." },
    ],
  }),
  component: Info,
});

const regras = [
  "Tortas: pedidos com 1 a 2 dias de antecedência (massa de chocolate: mínimo 24h).",
  "Docinhos, pães e torta salgada: 2 a 3 dias de antecedência.",
  "Sinal de 50% do valor para confirmar o pedido.",
  "Tortas: cancelamento ou alteração com 24h de antecedência. Pães: com 48h.",
  "Modificações podem alterar os valores do catálogo.",
  "A torta vai em embalagem de acrílico com tampa. Mantenha refrigerada.",
  "Pães: guarde bem fechados, em local fresco, de preferência na geladeira.",
  "Cores escuras podem deixar a boca colorida e ter gosto de corante.",
];

const fritar = [
  ["Não descongele", "Frite direto do freezer. Use panela pequena e fina."],
  ["Óleo bem quente", "De 180 a 200 °C, suficiente para cobrir o salgado."],
  ["Poucas unidades", "No máximo 5 a 8 por vez. Se encher, estoura!"],
  ["Apenas 1 minuto", "Criou casquinha leve, já retire. Dourado demais estoura."],
  ["3 minutos no papel", "O recheio termina de aquecer. Aguarde!"],
];

function Info() {
  return (
    <div className="space-y-8 px-4 pb-10 pt-5">
      <h1 className="text-3xl font-extrabold">Leia com atenção</h1>

      <section className="space-y-2">
        {regras.map((r) => (
          <div key={r} className="flex gap-3 rounded-2xl bg-card p-3 text-sm shadow-soft">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" /> {r}
          </div>
        ))}
      </section>

      <section className="rounded-3xl bg-hero p-5 text-primary-foreground">
        <h2 className="text-2xl font-bold">Aprenda a fritar <span className="font-script text-honey">salgadinhos</span></h2>
        <ol className="mt-4 space-y-3">
          {fritar.map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-honey font-bold text-accent-foreground">{i + 1}</span>
              <span className="text-sm"><b>{t}.</b> {d}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Fale conosco</h2>
        {PHONES.map((p) => (
          <a key={p.number} href={p.href} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
            <Phone className="h-5 w-5 text-primary" />
            <span className="font-semibold">{p.number}</span>
            <span className="ml-auto text-xs text-muted-foreground">{p.label}</span>
          </a>
        ))}
        <a href={INSTAGRAM} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
          <Instagram className="h-5 w-5 text-primary" />
          <span className="font-semibold">@bomnastortas</span>
        </a>
        <p className="pt-2 text-center font-script text-xl text-muted-foreground">Qualidade e carinho em cada detalhe!</p>
      </section>
    </div>
  );
}
