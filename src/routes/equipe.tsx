import { createFileRoute, Link } from "@tanstack/react-router";

import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useTeamAccess } from "@/lib/useTeamAccess";

export const Route = createFileRoute("/equipe")({
  head: () => ({
    meta: [
      { title: "Produção da equipe — Bom nas Tortas" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TeamProduction,
});

function TeamProduction() {
  const { user, loading: authLoading } = useAuth();
  const access = useTeamAccess();

  if (authLoading || access.loading)
    return <p className="p-10 text-center text-muted-foreground">Verificando acesso…</p>;
  if (!user)
    return (
      <Restricted message="Entre com sua conta para acessar as ferramentas da equipe." showLogin />
    );
  if (access.isError)
    return (
      <Restricted message="Não foi possível validar suas permissões. Tente novamente mais tarde." />
    );
  if (!access.isTeamMember)
    return (
      <Restricted message="Esta página é exclusiva para administradores, gerentes e funcionários." />
    );

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-10">
      <section className="rounded-3xl border border-sky-100 bg-gradient-to-br from-white to-sky-100 p-6 text-center shadow-sm">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-sky-200 text-sky-900">
          <ShieldCheck className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-sky-950">
          Pedidos no Painel do ADM
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          A visualização e o gerenciamento de pedidos foram centralizados no portal administrativo.
          Acesse o painel para consultar pedidos, calendário e fila de produção.
        </p>
        {access.isAdmin ? (
          <Link to="/admin" className="mt-5 inline-flex">
            <Button className="rounded-full">
              Abrir Painel do ADM <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        ) : (
          <p className="mt-4 rounded-2xl bg-white/80 p-3 text-xs text-slate-600">
            Peça ao administrador acesso ao Painel do ADM para consultar os pedidos.
          </p>
        )}
      </section>
    </div>
  );
}

function Restricted({ message, showLogin = false }: { message: string; showLogin?: boolean }) {
  return (
    <div className="space-y-4 px-6 pt-16 text-center">
      <h1 className="text-2xl font-bold">Área da equipe</h1>
      <p className="text-sm text-muted-foreground">{message}</p>
      {showLogin && (
        <Link
          to="/entrar"
          className="inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
        >
          Entrar
        </Link>
      )}
    </div>
  );
}
