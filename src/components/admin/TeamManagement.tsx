import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminPreview } from "@/lib/admin-preview";

type TeamRole = "admin" | "manager" | "employee" | "none";
type Profile = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  "id" | "full_name" | "phone" | "landline"
>;
const teamKey = ["admin-team-accounts"] as const;
const historyKey = ["admin-team-role-history"] as const;

function roleLabel(role: TeamRole) {
  return role === "admin"
    ? "Administradora"
    : role === "manager"
      ? "Gerente"
      : role === "employee"
        ? "Funcionário"
        : "Sem acesso operacional";
}

export function TeamManagement() {
  const localPreview = useAdminPreview();
  const qc = useQueryClient();
  const [previewRoles, setPreviewRoles] = useState<Record<string, TeamRole>>({});
  const [search, setSearch] = useState("");
  const accounts = useQuery({
    queryKey: teamKey,
    queryFn: async () => {
      const [{ data: profiles, error: profileError }, { data: roles, error: rolesError }] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, phone, landline")
            .order("created_at", { ascending: false })
            .limit(500),
          supabase.from("user_roles").select("id, user_id, role"),
        ]);
      if (profileError) throw profileError;
      if (rolesError) throw rolesError;

      const roleByUser = new Map<string, TeamRole | "admin">();
      for (const item of roles ?? []) {
        if (item.role === "admin") roleByUser.set(item.user_id, "admin");
        else if (item.role === "manager" || item.role === "employee")
          roleByUser.set(item.user_id, item.role);
      }
      return (profiles ?? []).map((profile) => ({
        profile,
        role: roleByUser.get(profile.id) ?? ("none" as const),
      }));
    },
  });
  const history = useQuery({
    queryKey: historyKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("team_role_history")
        .select("id, subject_user_id, old_role, new_role, changed_by, changed_at")
        .order("changed_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data ?? [];
    },
  });

  const assign = async (profile: Profile, role: TeamRole) => {
    if (localPreview) {
      setPreviewRoles((current) => ({ ...current, [profile.id]: role }));
      toast.success("Acesso simulado somente nesta prévia local; nada foi gravado.");
      return true;
    }
    const { error } = await supabase.rpc("set_team_role", { _user_id: profile.id, _role: role });
    if (error) {
      toast.error(`Não foi possível alterar o acesso: ${error.message}`);
      return false;
    }
    toast.success(`${profile.full_name || "Conta"}: ${roleLabel(role).toLowerCase()}`);
    await Promise.all([
      qc.invalidateQueries({ queryKey: teamKey }),
      qc.invalidateQueries({ queryKey: historyKey }),
      qc.invalidateQueries({ queryKey: ["team-access"] }),
    ]);
    return true;
  };

  const needle = search.trim().toLocaleLowerCase("pt-BR");
  const visible = (accounts.data ?? []).filter(({ profile }) => {
    const haystack =
      `${profile.full_name ?? ""} ${profile.phone ?? ""} ${profile.landline ?? ""} ${profile.id}`.toLocaleLowerCase(
        "pt-BR",
      );
    return !needle || haystack.includes(needle);
  });
  const profiles = new Map((accounts.data ?? []).map(({ profile }) => [profile.id, profile]));

  return (
    <div className="space-y-5">
      <section className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft">
        <div>
          <h2 className="font-bold">Acessos da equipe</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Atribua acesso somente a contas já cadastradas. Gerentes e funcionários veem a fila de
            produção; o acesso não inclui preços, pagamentos ou dados financeiros.
          </p>
        </div>
        <Input
          aria-label="Buscar conta por nome, telefone ou identificador"
          placeholder="Buscar nome, telefone ou ID"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {accounts.isLoading && <p className="text-sm text-muted-foreground">Carregando contas…</p>}
        {accounts.isError && (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível listar as contas. Confira se a migration de equipe foi aplicada.
          </p>
        )}
        {!accounts.isLoading && !accounts.isError && visible.length === 0 && (
          <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            Nenhuma conta correspondente. A pessoa precisa se cadastrar antes de receber acesso.
          </p>
        )}
        {visible.map(({ profile, role }) => (
          <TeamAccountRow
            key={profile.id}
            profile={profile}
            role={previewRoles[profile.id] ?? role}
            onSave={assign}
          />
        ))}
      </section>

      <section className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-soft">
        <div>
          <h2 className="font-bold">Histórico de alterações de acesso</h2>
          <p className="text-xs text-muted-foreground">
            Cada alteração registra a conta afetada, o papel anterior, o novo papel e quem
            autorizou.
          </p>
        </div>
        {history.isLoading && (
          <p className="text-sm text-muted-foreground">Carregando histórico…</p>
        )}
        {history.isError && (
          <p className="text-sm text-destructive">Não foi possível carregar o histórico.</p>
        )}
        {!history.isLoading && !history.isError && (history.data?.length ?? 0) === 0 && (
          <p className="text-sm text-muted-foreground">Ainda não há alterações registradas.</p>
        )}
        {(history.data ?? []).map((entry) => (
          <div key={entry.id} className="rounded-xl bg-secondary p-3 text-xs">
            <p className="font-semibold">
              {profiles.get(entry.subject_user_id)?.full_name || entry.subject_user_id.slice(0, 8)}
            </p>
            <p className="text-muted-foreground">
              {entry.old_role ?? "sem acesso"} →{" "}
              {entry.new_role === "none" ? "sem acesso" : entry.new_role}
            </p>
            <p className="text-muted-foreground">
              {new Date(entry.changed_at).toLocaleString("pt-BR")} · por{" "}
              {entry.changed_by?.slice(0, 8) ?? "conta removida"}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}

function TeamAccountRow({
  profile,
  role,
  onSave,
}: {
  profile: Profile;
  role: TeamRole;
  onSave: (profile: Profile, role: TeamRole) => Promise<boolean>;
}) {
  const [selected, setSelected] = useState<TeamRole>(role);
  const [busy, setBusy] = useState(false);
  const changed = selected !== role;

  const save = async () => {
    setBusy(true);
    const success = await onSave(profile, selected);
    setBusy(false);
    if (!success) setSelected(role);
  };

  return (
    <article className="space-y-2 rounded-2xl border border-border p-3">
      <div className="min-w-0">
        <p className="truncate font-semibold">
          {profile.full_name?.trim() || "Conta sem nome cadastrado"}
        </p>
        <p className="text-xs text-muted-foreground">
          {profile.phone ? `Celular: ${profile.phone}` : "Sem celular cadastrado"}
          {profile.landline ? ` · Fixo: ${profile.landline}` : ""}
        </p>
        <p className="break-all text-[10px] text-muted-foreground">ID: {profile.id}</p>
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <select
          aria-label={`Papel de ${profile.full_name || profile.id}`}
          value={selected}
          onChange={(event) => setSelected(event.target.value as TeamRole)}
          className="h-10 min-w-0 rounded-md border border-input bg-background px-2 text-sm"
        >
          <option value="none">Sem acesso operacional</option>
          <option value="admin">Administradora</option>
          <option value="manager">Gerente</option>
          <option value="employee">Funcionário</option>
        </select>
        <Button disabled={!changed || busy} onClick={() => void save()}>
          {busy ? "Salvando…" : "Salvar"}
        </Button>
      </div>
    </article>
  );
}
