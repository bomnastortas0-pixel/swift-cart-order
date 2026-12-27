import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/entrar")({
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — Bom nas Tortas" },
      {
        name: "description",
        content: "Crie sua conta para salvar seus dados e acompanhar seus pedidos.",
      },
      { property: "og:title", content: "Entrar — Bom nas Tortas" },
      { property: "og:description", content: "Acesse sua conta Bom nas Tortas." },
    ],
  }),
  component: Entrar,
});

const emailSchema = z.string().trim().email("E-mail inválido").max(255);

function Entrar() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [mode, setMode] = useState<"in" | "up" | "forgot">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [landline, setLandline] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      const returnTo = sessionStorage.getItem("bnt-login-return-to");
      sessionStorage.removeItem("bnt-login-return-to");
      navigate({
        to:
          returnTo === "/carrinho"
            ? "/carrinho"
            : returnTo === "/pedido-rapido"
              ? "/pedido-rapido"
              : "/conta",
      });
    }
  }, [user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const em = emailSchema.safeParse(email);
    if (!em.success) {
      toast.error(em.error.issues[0]!.message);
      return;
    }
    setBusy(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(em.data, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success("Enviamos um link para seu e-mail.");
        setMode("in");
      } else if (mode === "up") {
        if (name.trim().length < 2) throw new Error("Informe seu nome");
        if (landline.trim() && landline.replace(/\D/g, "").length < 8)
          throw new Error("Confira o telefone fixo ou deixe o campo vazio");
        if (phone.trim().length < 8) throw new Error("Informe seu celular ou WhatsApp");
        if (password.length < 6) throw new Error("A senha precisa ter 6+ caracteres");
        const { error } = await supabase.auth.signUp({
          email: em.data,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: name.trim().slice(0, 100),
              phone: phone.trim().slice(0, 30),
              landline: landline.trim().slice(0, 30),
            },
          },
        });
        if (error) throw error;
        toast.success("Conta criada! Confirme pelo link enviado ao seu e-mail.");
        setMode("in");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: em.data, password });
        if (error) throw new Error("E-mail ou senha incorretos");
        toast.success("Bem-vindo(a) de volta!");
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (r.error) toast.error("Não foi possível entrar com Google");
  };

  return (
    <div className="px-5 pb-10 pt-8">
      <div className="text-center">
        <img
          src="/logo-bom-nas-tortas.png"
          alt="Bom nas Tortas"
          width={220}
          height={152}
          className="mx-auto h-28 w-auto max-w-[220px] object-contain"
        />
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === "up"
            ? "Crie sua conta e peça mais rápido"
            : mode === "forgot"
              ? "Recupere sua senha"
              : "Que bom te ver por aqui!"}
        </p>
      </div>

      {mode !== "forgot" && (
        <div className="mt-6 grid grid-cols-2 gap-2 rounded-full bg-secondary p-1">
          {(["in", "up"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-full py-2.5 text-sm font-semibold ${mode === m ? "bg-primary text-primary-foreground" : ""}`}
            >
              {m === "in" ? "Entrar" : "Criar conta"}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="mt-6 space-y-3">
        {mode === "up" && (
          <>
            <Input
              className="h-12 rounded-2xl"
              placeholder="Nome completo"
              value={name}
              maxLength={100}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              className="h-12 rounded-2xl"
              placeholder="Telefone fixo (opcional)"
              aria-label="Telefone fixo opcional"
              type="tel"
              value={landline}
              maxLength={30}
              onChange={(e) => setLandline(e.target.value)}
            />
            <Input
              className="h-12 rounded-2xl"
              placeholder="Celular / WhatsApp"
              aria-label="Celular / WhatsApp"
              type="tel"
              value={phone}
              maxLength={30}
              onChange={(e) => setPhone(e.target.value)}
            />
          </>
        )}
        <Input
          className="h-12 rounded-2xl"
          placeholder="E-mail"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {mode !== "forgot" && (
          <Input
            className="h-12 rounded-2xl"
            placeholder="Senha"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
        <Button disabled={busy} className="h-12 w-full rounded-2xl text-base">
          {mode === "in" ? "Entrar" : mode === "up" ? "Criar minha conta" : "Enviar link"}
        </Button>
      </form>

      {mode === "in" && (
        <button
          onClick={() => setMode("forgot")}
          className="mt-3 w-full text-center text-sm text-primary"
        >
          Esqueci minha senha
        </button>
      )}
      {mode === "forgot" && (
        <button
          onClick={() => setMode("in")}
          className="mt-3 w-full text-center text-sm text-primary"
        >
          Voltar
        </button>
      )}

      {mode !== "forgot" && (
        <>
          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> ou <span className="h-px flex-1 bg-border" />
          </div>
          <Button variant="outline" onClick={google} className="h-12 w-full rounded-2xl text-base">
            Continuar com Google
          </Button>
        </>
      )}
    </div>
  );
}
