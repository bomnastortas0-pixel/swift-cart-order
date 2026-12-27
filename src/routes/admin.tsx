import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import {
  Plus,
  Trash2,
  ImagePlus,
  Pencil,
  Eye,
  EyeOff,
  ShieldCheck,
  CalendarDays,
  ClipboardList,
  Package,
  Store,
  Users,
  Image as ImageIcon,
  FileText,
  Home,
  ArrowLeft,
  Search,
  LockKeyhole,
  Printer,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useIsAdmin } from "@/lib/useIsAdmin";
import {
  useProducts,
  productsKey,
  categoryImage,
  CATEGORY_META,
  type DbProduct,
} from "@/lib/products";
import {
  LOCATIONS,
  TIMES,
  useLocationHours,
  hoursKey,
  blockedDatesKey,
  type LocationHours,
} from "@/lib/locations";
import { SITE_CONTENT_FIELDS, siteContentId, siteContentKey } from "@/lib/site-content";
import { homeKey } from "@/lib/home";
import { brl, KIT_FESTA_FLAVOR_SLUGS, KIT_FESTA_RECHEIOS, type Variant } from "@/lib/menu";
import { paymentSummary, RECEIPT_METHODS, type ReceiptMethod } from "@/lib/payment";
import { getProductionQueue } from "@/lib/production";
import { TeamManagement } from "@/components/admin/TeamManagement";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Calendar } from "@/components/ui/calendar";
import { isProductAvailable } from "@/lib/product-availability";
import { AdminPreviewProvider, useAdminPreview } from "@/lib/admin-preview";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administração — Bom nas Tortas" },
      { name: "description", content: "Painel do administrador." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Administração — Bom nas Tortas" },
      { property: "og:description", content: "Painel do administrador." },
    ],
  }),
  component: Admin,
});

const ADMIN_PREVIEW_CODE = "1299";
const ADMIN_PREVIEW_SESSION_KEY = "bnt-admin-preview-unlocked";

function Admin() {
  const { user, loading } = useAuth();
  const { isAdmin, loading: l2 } = useIsAdmin();
  const [previewUnlocked, setPreviewUnlocked] = useState(false);
  const [tab, setTab] = useState<
    | "pedidos"
    | "pedidos-rapidos"
    | "calendario"
    | "produção"
    | "imagens"
    | "início"
    | "produtos"
    | "horários"
    | "conteúdo"
    | "equipe"
  >("pedidos");

  useEffect(() => {
    setPreviewUnlocked(sessionStorage.getItem(ADMIN_PREVIEW_SESSION_KEY) === "true");
  }, []);

  const previewMode = !isAdmin && previewUnlocked;

  if (loading || l2) return <p className="p-10 text-center text-muted-foreground">Carregando…</p>;
  if ((!user || !isAdmin) && !previewMode)
    return (
      <AdminPreviewGate
        onUnlock={() => {
          sessionStorage.setItem(ADMIN_PREVIEW_SESSION_KEY, "true");
          setPreviewUnlocked(true);
        }}
      />
    );

  const sections = [
    { id: "pedidos", label: "Pedidos", icon: ClipboardList },
    { id: "pedidos-rapidos", label: "Pedidos rápidos", icon: ClipboardList },
    { id: "calendario", label: "Calendário", icon: CalendarDays },
    { id: "produção", label: "Produção", icon: Package },
    { id: "produtos", label: "Produtos", icon: Store },
    { id: "imagens", label: "Imagens", icon: ImageIcon },
    { id: "início", label: "Página inicial", icon: Home },
    { id: "horários", label: "Horários", icon: CalendarDays },
    { id: "conteúdo", label: "Conteúdo do site", icon: FileText },
    { id: "equipe", label: "Equipe", icon: Users },
  ] as const;

  return (
    <AdminPreviewProvider enabled={previewMode}>
      <div className="admin-portal min-h-screen bg-background text-foreground">
        <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col lg:flex-row">
          <aside className="border-b border-border bg-card/90 p-4 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r lg:p-5">
            <Link
              to="/"
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 text-sm font-semibold text-primary hover:bg-secondary"
            >
              <ArrowLeft className="h-4 w-4" /> Voltar ao app principal
            </Link>
            <div className="mb-5 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary text-primary-foreground">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  Bom nas Tortas
                </p>
                <h1 className="font-display text-lg font-extrabold">Painel do ADM</h1>
              </div>
            </div>
            <nav
              aria-label="Menu administrativo"
              className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:overflow-visible"
            >
              {sections.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${tab === id ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
                >
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </nav>
          </aside>
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            {previewMode && (
              <div
                role="status"
                className="mb-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
              >
                <p className="font-bold">Prévia interativa · alterações somente neste navegador</p>
                <p className="mt-1">
                  Teste os campos, selecione imagens e use os botões. As alterações são simuladas e
                  não serão gravadas no site ou no banco de dados.
                </p>
              </div>
            )}
            <header className="mb-6 flex flex-col justify-between gap-3 rounded-3xl border border-sky-100 bg-white/80 p-5 shadow-sm sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-700">
                  {previewMode
                    ? "Prévia interativa · modo local"
                    : "Área exclusiva da administração"}
                </p>
                <h2 className="mt-1 font-display text-2xl font-extrabold">
                  {sections.find((section) => section.id === tab)?.label}
                </h2>
              </div>
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-sky-100 px-4 py-2.5 text-sm font-bold text-sky-900 hover:bg-sky-200"
              >
                <ArrowLeft className="h-4 w-4" /> Voltar ao app principal
              </Link>
            </header>
            <div>
              {tab === "pedidos" ? (
                <Orders userId={user?.id ?? ""} initialView="list" />
              ) : tab === "pedidos-rapidos" ? (
                <QuickOrderWorkspace userId={user?.id ?? ""} onExit={() => setTab("pedidos")} />
              ) : tab === "calendario" ? (
                <Orders userId={user?.id ?? ""} initialView="calendar" />
              ) : tab === "produção" ? (
                <Production />
              ) : tab === "imagens" ? (
                <SiteImages />
              ) : tab === "início" ? (
                <SiteContent homeOnly />
              ) : tab === "produtos" ? (
                <Products />
              ) : tab === "horários" ? (
                <Hours />
              ) : tab === "equipe" ? (
                <TeamManagement />
              ) : (
                <SiteContent />
              )}
            </div>
          </main>
        </div>
      </div>
    </AdminPreviewProvider>
  );
}

function AdminPreviewGate({ onUnlock }: { onUnlock: () => void }) {
  const [code, setCode] = useState("");
  const [invalid, setInvalid] = useState(false);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (code.trim() !== ADMIN_PREVIEW_CODE) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onUnlock();
  };

  return (
    <div className="admin-portal grid min-h-screen place-items-center bg-background px-4 py-10 text-foreground">
      <section className="w-full max-w-md space-y-5 rounded-3xl border border-sky-100 bg-white p-6 shadow-xl sm:p-8">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-sky-100 text-sky-900">
          <LockKeyhole className="h-7 w-7" />
        </div>
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-700">
            Bom nas Tortas
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-sky-950">
            Prévia do Painel do ADM
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Digite o código para explorar as áreas administrativas. As alterações ficam somente
            nesta prévia local; gravações reais exigem login ADM.
          </p>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <label className="block space-y-1.5 text-sm font-semibold">
            Código de acesso
            <Input
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, "").slice(0, 4));
                setInvalid(false);
              }}
              placeholder="••••"
              aria-invalid={invalid}
              aria-describedby={invalid ? "admin-preview-code-error" : undefined}
              className="h-12 text-center text-xl tracking-[0.5em]"
            />
          </label>
          {invalid && (
            <p id="admin-preview-code-error" role="alert" className="text-sm text-destructive">
              Código incorreto. Confira e tente novamente.
            </p>
          )}
          <Button type="submit" disabled={code.length !== 4} className="h-11 w-full rounded-xl">
            Abrir prévia
          </Button>
        </form>
        <p className="rounded-xl bg-sky-50 p-3 text-xs leading-relaxed text-sky-950">
          Para ver dados protegidos ou fazer alterações, entre com a conta administradora.
        </p>
        <Link to="/" className="block text-center text-sm font-semibold text-sky-800 underline">
          Voltar ao app
        </Link>
      </section>
    </div>
  );
}

/* ---------------- Horários ---------------- */
function Hours() {
  const qc = useQueryClient();
  const { data } = useLocationHours();
  if (!data) return <p className="text-center text-muted-foreground">Carregando…</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Os clientes veem esses horários. Pedidos fora deles mostram o aviso "encomenda sujeita a
        aprovação".
      </p>
      {LOCATIONS.map((l) => (
        <HoursCard
          key={l.id}
          name={l.name}
          initial={
            data.find((h) => h.id === l.id) ?? {
              id: l.id,
              open_time: "08:00",
              close_time: "18:00",
              note: "",
            }
          }
          onSaved={() => qc.invalidateQueries({ queryKey: hoursKey })}
        />
      ))}
      <DateBlocks />
    </div>
  );
}

