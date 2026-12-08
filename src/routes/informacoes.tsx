import { createFileRoute } from "@tanstack/react-router";
import { Instagram, Phone, CheckCircle2 } from "lucide-react";
import { PHONES, INSTAGRAM } from "@/lib/menu";
import { contentValue, SITE_CONTENT_FIELDS, useSiteContent } from "@/lib/site-content";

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

function Info() {
  const { data: copy } = useSiteContent();
  const defaultValue = (key: string) => SITE_CONTENT_FIELDS.find((field) => field.key === key)?.value ?? "";
  const regras = contentValue(copy, "info.rules", defaultValue("info.rules")).split("\n").filter(Boolean);
  const fritar = contentValue(copy, "info.frying.steps", defaultValue("info.frying.steps")).split("\n").filter(Boolean).map((step): [string, string] => {
    const [title = "", ...description] = step.split("|");
    return [title.trim(), description.join("|").trim()];
  });
  const phones = PHONES.map((phone, index) => {
    const number = contentValue(copy, `info.contacts.phone${index + 1}`, phone.number);
    const digits = number.replace(/\D/g, "").replace(/^55/, "");
    return { ...phone, number, href: index === 0 ? `https://wa.me/55${digits}` : `tel:+55${digits}` };
  });
  const instagram = contentValue(copy, "info.contacts.instagram", "@bomnastortas");
  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 pb-10 pt-5 sm:px-6 lg:grid-cols-2 lg:px-8">
      <h1 className="text-3xl font-extrabold lg:col-span-2">{contentValue(copy, "info.heading", "Leia com atenção")}</h1>

      <section className="space-y-2">
        {regras.map((r) => (
          <div key={r} className="flex gap-3 rounded-2xl bg-card p-3 text-sm shadow-soft">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" /> {r}
          </div>
        ))}
      </section>

      <section className="rounded-3xl bg-hero p-5 text-primary-foreground">
        <h2 className="text-2xl font-bold">{contentValue(copy, "info.frying.heading", "Aprenda a fritar salgadinhos")}</h2>
        <ol className="mt-4 space-y-3">
          {fritar.map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-honey font-bold text-accent-foreground">{i + 1}</span>
              <span className="text-sm"><b>{t}.</b> {d}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-2 lg:col-span-2">
        <h2 className="text-xl font-bold">{contentValue(copy, "info.contacts.heading", "Fale conosco")}</h2>
        {phones.map((p) => (
          <a key={p.number} href={p.href} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
            <Phone className="h-5 w-5 text-primary" />
            <span className="font-semibold">{p.number}</span>
            <span className="ml-auto text-xs text-muted-foreground">{p.label}</span>
          </a>
        ))}
        <a href={`https://instagram.com/${instagram.replace(/^@/, "") || INSTAGRAM.split("/").pop()}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
          <Instagram className="h-5 w-5 text-primary" />
          <span className="font-semibold">{instagram}</span>
        </a>
        <p className="pt-2 text-center font-script text-xl text-muted-foreground">{contentValue(copy, "info.closing", "Qualidade e carinho em cada detalhe!")}</p>
      </section>
    </div>
  );
}
