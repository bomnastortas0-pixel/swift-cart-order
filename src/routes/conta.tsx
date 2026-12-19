import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useIsAdmin } from "@/lib/useIsAdmin";

export const Route = createFileRoute("/conta")({
  head: () => ({
    meta: [
      { title: "Minha conta — Bom nas Tortas" },
      { name: "description", content: "Seus dados de cadastro no Bom nas Tortas." },
      { property: "og:title", content: "Minha conta — Bom nas Tortas" },
      { property: "og:description", content: "Seus dados de cadastro." },
    ],
  }),
  component: Conta,
});

function Conta() {
  const { user, profile, loading, refreshProfile } = useAuth();
  const { isAdmin } = useIsAdmin();
  const [form, setForm] = useState({ full_name: "", phone: "", landline: "", address: "" });

  useEffect(() => {
    if (profile)
      setForm({
        full_name: profile.full_name ?? "",
        phone: profile.phone ?? "",
        landline: profile.landline ?? "",
        address: profile.address ?? "",
      });
  }, [profile]);

  if (loading) return <div className="p-10 text-center text-muted-foreground">Carregando…</div>;
  if (!user)
    return (
      <div className="px-6 pt-16 text-center">
        <h1 className="text-2xl font-bold">Sua conta</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Entre para salvar e atualizar seus dados.
        </p>
        <Link
          to="/entrar"
          className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground"
        >
          Entrar ou criar conta
        </Link>
      </div>
    );

  const save = async () => {
    if (form.full_name.trim().length < 2) {
      toast.error("Informe seu nome completo");
      return;
    }
    if (form.landline.trim().length < 8) {
      toast.error("Informe seu telefone fixo");
      return;
    }
    if (form.phone.trim().length < 8) {
      toast.error("Informe seu celular ou WhatsApp");
      return;
    }
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      full_name: form.full_name.trim().slice(0, 100),
      phone: form.phone.trim().slice(0, 30),
      landline: form.landline.trim().slice(0, 30),
      address: form.address.trim().slice(0, 300),
      updated_at: new Date().toISOString(),
    });
    if (error) {
      toast.error("Não foi possível salvar");
      return;
    }
    await refreshProfile();
    toast.success("Dados salvos!");
  };

  return (
    <div className="space-y-7 px-4 pb-10 pt-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-script text-xl text-muted-foreground">Olá,</p>
          <h1 className="text-3xl font-extrabold">
            {profile?.full_name?.split(" ")[0] || "cliente"}
          </h1>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => supabase.auth.signOut()}
        >
          <LogOut className="h-4 w-4" /> Sair
        </Button>
      </div>

      {isAdmin && (
        <Link
          to="/admin"
          className="block rounded-3xl bg-hero p-5 font-semibold text-primary-foreground shadow-soft"
        >
          Painel do administrador →
          <span className="block text-xs font-normal opacity-80">
            Gerenciar produtos, conteúdo e pedidos
          </span>
        </Link>
      )}

      <section className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-soft">
        <h2 className="font-bold">Meus dados</h2>
        <Input
          placeholder="Nome completo"
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
        />
        <Input
          placeholder="Telefone fixo"
          aria-label="Telefone fixo"
          type="tel"
          value={form.landline}
          onChange={(e) => setForm({ ...form, landline: e.target.value })}
        />
        <Input
          placeholder="Celular / WhatsApp"
          aria-label="Celular / WhatsApp"
          type="tel"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
        <Button onClick={save} className="w-full rounded-2xl">
          Salvar
        </Button>
      </section>
    </div>
  );
}