function DateBlocks() {
  const localPreview = useAdminPreview();
  const qc = useQueryClient();
  const [draft, setDraft] = useState({ unit_id: LOCATIONS[0]!.id, blocked_date: "", reason: "" });
  const { data, isLoading, isError } = useQuery({
    queryKey: [...blockedDatesKey, "admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("unit_date_blocks")
        .select("id, unit_id, blocked_date, reason, created_at")
        .order("blocked_date");
      if (error) throw error;
      return data ?? [];
    },
  });

  const addBlock = async () => {
    if (!draft.blocked_date) {
      toast.error("Escolha uma data");
      return;
    }
    if (localPreview) {
      qc.setQueryData<{ id: string }[]>([...blockedDatesKey, "admin"], (rows = []) => [
        ...rows,
        { ...draft, id: `preview-${crypto.randomUUID()}`, created_at: new Date().toISOString() },
      ]);
      toast.success("Bloqueio simulado nesta prévia; nada foi gravado.");
      setDraft({ ...draft, blocked_date: "", reason: "" });
      return;
    }
    const { error } = await supabase.from("unit_date_blocks").insert({
      unit_id: draft.unit_id,
      blocked_date: draft.blocked_date,
      reason: draft.reason.trim(),
    });
    if (error) {
      toast.error(
        error.code === "23505"
          ? "Essa unidade já está bloqueada nessa data"
          : `Não foi possível bloquear a data: ${error.message}`,
      );
      return;
    }
    toast.success("Data bloqueada para pedidos online");
    setDraft({ ...draft, blocked_date: "", reason: "" });
    await qc.invalidateQueries({ queryKey: blockedDatesKey });
  };

  const removeBlock = async (id: string) => {
    if (!confirm("Remover este bloqueio de data?")) return;
    if (localPreview) {
      qc.setQueryData<{ id: string }[]>([...blockedDatesKey, "admin"], (rows = []) =>
        rows.filter((row) => row.id !== id),
      );
      toast.success("Remoção simulada nesta prévia; nada foi gravado.");
      return;
    }
    const { error } = await supabase.from("unit_date_blocks").delete().eq("id", id);
    if (error) {
      toast.error("Não foi possível remover o bloqueio");
      return;
    }
    toast.success("Bloqueio removido");
    await qc.invalidateQueries({ queryKey: blockedDatesKey });
  };

  return (
    <section className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft">
      <div>
        <h2 className="font-bold">Datas sem retirada</h2>
        <p className="text-xs text-muted-foreground">
          O bloqueio vale somente para a unidade escolhida; o banco também rejeita pedido nessa
          data.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select
          aria-label="Unidade do bloqueio"
          value={draft.unit_id}
          onChange={(event) => setDraft({ ...draft, unit_id: event.target.value })}
          className="h-10 rounded-md border border-input bg-background px-2 text-sm"
        >
          {LOCATIONS.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name}
            </option>
          ))}
        </select>
        <Input
          type="date"
          value={draft.blocked_date}
          onChange={(event) => setDraft({ ...draft, blocked_date: event.target.value })}
        />
      </div>
      <Input
        placeholder="Motivo interno (opcional)"
        maxLength={160}
        value={draft.reason}
        onChange={(event) => setDraft({ ...draft, reason: event.target.value })}
      />
      <Button onClick={() => void addBlock()} className="w-full">
        Bloquear data
      </Button>
      {isLoading && <p className="text-sm text-muted-foreground">Carregando bloqueios…</p>}
      {isError && (
        <p className="text-sm text-destructive">
          Não foi possível ler os bloqueios; confira a migração do calendário.
        </p>
      )}
      {(data ?? []).map((block) => (
        <div
          key={block.id}
          className="flex items-center justify-between gap-2 rounded-xl bg-secondary p-3 text-sm"
        >
          <span>
            {LOCATIONS.find((location) => location.id === block.unit_id)?.name ?? block.unit_id} ·{" "}
            {new Date(`${block.blocked_date}T12:00:00`).toLocaleDateString("pt-BR")}
            {block.reason ? ` · ${block.reason}` : ""}
          </span>
          <button
            aria-label="Remover bloqueio"
            onClick={() => void removeBlock(block.id)}
            className="p-2 text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
    </section>
  );
}

function HoursCard({
  name,
  initial,
  onSaved,
}: {
  name: string;
  initial: LocationHours;
  onSaved: () => void;
}) {
  const localPreview = useAdminPreview();
  const [h, setH] = useState(initial);
  const save = async () => {
    if (h.open_time >= h.close_time) {
      toast.error("A abertura precisa ser antes do fechamento");
      return;
    }
    if (localPreview) {
      toast.success("Horário simulado nesta prévia; nada foi gravado.");
      return;
    }
    const { error } = await supabase
      .from("location_hours")
      .upsert({ ...h, updated_at: new Date().toISOString() });
    if (error) {
      toast.error("Erro ao salvar");
      return;
    }
    toast.success("Horário salvo!");
    onSaved();
  };
  return (
    <div className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft">
      <p className="font-bold">{name}</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs">
          Abre às
          <Input
            type="time"
            value={h.open_time}
            onChange={(e) => setH({ ...h, open_time: e.target.value })}
          />
        </label>
        <label className="text-xs">
          Fecha às
          <Input
            type="time"
            value={h.close_time}
            onChange={(e) => setH({ ...h, close_time: e.target.value })}
          />
        </label>
      </div>
      <Input
        placeholder="Observação (ex: fechado aos domingos)"
        maxLength={120}
        value={h.note}
        onChange={(e) => setH({ ...h, note: e.target.value })}
      />
      <Button onClick={save} className="w-full rounded-2xl">
        Salvar horário
      </Button>
    </div>
  );
}

/* ---------------- Conteúdo do site ---------------- */
function SiteContent({ homeOnly = false }: { homeOnly?: boolean }) {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: siteContentKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("home_items")
        .select("id, title, body, image_url, kind")
        .eq("kind", "site_content");
      if (error) throw error;
      return data ?? [];
    },
  });

  if (isLoading) return <p className="text-center text-muted-foreground">Carregando conteúdo…</p>;
  if (isError || !data)
    return (
      <p className="text-center text-destructive">
        Não foi possível carregar o conteúdo. Confira a conexão com o banco.
      </p>
    );

  const visibleFields = SITE_CONTENT_FIELDS.filter((field) =>
    homeOnly
      ? field.section === "Página inicial" || field.section === "Categorias"
      : field.section !== "Página inicial" && field.section !== "Categorias",
  );
  const sections = [...new Set(visibleFields.map((field) => field.section))];
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-secondary p-4 text-sm">
        <p className="font-bold">
          {homeOnly
            ? "Edite a página inicial que os clientes veem"
            : "Edite o conteúdo público do site"}
        </p>
        <p className="mt-1 text-muted-foreground">
          {homeOnly
            ? "Altere títulos, chamadas, textos e fotos da capa e das categorias. Entre com a conta ADM para publicar as mudanças; o código 1299 é somente prévia local."
            : "Edite informações e conteúdo público do site. Produtos, preços e fotos de produtos continuam na aba Produtos."}
        </p>
      </div>
      {sections.map((section) => (
        <section key={section} className="space-y-3">
          <h2 className="text-lg font-bold">{section}</h2>
          {visibleFields
            .filter((field) => field.section === section)
            .map((field) => (
              <SiteContentCard
                key={field.key}
                field={field}
                row={data.find((item) => item.title === field.key)}
                onSaved={() => qc.invalidateQueries({ queryKey: siteContentKey })}
              />
            ))}
        </section>
      ))}
      {!homeOnly && <Announcements />}
    </div>
  );
}

