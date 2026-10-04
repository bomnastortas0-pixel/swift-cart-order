import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha — Bom nas Tortas" },
      { name: "description", content: "Defina uma nova senha para sua conta." },
      { property: "og:title", content: "Nova senha — Bom nas Tortas" },
      { property: "og:description", content: "Redefinição de senha." },
    ],
  }),
  component: Reset,
});

function Reset() {
  const [pw, setPw] = useState("");
  const navigate = useNavigate();
  const save = async () => {
    if (pw.length < 6) { toast.error("A senha precisa ter 6+ caracteres"); return; }
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) { toast.error(error.message); return; }
    toast.success("Senha atualizada!");
    navigate({ to: "/conta" });
  };
  return (
    <div className="space-y-4 px-5 pt-10">
      <h1 className="text-3xl font-extrabold">Nova senha</h1>
      <Input type="password" className="h-12 rounded-2xl" placeholder="Nova senha" value={pw} onChange={(e) => setPw(e.target.value)} />
      <Button onClick={save} className="h-12 w-full rounded-2xl">Salvar senha</Button>
    </div>
  );
}
