import { Link, useRouterState } from "@tanstack/react-router";
import {
  Home,
  UtensilsCrossed,
  ShoppingBag,
  User,
  Info,
  ArrowRight,
  Instagram,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";
import { useCart } from "@/lib/cart";
import { brl, INSTAGRAM, PHONES } from "@/lib/menu";
import { useAuth } from "@/lib/auth";
import { useHomeItems } from "@/lib/home";
import { LOCATIONS } from "@/lib/locations";
import { useTeamAccess } from "@/lib/useTeamAccess";

const nav = [
  { to: "/", label: "Início", icon: Home },
  { to: "/cardapio", label: "Cardápio", icon: UtensilsCrossed },
  { to: "/carrinho", label: "Carrinho", icon: ShoppingBag },
  { to: "/informacoes", label: "Informações", icon: Info },
  { to: "/conta", label: "Minha conta", icon: User },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { count, items, bump } = useCart();
  const { data: homeItems } = useHomeItems();
  const { isAdmin } = useTeamAccess();
  const { user, loading: authLoading } = useAuth();
  const total = items.reduce((s, i) => s + i.cash * i.qty, 0);
  const showBar = count > 0 && path !== "/carrinho";
  const now = Date.now();
  const activeNotices = (homeItems ?? []).filter(
    (item) =>
      item.kind === "aviso" &&
      item.active &&
      (!item.starts_at || Date.parse(item.starts_at) <= now) &&
      (!item.ends_at || Date.parse(item.ends_at) > now),
  );

  return (
    <div className="mx-auto min-h-screen w-full max-w-screen-2xl pb-28 md:pb-0">
      <div className="hidden bg-primary text-primary-foreground md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-2 text-xs font-medium lg:px-8">
          <span>Confeitaria artesanal para deixar seus momentos ainda mais gostosos</span>
          <span className="flex items-center gap-2 text-primary-foreground/85">
            <MapPin className="h-3.5 w-3.5 text-honey" /> Itaúna · encomendas com retirada
          </span>
        </div>
      </div>
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/95 shadow-[0_4px_20px_-18px_rgba(47,32,24,0.45)] backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-5 lg:px-8">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Link
              to="/admin"
              className="inline-flex h-10 w-fit shrink-0 items-center gap-1.5 justify-self-start rounded-full border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-800 transition-colors hover:bg-sky-100"
              aria-label={isAdmin ? "Abrir Painel do ADM" : "Abrir prévia do Painel do ADM"}
            >
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden sm:inline">
                {isAdmin ? "Painel do ADM" : "Prévia do ADM"}
              </span>
              <span className="sm:hidden">ADM</span>
            </Link>
            <Link
              to="/"
              className="justify-self-center leading-none"
              aria-label="Bom nas Tortas — início"
            >
              <img
                src="/logo-bom-nas-tortas.png"
                alt="Bom nas Tortas"
                width={180}
                height={124}
                className="h-12 w-auto max-w-[120px] object-contain sm:h-14 sm:max-w-[150px]"
              />
            </Link>
            <Link
              to="/carrinho"
              className="relative inline-flex h-11 w-fit shrink-0 items-center justify-self-end gap-2 rounded-full bg-primary px-3.5 text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5"
              aria-label={`Carrinho${count > 0 ? `, ${count} itens` : ""}`}
            >
              <ShoppingBag className="h-5 w-5" />
              <span className="hidden text-sm font-semibold sm:inline">Meu carrinho</span>
              {count > 0 && (
                <span
                  key={bump}
                  className="animate-pop absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-honey px-1 text-xs font-bold text-accent-foreground"
                >
                  {count}
                </span>
              )}
            </Link>
          </div>
          <nav
            aria-label="Navegação principal"
            className="mt-2 hidden min-w-0 items-center justify-center gap-1 overflow-x-auto border-t border-border/60 pt-2 md:flex lg:gap-2"
          >
            {nav.map(({ to, label, icon: Icon }) => {
              const active = to === "/" ? path === "/" : path.startsWith(to);
              return (
                <Link
                  key={`desktop-${to}`}
                  to={to}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-colors lg:px-3.5 lg:text-sm ${active ? "bg-honey-soft text-primary" : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"}`}
                >
                  <Icon className="h-4 w-4" /> {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {activeNotices.map((notice) => (
        <aside
          key={notice.id}
          role="status"
          className="mx-4 mt-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-foreground sm:mx-6 lg:mx-8"
        >
          {notice.unit_id && (
            <span className="mb-1 block text-xs font-bold uppercase tracking-wide">
              {notice.unit_id === "bistro"
                ? "Bistrô"
                : notice.unit_id === "padaria"
                  ? "Padaria"
                  : notice.unit_id}
            </span>
          )}
          {notice.title && <span className="block font-bold">{notice.title}</span>}
          {notice.body && <span className="block">{notice.body}</span>}
        </aside>
      ))}

      {!authLoading && !user && path !== "/entrar" && (
        <aside
          role="note"
          className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-2xl border border-honey bg-honey-soft px-4 py-3 text-sm text-foreground sm:mx-6 lg:mx-8"
        >
          <p>
            <span className="block font-bold">Faça login para comprar</span>
            <span className="block">
              É necessário entrar ou criar uma conta para finalizar pedidos.
            </span>
          </p>
          <Link
            to="/entrar"
            className="shrink-0 rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground"
          >
            Entrar
          </Link>
        </aside>
      )}

      <main>{children}</main>

      <footer className="mt-12 border-t border-border bg-secondary/60">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-9 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.3fr_0.8fr_1fr] lg:gap-12 lg:py-12">
          <div>
            <Link to="/" className="flex justify-center">
              <img
                src="/logo-bom-nas-tortas.png"
                alt="Bom nas Tortas"
                width={140}
                height={90}
                className="h-14 w-auto max-w-[190px] object-contain"
              />
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Bolos, tortas e delícias feitos com carinho para acompanhar suas comemorações.
            </p>
            <a
              href={INSTAGRAM}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-honey-soft"
            >
              <Instagram className="h-4 w-4" /> Acompanhe no Instagram
            </a>
          </div>
          <div>
            <h2 className="font-display text-base font-bold">Acesse</h2>
            <div className="mt-3 grid gap-2 text-sm">
              <Link
                to="/cardapio"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary"
              >
                Cardápio <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/carrinho"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary"
              >
                Meu carrinho <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/informacoes"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary"
              >
                Informações e retirada <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/conta"
                className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary"
              >
                Minha conta <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
          <div>
            <h2 className="font-display text-base font-bold">Fale com a gente</h2>
            <div className="mt-3 grid gap-2">
              {PHONES.map((phone) => (
                <a
                  key={phone.number}
                  href={phone.href}
                  className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
                >
                  <Phone className="h-4 w-4 shrink-0 text-primary" /> {phone.label}: {phone.number}
                </a>
              ))}
              <Link
                to="/informacoes"
                className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-primary"
              >
                <MapPin className="h-4 w-4" /> Nossas unidades
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-border/80 px-5 py-3 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Bom nas Tortas · Feito com carinho
        </div>
      </footer>

      {showBar && (
        <Link
          to="/carrinho"
          className="fixed inset-x-4 bottom-20 z-30 mx-auto flex max-w-xl items-center justify-between rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground shadow-soft md:bottom-5"
        >
          <span>
            Ver carrinho · {count} {count === 1 ? "item" : "itens"}
          </span>
          <span>{brl(total)}</span>
        </Link>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-2xl justify-around px-2 pb-[env(safe-area-inset-bottom)]">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = to === "/" ? path === "/" : path.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}
              >
                <Icon className={`h-5 w-5 ${active ? "stroke-[2.5]" : ""}`} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