function SiteImages() {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: siteContentKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("home_items")
        .select("id, title, body, image_url, kind")
        .eq("kind", "site_content");
      if (error) throw error;
      return data ?? [];
    },
  });
  const imageFields = SITE_CONTENT_FIELDS.filter(
    (field) => field.image && ["Página inicial", "Categorias"].includes(field.section),
  );

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-secondary p-4">
        <h2 className="font-bold">Fotos da página inicial</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Troque a foto da capa e as imagens dos cards de categoria. Escolha uma foto e toque em
          Salvar para atualizar o site.
        </p>
      </section>
      {isLoading && <p className="text-sm text-muted-foreground">Carregando fotos salvas…</p>}
      {isError && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 p-3 text-sm text-destructive"
        >
          Não foi possível carregar as fotos salvas. Você ainda pode escolher uma imagem; ao salvar,
          o painel informará se há problema de conexão ou permissão no banco.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {imageFields.map((field) => {
          const row = data?.find((item) => item.title === field.key);
          return (
            <SiteContentCard
              key={`${field.key}:${row?.image_url ?? "default"}`}
              field={field}
              row={row}
              onSaved={() => {
                void qc.invalidateQueries({ queryKey: siteContentKey });
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

type AnnouncementDraft = {
  id?: string;
  title: string;
  body: string;
  unit_id: string;
  starts_at: string;
  ends_at: string;
  active: boolean;
};
function datetimeLocalValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function Announcements() {
  const localPreview = useAdminPreview();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<AnnouncementDraft | null>(null);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-announcements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("home_items")
        .select("id, title, body, unit_id, starts_at, ends_at, active")
        .eq("kind", "aviso")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const save = async () => {
    if (!draft || (!draft.title.trim() && !draft.body.trim())) {
      toast.error("Informe um título ou texto para o aviso");
      return;
    }
    if (draft.starts_at && draft.ends_at && new Date(draft.ends_at) <= new Date(draft.starts_at)) {
      toast.error("O fim do aviso precisa ser posterior ao início");
      return;
    }
    if (localPreview) {
      const row = {
        id: draft.id ?? `preview-${crypto.randomUUID()}`,
        ...draft,
        kind: "aviso",
        image_url: null,
        sort: 0,
      };
      qc.setQueryData<{ id: string }[]>(["admin-announcements"], (rows = []) =>
        draft.id ? rows.map((item) => (item.id === draft.id ? row : item)) : [row, ...rows],
      );
      toast.success("Aviso simulado nesta prévia; nada foi gravado.");
      setDraft(null);
      return;
    }
    const values = {
      kind: "aviso",
      title: draft.title.trim(),
      body: draft.body.trim(),
      unit_id: draft.unit_id || null,
      starts_at: draft.starts_at ? new Date(draft.starts_at).toISOString() : null,
      ends_at: draft.ends_at ? new Date(draft.ends_at).toISOString() : null,
      active: draft.active,
      image_url: null,
      sort: 0,
    };
    const result = draft.id
      ? await supabase
          .from("home_items")
          .update(values as never)
          .eq("id", draft.id)
      : await supabase.from("home_items").insert(values as never);
    if (result.error) {
      toast.error(`Não foi possível salvar o aviso: ${result.error.message}`);
      return;
    }
    toast.success("Aviso salvo");
    setDraft(null);
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
      qc.invalidateQueries({ queryKey: homeKey }),
    ]);
  };

  const remove = async (id: string) => {
    if (!confirm("Excluir este aviso?")) return;
    if (localPreview) {
      qc.setQueryData<{ id: string }[]>(["admin-announcements"], (rows = []) =>
        rows.filter((row) => row.id !== id),
      );
      toast.success("Exclusão simulada nesta prévia; nada foi gravado.");
      return;
    }
    const { error } = await supabase.from("home_items").delete().eq("id", id);
    if (error) {
      toast.error("Não foi possível excluir o aviso");
      return;
    }
    toast.success("Aviso excluído");
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
      qc.invalidateQueries({ queryKey: homeKey }),
    ]);
  };

  return (
    <section className="space-y-3 border-t border-border pt-5">
      <div>
        <h2 className="text-lg font-bold">Avisos no topo do site</h2>
        <p className="text-sm text-muted-foreground">
          Agende por unidade, data e período. Avisos desativados ou fora da vigência não aparecem.
        </p>
      </div>
      <Button
        onClick={() =>
          setDraft({ title: "", body: "", unit_id: "", starts_at: "", ends_at: "", active: true })
        }
        className="w-full rounded-2xl"
      >
        Novo aviso
      </Button>
      {isLoading && <p className="text-sm text-muted-foreground">Carregando avisos…</p>}
      {isError && <p className="text-sm text-destructive">Não foi possível carregar os avisos.</p>}
      {(data ?? []).map((notice) => (
        <div
          key={notice.id}
          className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-3"
        >
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{notice.title || notice.body}</p>
            {notice.title && notice.body && (
              <p className="text-sm text-muted-foreground">{notice.body}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {notice.unit_id === "bistro"
                ? "Bistrô"
                : notice.unit_id === "padaria"
                  ? "Padaria"
                  : "Todas as unidades"}{" "}
              · {notice.active ? "Ativo" : "Inativo"}
            </p>
            {(notice.starts_at || notice.ends_at) && (
              <p className="text-xs text-muted-foreground">
                {notice.starts_at
                  ? new Date(notice.starts_at).toLocaleString("pt-BR")
                  : "Sem início"}{" "}
                –{" "}
                {notice.ends_at ? new Date(notice.ends_at).toLocaleString("pt-BR") : "Sem término"}
              </p>
            )}
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setDraft({
                  id: notice.id,
                  title: notice.title,
                  body: notice.body,
                  unit_id: notice.unit_id ?? "",
                  starts_at: datetimeLocalValue(notice.starts_at),
                  ends_at: datetimeLocalValue(notice.ends_at),
                  active: notice.active,
                })
              }
            >
              Editar
            </Button>
            <button
              onClick={() => void remove(notice.id)}
              aria-label="Excluir aviso"
              className="p-2 text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
      {draft && (
        <div className="space-y-3 rounded-2xl border-2 border-primary/20 bg-card p-4">
          <Field label="Título">
            <Input
              maxLength={120}
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
          </Field>
          <Field label="Texto">
            <Textarea
              rows={3}
              maxLength={500}
              value={draft.body}
              onChange={(event) => setDraft({ ...draft, body: event.target.value })}
            />
          </Field>
          <Field label="Unidade">
            <select
              value={draft.unit_id}
              onChange={(event) => setDraft({ ...draft, unit_id: event.target.value })}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Todas as unidades</option>
              <option value="bistro">Bistrô</option>
              <option value="padaria">Padaria</option>
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Começa em">
              <Input
                type="datetime-local"
                value={draft.starts_at}
                onChange={(event) => setDraft({ ...draft, starts_at: event.target.value })}
              />
            </Field>
            <Field label="Termina em">
              <Input
                type="datetime-local"
                value={draft.ends_at}
                onChange={(event) => setDraft({ ...draft, ends_at: event.target.value })}
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
            />{" "}
            Aviso ativo
          </label>
          <div className="flex gap-2">
            <Button onClick={() => void save()} className="flex-1">
              Salvar aviso
            </Button>
            <Button variant="outline" onClick={() => setDraft(null)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

type SiteContentRow = {
  id: string;
  title: string;
  body: string;
  image_url: string | null;
  kind: string;
};
function SiteContentCard({
  field,
  row,
  onSaved,
}: {
  field: (typeof SITE_CONTENT_FIELDS)[number];
  row: SiteContentRow | undefined;
  onSaved: () => void;
}) {
  const localPreview = useAdminPreview();
  const previewImageKey = `bnt-admin-preview-image:${field.key}`;
  const previewTextKey = `bnt-admin-preview-text:${field.key}`;
  const [value, setValue] = useState(row?.body ?? field.value);
  const [image, setImage] = useState(() => {
    const saved = localPreview ? sessionStorage.getItem(previewImageKey) : null;
    if (saved !== null) return saved === "__default__" ? null : saved;
    return row?.image_url ?? (field.image ? field.value : null);
  });
  const [busy, setBusy] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);

  useEffect(() => {
    const saved = localPreview ? sessionStorage.getItem(previewTextKey) : null;
    setValue(saved ?? row?.body ?? field.value);
  }, [row?.body, field.value, localPreview, previewTextKey]);
  useEffect(() => {
    const saved = localPreview ? sessionStorage.getItem(previewImageKey) : null;
    setImage(
      saved !== null
        ? saved === "__default__"
          ? null
          : saved
        : (row?.image_url ?? (field.image ? field.value : null)),
    );
  }, [row?.image_url, field.value, field.image, localPreview, previewImageKey]);

  const save = async () => {
    if (processingImage || busy) return;
    if (localPreview) {
      if (field.image) sessionStorage.setItem(previewImageKey, image ?? "__default__");
      else sessionStorage.setItem(previewTextKey, value);
      toast.success(
        field.image
          ? "Imagem salva somente nesta prévia local."
          : "Texto salvo somente nesta prévia local.",
      );
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from("home_items").upsert(
        {
          id: siteContentId(field.key),
          kind: "site_content",
          title: field.key,
          body: field.image ? "" : value,
          image_url: field.image ? image : null,
          sort: SITE_CONTENT_FIELDS.findIndex((item) => item.key === field.key),
          active: true,
        } as never,
        { onConflict: "id" },
      );
      if (error) throw error;
      toast.success("Conteúdo salvo!");
      onSaved();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Falha de conexão ou permissão no banco.";
      toast.error(`Não foi possível salvar: ${message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <Field label={field.label}>
        {field.image ? (
          <div className="space-y-2" aria-busy={processingImage}>
            <label className="block cursor-pointer overflow-hidden rounded-xl border border-border">
              <img
                src={image || field.value}
                alt={field.label}
                className="h-40 w-full object-cover"
              />
              <span className="flex items-center justify-center gap-2 bg-secondary px-3 py-2 text-sm font-semibold">
                <ImagePlus className="h-4 w-4" /> Escolher imagem
              </span>
              <input
                type="file"
                accept="image/*"
                aria-label="Selecionar imagem"
                className="sr-only"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  setProcessingImage(true);
                  try {
                    setImage(await resizeImage(file));
                    toast.success(
                      localPreview
                        ? "Prévia pronta. Salve para guardar a foto somente neste navegador."
                        : "Prévia pronta. Toque em Salvar para atualizar a foto.",
                    );
                  } catch (error) {
                    const message =
                      error instanceof Error ? error.message : "Formato não suportado.";
                    toast.error(`Não foi possível preparar a imagem: ${message}`);
                  } finally {
                    setProcessingImage(false);
                    event.target.value = "";
                  }
                }}
              />
            </label>
            {processingImage && (
              <p role="status" className="text-xs font-medium text-primary">
                Preparando a foto… aguarde antes de salvar.
              </p>
            )}
            {image && image !== field.value && (
              <button
                onClick={() => setImage(null)}
                className="text-xs font-semibold text-destructive underline"
              >
                Voltar à imagem padrão
              </button>
            )}
          </div>
        ) : field.multiline ? (
          <Textarea rows={4} value={value} onChange={(event) => setValue(event.target.value)} />
        ) : (
          <Input value={value} onChange={(event) => setValue(event.target.value)} />
        )}
      </Field>
      <Button disabled={busy || processingImage} onClick={save} className="w-full rounded-xl">
        {processingImage ? "Preparando foto…" : busy ? "Salvando…" : "Salvar"}
      </Button>
    </div>
  );
}

/* ---------------- Pedidos ---------------- */
type Order = {
  id: string;
  order_number: number;
  items: { name: string; qty: number; details: string[]; productId?: string; category?: string }[];
  total: number;
  payment: string;
  desired_date: string | null;
  desired_time: string | null;
  pickup_location: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_landline: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  order_origin?: string;
};
const ORDER_STATUSES = [
  { value: "pendente", label: "Pendente" },
  { value: "cancelado", label: "Cancelado" },
  { value: "entregue", label: "Entregue" },
] as const;
const displayOrderStatus = (status: string) =>
  status === "cancelado"
    ? "cancelado"
    : status === "entregue" || status === "retirado/concluído"
      ? "entregue"
      : "pendente";
const adminPaymentKey = ["admin-order-payments"];
const toLocalDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

type ProductCategoryInfo = { category: string; items: string[] };

function categoriesForOrder(order: Order, productCategories: Map<string, ProductCategoryInfo>) {
  const categories = new Set<string>();
  for (const item of order.items) {
    if (item.category) categories.add(item.category);
    else if (item.productId) {
      const product = productCategories.get(item.productId);
      if (!product) continue;
      categories.add(product.category);
      if (product.category === "kits") {
        const included = product.items.join(" ").toLocaleLowerCase("pt-BR");
        if (/salgad|empadinh|croissant|italian|pão de queijo/.test(included))
          categories.add("salgados");
        if (/docinho|brigadeiro|beijinho|chocolate|sonho/.test(included))
          categories.add("docinhos");
        if (/torta/.test(included)) categories.add("tortas");
        if (/pão|paes|pães/.test(included)) categories.add("paes");
      }
    }
  }
  return [...categories];
}

function Orders({ userId, initialView }: { userId: string; initialView: "list" | "calendar" }) {
  const localPreview = useAdminPreview();
  const qc = useQueryClient();
  const [statusDrafts, setStatusDrafts] = useState<Record<string, string>>({});
  const [savingStatusId, setSavingStatusId] = useState<string | null>(null);
  const [manualOrderOpen, setManualOrderOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("todas");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [originFilter, setOriginFilter] = useState("todos");
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [printingOrderId, setPrintingOrderId] = useState<string | null>(null);
  const { data: products } = useProducts();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data as unknown as Order[];
    },
    refetchInterval: localPreview ? false : 15_000,
  });
  const orderIds = data?.map((order) => order.id) ?? [];
  const { data: paymentData, isError: paymentsError } = useQuery({
    queryKey: [...adminPaymentKey, orderIds],
    enabled: orderIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_payments")
        .select("id, order_id, amount, method, reference, created_at")
        .in("order_id", orderIds)
        .order("created_at");
      if (error) throw error;
      return data ?? [];
    },
  });
  const productCategories = new Map<string, ProductCategoryInfo>();
  for (const product of products ?? []) {
    const categoryInfo = { category: product.category, items: product.items ?? [] };
    productCategories.set(product.id, categoryInfo);
    if (product.slug) productCategories.set(product.slug, categoryInfo);
  }
  const selectedDateKey = selectedDate ? toLocalDateKey(selectedDate) : null;
  const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");
  const filteredOrders = (data ?? []).filter((order) => {
    const searchable = [
      String(order.order_number),
      order.customer_name,
      order.customer_phone,
      order.customer_landline,
      order.notes,
      ...order.items.map((item) => `${item.name} ${item.details.join(" ")}`),
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase("pt-BR");
    if (normalizedSearch && !searchable.includes(normalizedSearch)) return false;
    if (originFilter === "online" && order.order_origin === "manual") return false;
    if (originFilter === "manual" && order.order_origin !== "manual") return false;
    if (
      categoryFilter !== "todas" &&
      !categoriesForOrder(order, productCategories).includes(categoryFilter)
    )
      return false;
    if (statusFilter !== "todos" && displayOrderStatus(order.status) !== statusFilter) return false;
    if (selectedDateKey && order.desired_date !== selectedDateKey) return false;
    return true;
  });
  const scheduledDates = [
    ...new Set((data ?? []).flatMap((order) => (order.desired_date ? [order.desired_date] : []))),
  ].map((date) => new Date(`${date}T12:00:00`));
  const selectedDayOrders = selectedDateKey
    ? (data ?? []).filter((order) => order.desired_date === selectedDateKey)
    : [];
  const pendingOrders = (data ?? []).filter(
    (order) => displayOrderStatus(order.status) === "pendente",
  ).length;
  const todayKey = toLocalDateKey(new Date());
  const todayPickups = (data ?? []).filter(
    (order) => order.desired_date === todayKey && displayOrderStatus(order.status) !== "cancelado",
  ).length;
  const canceledOrders = (data ?? []).filter(
    (order) => displayOrderStatus(order.status) === "cancelado",
  ).length;
  useEffect(() => {
    if (!printingOrderId) return;
    const finishPrint = () => {
      document.body.classList.remove("admin-print-mode");
      setPrintingOrderId(null);
    };
    window.addEventListener("afterprint", finishPrint);
    return () => window.removeEventListener("afterprint", finishPrint);
  }, [printingOrderId]);

  const printOrder = (id: string) => {
    setPrintingOrderId(id);
    document.body.classList.add("admin-print-mode");
    requestAnimationFrame(() => window.print());
  };

  const update = async (id: string, patch: Partial<Order>) => {
    if (localPreview) {
      qc.setQueryData<Order[]>(["admin-orders"], (orders = []) =>
        orders.map((order) => (order.id === id ? { ...order, ...patch } : order)),
      );
      toast.success("Alteração simulada nesta prévia local.");
      return true;
    }
    const { error } = await supabase
      .from("orders")
      .update(patch as never)
      .eq("id", id);
    if (error) {
      toast.error(`Não foi possível salvar: ${error.message}`);
      return false;
    }
    toast.success("Pedido atualizado");
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
    return true;
  };

  const confirmStatus = async (order: Order) => {
    const status = statusDrafts[order.id];
    if (!status || status === displayOrderStatus(order.status)) return;
    setSavingStatusId(order.id);
    const saved = await update(order.id, { status });
    if (saved)
      setStatusDrafts((drafts) => {
        const next = { ...drafts };
        delete next[order.id];
        return next;
      });
    setSavingStatusId(null);
  };

  if (manualOrderOpen) {
    return (
      <ManualOrderForm
        userId={userId}
        onCancel={() => setManualOrderOpen(false)}
        onSaved={async () => {
          setManualOrderOpen(false);
          if (localPreview) return;
          await Promise.all([
            qc.invalidateQueries({ queryKey: ["admin-orders"] }),
            qc.invalidateQueries({ queryKey: adminPaymentKey }),
          ]);
        }}
      />
    );
  }

  if (isLoading) return <p className="text-center text-muted-foreground">Carregando…</p>;

  return (
    <div className="space-y-3">
      <style>{`
        .thermal-receipt { display: none; }
        @media print {
          @page { size: 58mm auto; margin: 0; }
          html, body { width: 58mm !important; margin: 0 !important; padding: 0 !important; background: #fff !important; }
          body.admin-print-mode * { visibility: hidden !important; }
          body.admin-print-mode [data-admin-print-target="true"],
          body.admin-print-mode [data-admin-print-target="true"] * { visibility: visible !important; }
          body.admin-print-mode [data-admin-print-target="true"] { position: absolute !important; top: 0 !important; left: 0 !important; width: 58mm !important; max-width: 58mm !important; box-sizing: border-box !important; margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; color: #111 !important; background: #fff !important; }
          body.admin-print-mode [data-admin-print-target="true"] > * { display: none !important; }
          body.admin-print-mode [data-admin-print-target="true"] > .thermal-receipt { display: block !important; visibility: visible !important; }
          body.admin-print-mode .thermal-receipt, body.admin-print-mode .thermal-receipt * { visibility: visible !important; }
          .thermal-receipt { display: block !important; width: 58mm !important; box-sizing: border-box !important; padding: 4mm 5mm !important; color: #000 !important; background: #fff !important; font-family: ui-monospace, SFMono-Regular, Menlo, monospace !important; font-size: 10px !important; line-height: 1.35 !important; overflow-wrap: anywhere !important; }
          .thermal-receipt header { padding-bottom: 8px; margin-bottom: 8px; text-align: center; border-bottom: 1px dashed #000; }
          .thermal-receipt h2 { margin: 0 0 4px; font-size: 13px; font-weight: 800; }
          .thermal-receipt p { margin: 2px 0; }
          .thermal-receipt section { padding-bottom: 7px; margin-bottom: 7px; border-bottom: 1px dashed #000; }
          .thermal-receipt ul { padding: 0; margin: 0; list-style: none; }
          .thermal-receipt li { padding: 5px 0; border-bottom: 1px dotted #777; }
          .thermal-receipt .receipt-item-name { font-weight: 800; }
          .thermal-receipt .receipt-details { margin-top: 2px; }
          .thermal-receipt .receipt-total { padding-top: 7px; margin-top: 7px; border-top: 1px dashed #000; font-size: 12px; font-weight: 800; }
          .thermal-receipt .receipt-footer { margin-top: 9px; text-align: center; font-size: 9px; }
        }
      `}</style>
      <section className="overflow-hidden rounded-3xl border border-sky-100 bg-gradient-to-br from-white via-sky-50 to-blue-100 p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-700">
              Central de atendimento
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-sky-950">
              Gestão de pedidos
            </h2>
            <p className="mt-1 text-sm text-sky-900/75">
              Acompanhe pedidos online e anote encomendas recebidas pela equipe.
            </p>
          </div>
          <Button onClick={() => setManualOrderOpen((open) => !open)} className="shrink-0">
            <Plus className="h-4 w-4" />{" "}
            {manualOrderOpen ? "Fechar pedido rápido" : "Pedido rápido"}
          </Button>
        </div>
      </section>
      <section aria-label="Resumo dos pedidos" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <AdminOrderMetric
          label="Pedidos no painel"
          count={(data ?? []).length}
          detail="Últimos 500 carregados"
        />
        <AdminOrderMetric
          label="Pendentes"
          count={pendingOrders}
          detail="Precisam de acompanhamento"
        />
        <AdminOrderMetric
          label="Retiradas hoje"
          count={todayPickups}
          detail={new Date().toLocaleDateString("pt-BR")}
        />
        <AdminOrderMetric
          label="Cancelados"
          count={canceledOrders}
          detail="Não entram na fila de produção"
        />
      </section>
      <section className="grid gap-3 rounded-3xl border border-sky-100 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-sm font-semibold sm:col-span-2">
          Buscar pedido
          <span className="relative block">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nome, telefone, número, produto ou observação"
              className="pl-9"
            />
          </span>
        </label>
        <label className="space-y-1 text-sm font-semibold">
          Origem
          <select
            value={originFilter}
            onChange={(event) => setOriginFilter(event.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-background px-3"
          >
            <option value="todos">Todas as origens</option>
            <option value="online">Pedidos do app</option>
            <option value="manual">Anotados pela equipe</option>
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold">
          Categoria do pedido
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-background px-3"
          >
            <option value="todas">Todas as categorias</option>
            {CATEGORY_META.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm font-semibold">
          Situação
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-background px-3"
          >
            <option value="todos">Todos os status</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </label>
      </section>
      {initialView === "calendar" && (
        <section className="grid gap-4 rounded-3xl border border-border bg-card p-4 shadow-sm md:grid-cols-[minmax(280px,auto)_1fr] md:items-center">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            modifiers={{ scheduled: scheduledDates }}
            modifiersClassNames={{ scheduled: "bg-sky-100 font-extrabold text-sky-900" }}
            className="mx-auto"
          />
          <div className="space-y-2 rounded-2xl bg-sky-50 p-4">
            <h3 className="font-bold text-sky-950">Agenda de retiradas</h3>
            <p className="text-sm text-sky-900/80">
              Os dias em azul têm pedidos agendados. Selecione uma data para ver somente os pedidos
              daquele dia.
            </p>
            {selectedDateKey ? (
              <p className="font-semibold text-sky-950">
                {new Date(`${selectedDateKey}T12:00:00`).toLocaleDateString("pt-BR")} ·{" "}
                {selectedDayOrders.length} {selectedDayOrders.length === 1 ? "pedido" : "pedidos"}
              </p>
            ) : (
              <p className="text-sm font-semibold text-sky-950">
                Nenhuma data selecionada · {scheduledDates.length} dias com pedidos.
              </p>
            )}
            {selectedDate && (
              <Button variant="outline" size="sm" onClick={() => setSelectedDate(undefined)}>
                Limpar data
              </Button>
            )}
          </div>
        </section>
      )}
      <p className="text-xs font-semibold text-muted-foreground">
        {filteredOrders.length}{" "}
        {filteredOrders.length === 1 ? "pedido encontrado" : "pedidos encontrados"}
        {selectedDateKey
          ? ` para ${new Date(`${selectedDateKey}T12:00:00`).toLocaleDateString("pt-BR")}`
          : ""}
      </p>
      {!data?.length && (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Nenhum pedido recebido ainda. Os pedidos dos clientes aparecerão aqui automaticamente.
        </p>
      )}
      {data?.length && filteredOrders.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Nenhum pedido corresponde aos filtros selecionados.
        </p>
      )}
      {filteredOrders.map((o) => (
        <div
          key={o.id}
          data-admin-print-target={printingOrderId === o.id ? "true" : undefined}
          className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft"
        >
          <article className="thermal-receipt" aria-label={`Cupom do pedido ${o.order_number}`}>
            <header>
              <h2>Bom nas Tortas</h2>
              <p>PEDIDO #{String(o.order_number).padStart(4, "0")}</p>
              <p>{new Date(o.created_at).toLocaleString("pt-BR")}</p>
            </header>
            <section>
              <p>
                <b>CLIENTE:</b> {o.customer_name || "Não informado"}
              </p>
              {o.customer_phone && (
                <p>
                  <b>TELEFONE:</b> {o.customer_phone}
                </p>
              )}
              <p>
                <b>RETIRADA:</b>{" "}
                {o.desired_date
                  ? new Date(`${o.desired_date}T12:00:00`).toLocaleDateString("pt-BR")
                  : "A combinar"}
                {o.desired_time ? ` às ${o.desired_time}` : ""}
              </p>
              <p>
                <b>STATUS:</b>{" "}
                {ORDER_STATUSES.find((status) => status.value === displayOrderStatus(o.status))
                  ?.label ?? o.status}
              </p>
              <p>
                <b>LOCAL:</b> {o.pickup_location || "A combinar"}
              </p>
            </section>
            <ul>
              {o.items.map((item, index) => (
                <li key={index}>
                  <div className="receipt-item-name">
                    {item.qty}x {item.name}
                  </div>
                  {item.details.length > 0 && (
                    <div className="receipt-details">{item.details.join(" · ")}</div>
                  )}
                </li>
              ))}
            </ul>
            {o.notes && (
              <p>
                <b>OBSERVAÇÕES:</b> {o.notes}
              </p>
            )}
            <p>
              <b>PAGAMENTO:</b> {o.payment}
            </p>
            <p className="receipt-total">TOTAL: {brl(Number(o.total))}</p>
            <p className="receipt-footer">Obrigado pela preferência!</p>
          </article>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-primary">
                Pedido #{String(o.order_number).padStart(4, "0")}
              </p>
              <p className="font-bold">{o.customer_name || "Cliente"}</p>
              <p className="text-xs text-muted-foreground">
                Recebido em {new Date(o.created_at).toLocaleString("pt-BR")}
              </p>
              {o.order_origin === "manual" && (
                <span className="mt-1 inline-flex rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-900">
                  Anotado pela equipe
                </span>
              )}
              {categoriesForOrder(o, productCategories).map((category) => (
                <span
                  key={category}
                  className="ml-1 mt-1 inline-flex rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold"
                >
                  {CATEGORY_META.find((item) => item.id === category)?.name ?? "Outros"}
                </span>
              ))}
              {o.customer_landline && (
                <p className="text-sm text-muted-foreground">Fixo: {o.customer_landline}</p>
              )}
              {o.customer_phone && (
                <a
                  className="text-sm text-primary underline"
                  href={`https://wa.me/55${o.customer_phone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Celular/WhatsApp: {o.customer_phone}
                </a>
              )}
            </div>
            <div className="no-print flex shrink-0 flex-col items-stretch gap-2">
              <Button size="sm" variant="outline" onClick={() => printOrder(o.id)}>
                <Printer className="h-4 w-4" /> Imprimir pedido
              </Button>
              <select
                aria-label={`Status do pedido ${o.order_number}`}
                value={statusDrafts[o.id] ?? displayOrderStatus(o.status)}
                onChange={(e) =>
                  setStatusDrafts((drafts) => ({ ...drafts, [o.id]: e.target.value }))
                }
                className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold"
              >
                {ORDER_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                disabled={
                  !statusDrafts[o.id] ||
                  statusDrafts[o.id] === displayOrderStatus(o.status) ||
                  savingStatusId === o.id
                }
                onClick={() => void confirmStatus(o)}
              >
                {savingStatusId === o.id ? "Salvando…" : "Confirmar"}
              </Button>
            </div>
          </div>
          <div className="admin-print-only space-y-1 text-sm">
            <p>
              <b>Status:</b>{" "}
              {ORDER_STATUSES.find((status) => status.value === displayOrderStatus(o.status))
                ?.label ?? o.status}
            </p>
            <p>
              <b>Retirada:</b>{" "}
              {o.desired_date
                ? new Date(`${o.desired_date}T12:00:00`).toLocaleDateString("pt-BR")
                : "A combinar"}
              {o.desired_time ? ` às ${o.desired_time}` : ""}
            </p>
            <p>
              <b>Unidade:</b> {o.pickup_location || "A combinar"}
            </p>
            <p>
              <b>Pagamento:</b> {o.payment} · <b>Total:</b> {brl(Number(o.total))}
            </p>
          </div>
          <ul className="text-sm">
            {o.items.map((i, idx) => (
              <li key={idx}>
                {i.qty}x {i.name}{" "}
                <span className="text-xs text-muted-foreground">— {i.details.join(" · ")}</span>
              </li>
            ))}
          </ul>
          {o.notes && (
            <p className="text-xs text-muted-foreground">
              <b>Observações:</b> {o.notes}
            </p>
          )}
          <div className="no-print grid grid-cols-2 gap-2">
            <Input
              type="date"
              defaultValue={o.desired_date ?? ""}
              onBlur={(e) =>
                e.target.value !== o.desired_date && update(o.id, { desired_date: e.target.value })
              }
            />
            <select
              defaultValue={o.desired_time ?? ""}
              onChange={(e) => update(o.id, { desired_time: e.target.value })}
              className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
            >
              <option value="">Horário</option>
              {TIMES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <select
            className="no-print h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            defaultValue={o.pickup_location ?? ""}
            onChange={(e) => update(o.id, { pickup_location: e.target.value })}
          >
            {LOCATIONS.map((l) => (
              <option key={l.id}>{l.name}</option>
            ))}
          </select>
          <div className="no-print flex justify-between text-sm">
            <span className="text-muted-foreground">{o.payment}</span>
            <b className="text-primary">{brl(Number(o.total))}</b>
          </div>
          <div className="no-print">
            <OrderPayments
              orderId={o.id}
              total={Number(o.total)}
              entries={(paymentData ?? []).filter((payment) => payment.order_id === o.id)}
              unavailable={paymentsError}
              onSaved={(entry) => {
                if (localPreview && entry) {
                  qc.setQueryData<OrderPaymentEntry[]>(
                    [...adminPaymentKey, orderIds],
                    (rows = []) => [...rows, entry],
                  );
                } else if (!localPreview) {
                  void qc.invalidateQueries({ queryKey: adminPaymentKey });
                }
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function AdminOrderMetric({
  label,
  count,
  detail,
}: {
  label: string;
  count: number;
  detail: string;
}) {
  return (
    <article className="rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight text-sky-950">{count}</p>
      <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
    </article>
  );
}

function QuickOrderWorkspace({ userId, onExit }: { userId: string; onExit: () => void }) {
  const localPreview = useAdminPreview();
  const qc = useQueryClient();
  const [menuUrl, setMenuUrl] = useState("");

  useEffect(() => {
    setMenuUrl(new URL("/pedido-rapido", window.location.origin).toString());
  }, []);

  useEffect(() => {
    const cleanup = () => document.body.classList.remove("quick-qr-print-mode");
    window.addEventListener("afterprint", cleanup);
    return () => {
      window.removeEventListener("afterprint", cleanup);
      cleanup();
    };
  }, []);

  const printCode = () => {
    if (!menuUrl) return;
    document.body.classList.add("quick-qr-print-mode");
    window.requestAnimationFrame(() => window.print());
  };

  const onSaved = async () => {
    if (!localPreview) {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin-orders"] }),
        qc.invalidateQueries({ queryKey: adminPaymentKey }),
      ]);
    }
    onExit();
  };

  return (
    <div className="space-y-6">
      <style>{`
        @media print {
          @page { size: 58mm auto; margin: 0; }
          html, body { width: 58mm !important; margin: 0 !important; padding: 0 !important; background: #fff !important; }
          body.quick-qr-print-mode * { visibility: hidden !important; }
          body.quick-qr-print-mode .quick-order-qr-card,
          body.quick-qr-print-mode .quick-order-qr-card * { visibility: visible !important; }
          body.quick-qr-print-mode .quick-order-qr-card { position: absolute !important; top: 0 !important; left: 0 !important; z-index: 99999 !important; display: flex !important; width: 58mm !important; max-width: 58mm !important; box-sizing: border-box !important; gap: 1.5mm !important; padding: 3mm 4mm !important; border: 0 !important; border-radius: 0 !important; background: #fff8d9 !important; box-shadow: none !important; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
          body.quick-qr-print-mode .quick-order-qr-watermark { opacity: 0.07 !important; }
          body.quick-qr-print-mode .quick-order-qr-card > img:not(.quick-order-qr-watermark) { max-width: 32mm !important; height: 12mm !important; }
          body.quick-qr-print-mode .quick-order-qr-card h4 { font-size: 11px !important; line-height: 1.2 !important; }
          body.quick-qr-print-mode .quick-order-qr-card p { font-size: 8px !important; line-height: 1.25 !important; }
          body.quick-qr-print-mode .quick-order-qr-code-shell { padding: 1mm !important; border-radius: 1mm !important; box-shadow: none !important; }
          body.quick-qr-print-mode .quick-qr-print-button { display: none !important; }
        }
      `}</style>
      <section className="space-y-4 rounded-3xl border border-honey/50 bg-honey-soft/60 p-4 shadow-soft sm:p-6">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary/75">
            Compartilhe o cardápio
          </p>
          <h3 className="mt-1 font-display text-xl font-extrabold">QR Code para seus clientes</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            O código abre o cardápio público do Bom nas Tortas; não leva ao painel ADM.
          </p>
        </div>
        <article className="quick-order-qr-card relative isolate mx-auto flex w-full max-w-md flex-col items-center gap-3 overflow-hidden rounded-3xl border border-honey/60 bg-gradient-to-br from-[#fff9df] to-[#ffe9a6] p-6 text-center shadow-sm">
          <img
            className="quick-order-qr-watermark pointer-events-none absolute inset-0 -z-10 h-full w-full object-contain opacity-[0.07]"
            src="/logo-bom-nas-tortas.png"
            alt=""
            aria-hidden="true"
          />
          <img
            src="/logo-bom-nas-tortas.png"
            alt="Bom nas Tortas"
            className="mx-auto h-16 w-auto max-w-[190px] object-contain"
          />
          <p className="rounded-full bg-primary px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-primary-foreground">
            Código rápido
          </p>
          <h4 className="font-display text-2xl font-extrabold text-primary">Peça pelo cardápio</h4>
          <p className="max-w-xs text-sm text-primary/80">
            Aponte a câmera do celular para o código e escolha seus produtos.
          </p>
          <div className="quick-order-qr-code-shell rounded-2xl border border-white bg-white p-3 shadow-sm">
            {menuUrl ? (
              <QRCodeSVG value={menuUrl} size={172} level="H" includeMargin />
            ) : (
              <div className="grid h-[172px] w-[172px] place-items-center text-xs text-muted-foreground">
                Preparando QR Code…
              </div>
            )}
          </div>
          <p className="text-xs font-semibold text-primary">Escaneie para acessar o cardápio</p>
        </article>
        <div className="quick-qr-print-button no-print flex justify-center">
          <Button onClick={printCode} disabled={!menuUrl}>
            <Printer className="h-4 w-4" /> Imprimir código rápido
          </Button>
        </div>
      </section>
      <ManualOrderForm userId={userId} onCancel={onExit} onSaved={onSaved} />
    </div>
  );
}

type ManualOrderLine = {
  productId: string;
  variantId: string;
  name: string;
  category: string;
  qty: string;
  price: string;
  cardPrice: string;
  flavors: string[];
  details: string;
};
type ManualOrderDraft = {
  customerName: string;
  customerPhone: string;
  customerLandline: string;
  desiredDate: string;
  desiredTime: string;
  pickupLocation: string;
  payment: string;
  received: string;
  receiptMethod: ReceiptMethod;
  notes: string;
  lines: ManualOrderLine[];
};

const emptyManualOrder = (): ManualOrderDraft => ({
  customerName: "",
  customerPhone: "",
  customerLandline: "",
  desiredDate: "",
  desiredTime: "",
  pickupLocation: "",
  payment: "Pix / Dinheiro",
  received: "",
  receiptMethod: "pix",
  notes: "",
  lines: [],
});

function parseOrderMoney(value: string) {
  const normalized = value
    .trim()
    .replace(/\s/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  return normalized ? Number(normalized) : null;
}

const QUICK_ORDER_CATEGORIES = ["kits", "tortas", "salgados"] as const;

function ManualOrderForm({
  userId,
  onCancel,
  onSaved,
}: {
  userId: string;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const localPreview = useAdminPreview();
  const qc = useQueryClient();
  const { data: products, isLoading: productsLoading } = useProducts();
  const [draft, setDraft] = useState(emptyManualOrder);
  const [category, setCategory] = useState<(typeof QUICK_ORDER_CATEGORIES)[number]>("kits");
  const [busy, setBusy] = useState(false);
  const subtotal = draft.lines.reduce((sum, line) => {
    const quantity = Number(line.qty);
    const price = parseOrderMoney(draft.payment === "Cartão" ? line.cardPrice : line.price) ?? 0;
    return sum + (Number.isFinite(quantity) && quantity > 0 ? quantity : 0) * price;
  }, 0);
  const parsedTotal = Math.round(subtotal * 100) / 100;
  const parsedReceived = parseOrderMoney(draft.received) ?? 0;
  const categoryProducts = (products ?? []).filter(
    (product) => product.category === category && product.active,
  );

  const addProduct = (product: DbProduct) => {
    const variant = product.variants?.[0];
    if (!variant) {
      toast.error("Este produto ainda não tem opções de tamanho ou preço cadastradas.");
      return;
    }
    setDraft((current) => ({
      ...current,
      lines: [
        ...current.lines,
        {
          productId: product.slug || product.id,
          variantId: variant.id,
          name: product.name,
          category: product.category,
          qty: "1",
          price: String(variant.cash),
          cardPrice: String(variant.card ?? variant.cash),
          flavors: [],
          details: "",
        },
      ],
    }));
  };

  const updateLine = (index: number, patch: Partial<ManualOrderLine>) => {
    setDraft((current) => ({
      ...current,
      lines: current.lines.map((line, lineIndex) =>
        lineIndex === index ? { ...line, ...patch } : line,
      ),
    }));
  };

  const save = async () => {
    const validLines = draft.lines.filter((line) => line.productId && line.name.trim());
    if (draft.customerName.trim().length < 2) {
      toast.error("Informe o nome do cliente");
      return;
    }
    if (draft.customerPhone.replace(/\D/g, "").length < 8) {
      toast.error("Informe um telefone válido para o cliente");
      return;
    }
    if (!draft.desiredDate || !draft.desiredTime) {
      toast.error("Informe a data e o horário de retirada");
      return;
    }
    if (!validLines.length) {
      toast.error("Escolha pelo menos um kit, bolo ou salgado no catálogo");
      return;
    }
    const items = validLines.map((line) => {
      const quantity = Number(line.qty);
      const cashPrice = parseOrderMoney(line.price) ?? 0;
      const cardPrice = parseOrderMoney(line.cardPrice) ?? cashPrice;
      const price = draft.payment === "Cartão" ? cardPrice : cashPrice;
      const product = products?.find(
        (candidate) => (candidate.slug || candidate.id) === line.productId,
      );
      const variant = product?.variants?.find((candidate) => candidate.id === line.variantId);
      const details = [
        ...(variant?.label ? [variant.label] : []),
        ...(line.flavors.length ? [`Sabores/recheios: ${line.flavors.join(", ")}`] : []),
        ...line.details
          .split(/[\n;]/)
          .map((detail) => detail.trim())
          .filter(Boolean),
      ].slice(0, 20);
      return {
        key: crypto.randomUUID(),
        productId: line.productId,
        variantId: line.variantId,
        category: line.category,
        name: line.name.trim().slice(0, 160),
        qty: quantity,
        details,
        cash: cashPrice,
        card: cardPrice,
        leadDays: product?.lead_days ?? 0,
      };
    });
    if (items.some((item) => !Number.isInteger(item.qty) || item.qty < 1 || item.qty > 99)) {
      toast.error("Cada quantidade deve ser um número entre 1 e 99");
      return;
    }
    if (items.some((item) => !Number.isFinite(item.cash) || item.cash < 0)) {
      toast.error("Confira os preços cadastrados para os itens escolhidos");
      return;
    }
    if (parsedTotal <= 0) {
      toast.error("Adicione itens com preço válido ao pedido");
      return;
    }
    if (!Number.isFinite(parsedReceived) || parsedReceived < 0 || parsedReceived > parsedTotal) {
      toast.error("O valor recebido deve estar entre zero e o total do pedido");
      return;
    }
    if (draft.notes.length > 500) {
      toast.error("As observações podem ter até 500 caracteres");
      return;
    }

    setBusy(true);
    if (localPreview) {
      const orderNumber =
        (qc.getQueryData<Order[]>(["admin-orders"]) ?? []).reduce(
          (max, order) => Math.max(max, order.order_number),
          0,
        ) + 1;
      const id = `preview-${crypto.randomUUID()}`;
      const localOrder: Order = {
        id,
        order_number: orderNumber,
        items,
        total: parsedTotal,
        payment: draft.payment,
        desired_date: draft.desiredDate,
        desired_time: draft.desiredTime,
        pickup_location: draft.pickupLocation || null,
        customer_name: draft.customerName.trim(),
        customer_phone: draft.customerPhone.trim().slice(0, 30),
        customer_landline: draft.customerLandline.trim().slice(0, 30) || null,
        notes: draft.notes.trim() || null,
        status: "pendente",
        created_at: new Date().toISOString(),
        order_origin: "manual",
      };
      qc.setQueryData<Order[]>(["admin-orders"], (orders = []) => [localOrder, ...orders]);
      if (parsedReceived > 0)
        qc.setQueryData<OrderPaymentEntry[]>([...adminPaymentKey, [id]], (rows = []) => [
          ...rows,
          {
            id: `preview-${crypto.randomUUID()}`,
            order_id: id,
            amount: parsedReceived,
            method: draft.receiptMethod,
            reference: "Simulado localmente",
            created_at: new Date().toISOString(),
          },
        ]);
      setBusy(false);
      toast.success("Pedido rápido incluído somente nesta prévia local; nada foi gravado.");
      await onSaved();
      return;
    }
    const { data: created, error } = await supabase
      .from("orders")
      .insert({
        user_id: userId,
        order_origin: "manual",
        items: items as never,
        total: parsedTotal,
        payment: draft.payment,
        desired_date: draft.desiredDate,
        desired_time: draft.desiredTime,
        pickup_location: draft.pickupLocation || null,
        customer_name: draft.customerName.trim().slice(0, 100),
        customer_phone: draft.customerPhone.trim().slice(0, 30),
        customer_landline: draft.customerLandline.trim().slice(0, 30) || null,
        notes: draft.notes.trim().slice(0, 500) || null,
        status: "recebido",
      })
      .select("id, order_number")
      .single();
    if (error || !created) {
      setBusy(false);
      toast.error(`Não foi possível salvar o pedido: ${error?.message ?? "erro desconhecido"}`);
      return;
    }

    if (parsedReceived > 0) {
      const { error: paymentError } = await supabase.from("order_payments").insert({
        order_id: created.id,
        amount: parsedReceived,
        method: draft.receiptMethod,
        reference: "Recebimento informado ao anotar o pedido",
      });
      if (paymentError) {
        setBusy(false);
        toast.error(
          `Pedido #${String(created.order_number).padStart(4, "0")} salvo, mas o pagamento inicial não foi registrado: ${paymentError.message}`,
        );
        await onSaved();
        return;
      }
    }

    setBusy(false);
    toast.success(
      `Pedido #${String(created.order_number).padStart(4, "0")} salvo na lista de pedidos`,
    );
    await onSaved();
  };

  return (
    <section className="space-y-5 rounded-3xl border-2 border-primary/20 bg-card p-4 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">
            Central de atendimento
          </p>
          <h3 className="font-display text-xl font-extrabold">Pedido rápido</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Escolha produtos do catálogo, personalize e salve para aparecer na lista de pedidos.
          </p>
        </div>
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          Voltar aos pedidos
        </Button>
      </div>

      <section className="space-y-3 rounded-2xl bg-secondary/60 p-3 sm:p-4">
        <h4 className="font-bold">Escolha uma categoria</h4>
        <div className="flex flex-wrap gap-2">
          {QUICK_ORDER_CATEGORIES.map((item) => (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={category === item ? "default" : "outline"}
              onClick={() => setCategory(item)}
            >
              {CATEGORY_META.find((entry) => entry.id === item)?.name ?? item}
            </Button>
          ))}
        </div>
        {productsLoading ? (
          <p className="text-sm text-muted-foreground">Carregando catálogo…</p>
        ) : categoryProducts.length ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {categoryProducts.map((product) => (
              <button
                type="button"
                key={product.id}
                onClick={() => addProduct(product)}
                className="flex min-h-20 items-center gap-3 rounded-xl border border-border bg-background p-3 text-left transition hover:border-primary hover:bg-primary/5"
              >
                <img
                  src={product.image_url || categoryImage(product.category)}
                  alt=""
                  className="h-14 w-14 rounded-lg object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{product.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {product.variants.length} {product.variants.length === 1 ? "opção" : "opções"} ·
                    toque para adicionar
                  </span>
                </span>
                <Plus className="h-4 w-4 shrink-0 text-primary" />
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            Não há produtos ativos nesta categoria no catálogo.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-bold">Itens do pedido</h4>
          <span className="text-sm font-semibold">
            {draft.lines.length} {draft.lines.length === 1 ? "item" : "itens"}
          </span>
        </div>
        {!draft.lines.length && (
          <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
            Toque em um produto acima para começar o pedido.
          </p>
        )}
        {draft.lines.map((line, index) => {
          const product = products?.find(
            (candidate) => (candidate.slug || candidate.id) === line.productId,
          );
          const variant = product?.variants?.find((candidate) => candidate.id === line.variantId);
          const flavorOptions = product?.flavors?.options ?? [];
          return (
            <article
              key={`${line.productId}-${index}`}
              className="space-y-3 rounded-2xl border border-border bg-background p-3 sm:p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{line.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {CATEGORY_META.find((entry) => entry.id === line.category)?.name}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remover ${line.name}`}
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      lines: current.lines.filter((_, lineIndex) => lineIndex !== index),
                    }))
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_9rem]">
                <Field label="Tamanho / opção">
                  <select
                    value={line.variantId}
                    onChange={(event) => {
                      const selected = product?.variants.find(
                        (item) => item.id === event.target.value,
                      );
                      updateLine(index, {
                        variantId: event.target.value,
                        price: String(selected?.cash ?? 0),
                        cardPrice: String(selected?.card ?? selected?.cash ?? 0),
                      });
                    }}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {(product?.variants ?? []).map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label} · Pix/dinheiro {brl(item.cash)} · cartão{" "}
                        {brl(item.card ?? item.cash)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Quantidade">
                  <Input
                    type="number"
                    min="1"
                    max="99"
                    value={line.qty}
                    onChange={(event) => updateLine(index, { qty: event.target.value })}
                  />
                </Field>
                <Field label="Subtotal">
                  <div className="flex h-10 items-center rounded-md border border-input bg-secondary px-3 text-sm font-bold">
                    {brl(
                      (Number(line.qty) || 0) *
                        (parseOrderMoney(
                          draft.payment === "Cartão" ? line.cardPrice : line.price,
                        ) ?? 0),
                    )}
                  </div>
                </Field>
              </div>
              {flavorOptions.length > 0 && (
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold">
                    {product?.flavors?.label ?? "Sabores / recheios"}
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {flavorOptions.map((flavor) => (
                      <label
                        key={flavor}
                        className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={line.flavors.includes(flavor)}
                          disabled={
                            !line.flavors.includes(flavor) &&
                            line.flavors.length >= (product?.flavors?.max ?? flavorOptions.length)
                          }
                          onChange={(event) =>
                            updateLine(index, {
                              flavors: event.target.checked
                                ? [...line.flavors, flavor]
                                : line.flavors.filter((item) => item !== flavor),
                            })
                          }
                        />
                        {flavor}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <Field label="Personalização e detalhes">
                <Textarea
                  rows={2}
                  maxLength={500}
                  placeholder="Ex.: decoração, frase no bolo, instruções para os salgados…"
                  value={line.details}
                  onChange={(event) => updateLine(index, { details: event.target.value })}
                />
              </Field>
            </article>
          );
        })}
      </section>

      <section className="space-y-3 rounded-2xl border border-border p-3 sm:p-4">
        <h4 className="font-bold">Dados do cliente e retirada</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome do cliente *">
            <Input
              autoComplete="name"
              maxLength={100}
              value={draft.customerName}
              onChange={(event) => setDraft({ ...draft, customerName: event.target.value })}
            />
          </Field>
          <Field label="Telefone / WhatsApp *">
            <Input
              type="tel"
              autoComplete="tel"
              maxLength={30}
              placeholder="(21) 99999-9999"
              value={draft.customerPhone}
              onChange={(event) => setDraft({ ...draft, customerPhone: event.target.value })}
            />
          </Field>
          <Field label="Telefone fixo (opcional)">
            <Input
              type="tel"
              maxLength={30}
              value={draft.customerLandline}
              onChange={(event) => setDraft({ ...draft, customerLandline: event.target.value })}
            />
          </Field>
          <Field label="Unidade de retirada">
            <select
              value={draft.pickupLocation}
              onChange={(event) => setDraft({ ...draft, pickupLocation: event.target.value })}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Não informada / a combinar</option>
              {LOCATIONS.map((location) => (
                <option key={location.id} value={location.name}>
                  {location.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Data de retirada *">
            <Input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={draft.desiredDate}
              onChange={(event) => setDraft({ ...draft, desiredDate: event.target.value })}
            />
          </Field>
          <Field label="Horário *">
            <Input
              type="time"
              value={draft.desiredTime}
              onChange={(event) => setDraft({ ...draft, desiredTime: event.target.value })}
            />
          </Field>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl bg-secondary/60 p-3 sm:p-4">
        <h4 className="font-bold">Pagamento</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Forma de pagamento">
            <select
              value={draft.payment}
              onChange={(event) => setDraft({ ...draft, payment: event.target.value })}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {["Pix / Dinheiro", "Cartão", "Pix", "Dinheiro", "A combinar"].map((payment) => (
                <option key={payment}>{payment}</option>
              ))}
            </select>
          </Field>
          <Field label="Valor já recebido (opcional)">
            <Input
              inputMode="decimal"
              placeholder="0,00"
              value={draft.received}
              onChange={(event) => setDraft({ ...draft, received: event.target.value })}
            />
          </Field>
          {parsedReceived > 0 && (
            <Field label="Forma do recebimento">
              <select
                value={draft.receiptMethod}
                onChange={(event) =>
                  setDraft({ ...draft, receiptMethod: event.target.value as ReceiptMethod })
                }
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {RECEIPT_METHODS.map((method) => (
                  <option key={method.id} value={method.id}>
                    {method.label}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border pt-3 text-lg">
          <span className="font-bold">Total do pedido</span>
          <span className="font-extrabold text-primary">{brl(parsedTotal)}</span>
        </div>
      </section>

      <Field label="Observações gerais (opcional)">
        <Textarea
          rows={3}
          maxLength={500}
          placeholder="Anotações adicionais para a equipe ou para o pedido."
          value={draft.notes}
          onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
        />
      </Field>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="button" disabled={busy || productsLoading} onClick={() => void save()}>
          {busy ? "Salvando pedido…" : "Confirmar pedido"}
        </Button>
      </div>
    </section>
  );
}

function Production() {
  const localPreview = useAdminPreview();
  const qc = useQueryClient();
  const [unit, setUnit] = useState("todas");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("desired_date", { ascending: true })
        .limit(200);
      if (error) throw error;
      return data as unknown as Order[];
    },
  });
  const queue = getProductionQueue(data ?? [], unit);

  const updateStatus = async (order: Order, status: string) => {
    if (localPreview) {
      qc.setQueryData<Order[]>(["admin-orders"], (orders = []) =>
        orders.map((item) => (item.id === order.id ? { ...item, status } : item)),
      );
      toast.success("Etapa alterada somente nesta prévia local.");
      return;
    }
    const { error } = await supabase
      .from("orders")
      .update({ status } as never)
      .eq("id", order.id);
    if (error) {
      toast.error(`Não foi possível atualizar o pedido: ${error.message}`);
      return;
    }
    toast.success(`Pedido #${String(order.order_number).padStart(4, "0")} atualizado`);
    await qc.invalidateQueries({ queryKey: ["admin-orders"] });
  };

  if (isLoading)
    return <p className="text-center text-muted-foreground">Carregando fila de produção…</p>;
  if (isError)
    return (
      <p className="text-center text-destructive">
        Não foi possível carregar os pedidos de produção.
      </p>
    );

  return (
    <section className="space-y-3">
      <div className="rounded-2xl bg-secondary p-3 text-sm">
        <h2 className="font-bold">Fila de produção</h2>
        <p className="text-muted-foreground">
          Exibe somente pedidos confirmados, em produção ou prontos para retirada. A equipe deve
          confirmar disponibilidade antes de iniciar.
        </p>
      </div>
      <label className="block text-sm font-semibold">
        Unidade
        <select
          aria-label="Filtrar produção por unidade"
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
          className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3"
        >
          <option value="todas">Todas as unidades</option>
          {LOCATIONS.map((location) => (
            <option key={location.id} value={location.name}>
              {location.name}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-muted-foreground">
        {queue.length} {queue.length === 1 ? "pedido na fila" : "pedidos na fila"} · ordenados por
        data e horário de retirada
      </p>
      {!queue.length && (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Não há pedidos confirmados para produção nesta unidade.
        </p>
      )}
      {queue.map((order) => (
        <article
          key={order.id}
          className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft"
        >
          <header className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-primary">
                Pedido #{String(order.order_number).padStart(4, "0")}
              </p>
              <p className="font-bold">{order.customer_name || "Cliente"}</p>
              <p className="text-xs text-muted-foreground">
                {order.pickup_location || "Unidade não informada"}
              </p>
            </div>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold capitalize">
              {order.status}
            </span>
          </header>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-secondary p-3 text-sm">
            <span>Retirada</span>
            <b className="text-right">
              {order.desired_date
                ? new Date(`${order.desired_date}T12:00:00`).toLocaleDateString("pt-BR")
                : "Sem data"}
            </b>
            <span>Horário</span>
            <b className="text-right">{order.desired_time || "A combinar"}</b>
          </div>
          <ul className="space-y-1 text-sm">
            {order.items.map((item, index) => (
              <li key={`${order.id}-${index}`}>
                <b>{item.qty}×</b> {item.name}
                {item.details.length > 0 && (
                  <span className="block pl-5 text-xs text-muted-foreground">
                    {item.details.join(" · ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {order.notes && (
            <p className="rounded-xl border border-border p-3 text-xs">
              <b>Observações:</b> {order.notes}
            </p>
          )}
          {order.customer_phone && (
            <a
              className="block text-sm text-primary underline"
              href={`https://wa.me/55${order.customer_phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
            >
              Contatar cliente
            </a>
          )}
          <label className="block text-sm font-semibold">
            Etapa da produção
            <select
              aria-label={`Status do pedido ${order.order_number}`}
              value={order.status}
              onChange={(event) => void updateStatus(order, event.target.value)}
              className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 capitalize"
            >
              {["confirmado", "em produção", "pronto para retirada"].map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </article>
      ))}
    </section>
  );
}

type OrderPaymentEntry = {
  id: string;
  order_id: string;
  amount: number;
  method: string;
  reference: string;
  created_at: string;
};
function OrderPayments({
  orderId,
  total,
  entries,
  unavailable,
  onSaved,
}: {
  orderId: string;
  total: number;
  entries: OrderPaymentEntry[];
  unavailable: boolean;
  onSaved: (entry?: OrderPaymentEntry) => void;
}) {
  const localPreview = useAdminPreview();
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<ReceiptMethod>("pix");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const summary = paymentSummary(total, entries);

  const record = async () => {
    const value = Number(amount.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Informe um valor recebido maior que zero");
      return;
    }
    if (value > summary.balance) {
      toast.error("O valor excede o saldo pendente");
      return;
    }
    setBusy(true);
    if (localPreview) {
      const entry: OrderPaymentEntry = {
        id: `preview-${crypto.randomUUID()}`,
        order_id: orderId,
        amount: Math.round(value * 100) / 100,
        method,
        reference: reference.trim().slice(0, 240),
        created_at: new Date().toISOString(),
      };
      qc.setQueryData<OrderPaymentEntry[]>([...adminPaymentKey, [orderId]], (rows = []) => [
        ...rows,
        entry,
      ]);
      setBusy(false);
      setAmount("");
      setReference("");
      toast.success("Pagamento simulado nesta prévia local; nada foi gravado.");
      onSaved();
      return;
    }
    const { error } = await supabase.from("order_payments").insert({
      order_id: orderId,
      amount: Math.round(value * 100) / 100,
      method,
      reference: reference.trim().slice(0, 240),
    });
    setBusy(false);
    if (error) {
      toast.error(`Não foi possível registrar: ${error.message}`);
      return;
    }
    toast.success("Recebimento confirmado e registrado");
    setAmount("");
    setReference("");
    onSaved();
  };

  return (
    <section className="space-y-2 rounded-2xl bg-secondary/60 p-3">
      <div className="flex justify-between text-sm">
        <span>Recebido</span>
        <b>{brl(summary.received)}</b>
      </div>
      <div className="flex justify-between text-sm">
        <span>Saldo pendente</span>
        <b>{brl(summary.balance)}</b>
      </div>
      {unavailable && (
        <p className="text-xs text-destructive">
          Ledger indisponível; aplique a migração order_payment_ledger no Supabase.
        </p>
      )}
      {entries.map((entry) => (
        <p key={entry.id} className="text-xs text-muted-foreground">
          {brl(Number(entry.amount))} ·{" "}
          {RECEIPT_METHODS.find((option) => option.id === entry.method)?.label ?? entry.method} ·{" "}
          {new Date(entry.created_at).toLocaleString("pt-BR")}
          {entry.reference ? ` · ${entry.reference}` : ""}
        </p>
      ))}
      {!unavailable && summary.balance > 0 && (
        <div className="space-y-2 border-t border-border pt-2">
          <p className="text-xs font-semibold">Registrar recebimento após conferência manual</p>
          <div className="grid grid-cols-[1fr_1fr] gap-2">
            <Input
              aria-label="Valor recebido"
              type="number"
              min="0.01"
              max={summary.balance.toFixed(2)}
              step="0.01"
              placeholder="Valor R$"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
            <select
              aria-label="Forma do recebimento"
              value={method}
              onChange={(event) => setMethod(event.target.value as ReceiptMethod)}
              className="h-10 rounded-md border border-input bg-background px-2 text-sm"
            >
              {RECEIPT_METHODS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {method === "pix" && (
            <p className="text-xs text-muted-foreground">
              Confirme o crédito no banco antes de registrar o Pix.
            </p>
          )}
          <Input
            aria-label="Referência do pagamento"
            maxLength={240}
            placeholder="Observação/comprovante conferido (opcional)"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
          <Button
            disabled={busy}
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => void record()}
          >
            {busy ? "Registrando…" : "Registrar pagamento recebido"}
          </Button>
        </div>
      )}
    </section>
  );
}

/* ---------------- Produtos ---------------- */
function Products() {
  const { data } = useProducts();
  const [editing, setEditing] = useState<Partial<DbProduct> | null>(null);
  return (
    <div className="space-y-4">
      <Button
        onClick={() =>
          setEditing({
            category: "tortas",
            name: "",
            description: "",
            lead_days: 2,
            variants: [{ id: "1", label: "", cash: 0, card: null }],
            active: true,
            available_until: null,
            sort: data?.length ?? 0,
          })
        }
        className="w-full rounded-2xl"
      >
        <Plus className="h-4 w-4" /> Novo produto
      </Button>
      {CATEGORY_META.map((c) => {
        const list = (data ?? []).filter((p) => p.category === c.id);
        if (!list.length) return null;
        return (
          <div key={c.id} className="space-y-2">
            <h2 className="font-bold">{c.name}</h2>
            {list.map((p) => (
              <button
                key={p.id}
                onClick={() => setEditing(p)}
                className={`flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-2 text-left ${p.active ? "" : "opacity-50"}`}
              >
                <img
                  src={p.image_url || categoryImage(p.category)}
                  alt=""
                  className="h-14 w-14 rounded-xl object-cover"
                />
                <span className="flex-1">
                  <span className="block font-semibold">{p.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {p.variants.length} opções{" "}
                    {!p.active
                      ? "· oculto"
                      : p.available_until && !isProductAvailable(p)
                        ? "· data de saída atingida"
                        : p.available_until
                          ? `· sai do ar em ${new Date(`${p.available_until}T12:00:00`).toLocaleDateString("pt-BR")}`
                          : ""}
                  </span>
                </span>
                <Pencil className="mr-2 h-4 w-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        );
      })}
      {editing && <Editor initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function resizeImage(file: File): Promise<string> {
  if (file.type && !file.type.startsWith("image/")) {
    return Promise.reject(new Error("Selecione um arquivo de imagem JPG, PNG ou WebP."));
  }
  if (file.size > 20 * 1024 * 1024) {
    return Promise.reject(new Error("A imagem precisa ter até 20 MB."));
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(objectUrl);
      callback();
    };

    img.onload = () => {
      try {
        if (!img.naturalWidth || !img.naturalHeight)
          throw new Error("A imagem está vazia ou corrompida.");
        const max = 800;
        const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Seu navegador não conseguiu preparar a foto.");
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        const resized = canvas.toDataURL("image/jpeg", 0.8);
        if (!resized.startsWith("data:image/jpeg;base64,"))
          throw new Error("Não foi possível converter a foto.");
        finish(() => resolve(resized));
      } catch (error) {
        finish(() => reject(error));
      }
    };
    img.onerror = () =>
      finish(() => reject(new Error("Formato não reconhecido; tente uma foto JPG, PNG ou WebP.")));
    img.src = objectUrl;
  });
}

function Editor({ initial, onClose }: { initial: Partial<DbProduct>; onClose: () => void }) {
  const localPreview = useAdminPreview();
  const qc = useQueryClient();
  const [p, setP] = useState<Partial<DbProduct>>(initial);
  const defaultKitFlavors =
    initial.category === "kits" && KIT_FESTA_FLAVOR_SLUGS.has(initial.slug ?? "")
      ? KIT_FESTA_RECHEIOS.map(({ name }) => name)
      : [];
  const savedFlavors = initial.flavors?.options.length ? initial.flavors : undefined;
  const [flavorsText, setFlavorsText] = useState(
    savedFlavors?.options.join(", ") ?? defaultKitFlavors.join(", "),
  );
  const [flavorMax, setFlavorMax] = useState(
    savedFlavors?.max ?? (defaultKitFlavors.length ? 2 : 4),
  );
  const [itemsText, setItemsText] = useState((initial.items ?? []).join("\n"));
  const [busy, setBusy] = useState(false);
  const variants = (p.variants ?? []) as Variant[];
  const setVariant = (i: number, patch: Partial<Variant>) =>
    setP({ ...p, variants: variants.map((v, k) => (k === i ? { ...v, ...patch } : v)) });

  const save = async () => {
    if (!p.name?.trim()) {
      toast.error("Informe o nome");
      return;
    }
    if (!variants.length || variants.some((v) => !v.label.trim())) {
      toast.error("Preencha todas as opções");
      return;
    }
    setBusy(true);
    const opts = flavorsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const items = itemsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const row = {
      category: p.category!,
      name: p.name.trim(),
      description: p.description ?? "",
      image_url: p.image_url ?? null,
      lead_days: Number(p.lead_days) || 1,
      variants: variants.map((v) => ({
        ...v,
        cash: Number(v.cash),
        card: v.card == null ? null : Number(v.card),
      })),
      flavors: opts.length
        ? {
            options: opts,
            max: flavorMax,
            label: `Escolha até ${flavorMax} ${p.category === "kits" ? "recheios" : "sabores"}`,
          }
        : null,
      items: items.length ? items : null,
      active: p.active ?? true,
      available_until: p.available_until || null,
      sort: p.sort ?? 0,
      updated_at: new Date().toISOString(),
    };
    if (localPreview) {
      const localProduct = {
        ...initial,
        ...row,
        id: p.id ?? `preview-${crypto.randomUUID()}`,
      } as DbProduct;
      qc.setQueryData<DbProduct[]>(productsKey, (products = []) =>
        p.id
          ? products.map((product) => (product.id === p.id ? localProduct : product))
          : [...products, localProduct],
      );
      setBusy(false);
      toast.success("Produto simulado somente nesta prévia local; nada foi gravado.");
      onClose();
      return;
    }
    const { error } = p.id
      ? await supabase
          .from("products")
          .update(row as never)
          .eq("id", p.id)
      : await supabase.from("products").insert(row as never);
    setBusy(false);
    if (error) {
      toast.error("Erro ao salvar: " + error.message);
      return;
    }
    toast.success("Produto salvo!");
    qc.invalidateQueries({ queryKey: productsKey });
    onClose();
  };

  const remove = async () => {
    if (!p.id || !confirm("Excluir este produto?")) return;
    if (localPreview) {
      qc.setQueryData<DbProduct[]>(productsKey, (products = []) =>
        products.filter((product) => product.id !== p.id),
      );
      toast.success("Exclusão simulada nesta prévia local; nada foi gravado.");
      onClose();
      return;
    }
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) {
      toast.error("Erro ao excluir");
      return;
    }
    toast.success("Produto excluído");
    qc.invalidateQueries({ queryKey: productsKey });
    onClose();
  };

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="max-h-[94vh] overflow-y-auto rounded-t-3xl">
        <SheetHeader className="p-0 text-left">
          <SheetTitle>{p.id ? "Editar produto" : "Novo produto"}</SheetTitle>
        </SheetHeader>
        <div className="space-y-4 pb-6 pt-4">
          <label className="relative block cursor-pointer overflow-hidden rounded-2xl">
            <img
              src={p.image_url || categoryImage(p.category ?? "tortas")}
              alt=""
              className="h-44 w-full object-cover"
            />
            <span className="absolute inset-0 grid place-items-center bg-primary/40 font-semibold text-primary-foreground">
              <span className="flex items-center gap-2">
                <ImagePlus className="h-5 w-5" /> Trocar foto
              </span>
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  setP({ ...p, image_url: await resizeImage(f) });
                } catch {
                  toast.error("Imagem inválida");
                }
              }}
            />
          </label>
          {p.image_url && (
            <button
              onClick={() => setP({ ...p, image_url: null })}
              className="text-xs font-semibold text-destructive underline"
            >
              Remover foto (usar padrão)
            </button>
          )}

          <Field label="Nome">
            <Input
              value={p.name ?? ""}
              maxLength={100}
              onChange={(e) => setP({ ...p, name: e.target.value })}
            />
          </Field>
          <Field label="Descrição">
            <Textarea
              rows={5}
              value={p.description ?? ""}
              maxLength={3000}
              onChange={(e) => setP({ ...p, description: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Categoria">
              <select
                value={p.category}
                onChange={(e) => setP({ ...p, category: e.target.value })}
                className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
              >
                {CATEGORY_META.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Dias de antecedência">
              <Input
                type="number"
                min={0}
                value={p.lead_days ?? 1}
                onChange={(e) => setP({ ...p, lead_days: Number(e.target.value) })}
              />
            </Field>
          </div>

          <Field label="Tirar do ar a partir de (opcional)">
            <Input
              type="date"
              value={p.available_until ?? ""}
              onChange={(event) => setP({ ...p, available_until: event.target.value || null })}
            />
            <p className="text-xs text-muted-foreground">
              Na data escolhida, o produto some do cardápio dos clientes. O cadastro e pedidos
              antigos permanecem no painel.
            </p>
          </Field>

          <Field label={p.builder ? "Tamanhos e preços (monte sua torta)" : "Opções e preços"}>
            <div className="space-y-2">
              {variants.map((v, i) => (
                <div key={i} className="space-y-2 rounded-2xl bg-secondary p-3">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Nome da opção"
                      value={v.label}
                      onChange={(e) => setVariant(i, { label: e.target.value })}
                    />
                    <button
                      onClick={() => setP({ ...p, variants: variants.filter((_, k) => k !== i) })}
                      aria-label="Remover opção"
                      className="px-2 text-muted-foreground"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <Input
                    placeholder="Detalhe (opcional, ex: 10 a 20 fatias)"
                    value={v.desc ?? ""}
                    onChange={(e) => setVariant(i, { desc: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs">
                      Pix/Dinheiro R$
                      <Input
                        type="number"
                        step="0.01"
                        value={v.cash}
                        onChange={(e) => setVariant(i, { cash: Number(e.target.value) })}
                      />
                    </label>
                    <label className="text-xs">
                      Cartão R$ (opcional)
                      <Input
                        type="number"
                        step="0.01"
                        value={v.card ?? ""}
                        placeholder="Não informado"
                        onChange={(e) =>
                          setVariant(i, {
                            card: e.target.value === "" ? null : Number(e.target.value),
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
              {!p.builder && (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() =>
                    setP({
                      ...p,
                      variants: [
                        ...variants,
                        { id: String(Date.now()), label: "", cash: 0, card: null },
                      ],
                    })
                  }
                >
                  <Plus className="h-4 w-4" /> Adicionar opção
                </Button>
              )}
            </div>
          </Field>

          <Field label="Sabores para escolher (separados por vírgula, opcional)">
            <Textarea
              value={flavorsText}
              onChange={(e) => setFlavorsText(e.target.value)}
              placeholder="Brigadeiro, Beijinho, ..."
            />
            {flavorsText.trim() && (
              <label className="mt-2 flex items-center gap-2 text-sm">
                Máximo por pedido{" "}
                <Input
                  type="number"
                  min={1}
                  className="w-20"
                  value={flavorMax}
                  onChange={(e) => setFlavorMax(Number(e.target.value) || 1)}
                />
              </label>
            )}
          </Field>
          <Field label="O que vem incluso (um por linha, opcional)">
            <Textarea
              value={itemsText}
              onChange={(e) => setItemsText(e.target.value)}
              placeholder={"1 torta média\n120 salgados"}
            />
          </Field>

          <button
            onClick={() => setP({ ...p, active: !(p.active ?? true) })}
            className="flex items-center gap-2 text-sm font-semibold"
          >
            {(p.active ?? true) ? (
              <>
                <Eye className="h-4 w-4" /> Visível no cardápio
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" /> Oculto do cardápio
              </>
            )}
          </button>

          <Button disabled={busy} onClick={save} className="h-12 w-full rounded-2xl">
            Salvar
          </Button>
          {p.id && !p.builder && (
            <Button
              variant="outline"
              onClick={remove}
              className="w-full rounded-2xl text-destructive"
            >
              Excluir produto
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-sm font-semibold">{label}</p>
      {children}
    </div>
  );
}
