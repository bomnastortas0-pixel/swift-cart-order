import { Link, useRouterState } from "@tanstack/react-router";
import {
  Home,
  UtensilsCrossed,
  ShoppingBag,
  User,
  Info,
  ClipboardList,
  Package,
} from "lucide-react";
import type { ReactNode } from "react";
import { useCart } from "@/lib/cart";
import { brl } from "@/lib/menu";
import { useAuth } from "@/lib/auth";
import { useHomeItems } from "@/lib/home";
import { useTeamAccess } from "@/lib/useTeamAccess";

const nav = [
  { to: "/", label: "Início", icon: Home },
  { to: "/cardapio", label: "Cardápio", icon: UtensilsCrossed },
  { to: "/carrinho", label: "Carrinho", icon: ShoppingBag },
  { to: "/informacoes", label: "Infos", icon: Info },
  { to: "/conta", label: "Conta", icon: User },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { count, items, bump } = useCart();
  const { data: homeItems } = useHomeItems();
  const { isTeamMember } = useTeamAccess();
  const { user, loading: authLoading } = useAuth();
  const visibleNav = isTeamMember
    ? [
        ...nav,
        { to: "/equipe" as const, label: "Produção", icon: ClipboardList },
        { to: "/estoque" as const, label: "Estoque", icon: Package },
      ]
    : nav;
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
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border/70 bg-background/95 px-4 py-3 backdrop-blur sm:px-5 lg:px-8">
        <Link to="/" className="shrink-0 leading-none">
          <img
            src="/logo-bom-nas-tortas.png"
            alt="Bom nas Tortas"
            width={160}
            height={102}
            className="h-14 w-auto object-contain sm:h-16"
          />
        </Link>
        <nav
          aria-label="Navegação principal"
          className="hidden min-w-0 flex-1 items-center justify-center gap-3 overflow-x-auto md:flex lg:gap-5"
        >
          {visibleNav.map(({ to, label, icon: Icon }) => {
            const active = to === "/" ? path === "/" : path.startsWith(to);
            return (
              <Link
                key={`desktop-${to}`}
                to={to}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-semibold transition-colors lg:text-sm ${active ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"}`}
              >
                <Icon className="h-4 w-4" /> {label}
              </Link>
            );
          })}
        </nav>
        <Link
          to="/carrinho"
          className="relative grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft"
          aria-label="Carrinho"
        >
          <ShoppingBag className="h-5 w-5" />
          {count > 0 && (
            <span
              key={bump}
              className="animate-pop absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-honey px-1 text-xs font-bold text-accent-foreground"
            >
              {count}
            </span>
          )}
        </Link>
      </header>

      {activeNotices.map((notice) => (
        <aside
          key={notice.id}
          role="status"
          className="mx-4 mt-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-foreground"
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
          className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-2xl border border-honey bg-honey-soft px-4 py-3 text-sm text-foreground"
        >
          <p>
            <span className="block font-bold">Faça login para comprar</span>
            <span className="block">É necessário entrar ou criar uma conta para finalizar pedidos.</span>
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
          {visibleNav.map(({ to, label, icon: Icon }) => {
            const active = to === "/" ? path === "/" : path.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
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
