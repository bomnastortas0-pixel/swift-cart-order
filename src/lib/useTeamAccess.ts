import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";

export type TeamRole = "admin" | "manager" | "employee" | "user";

export function useTeamAccess() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["team-access", user?.id],
    enabled: Boolean(user),
    queryFn: async (): Promise<TeamRole> => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user!.id);
      if (error) throw error;

      const roles = new Set((data ?? []).map((row) => row.role));
      if (roles.has("admin")) return "admin";
      if (roles.has("manager")) return "manager";
      if (roles.has("employee")) return "employee";
      return "user";
    },
  });
  const role = query.data ?? "user";

  return {
    role,
    isAdmin: role === "admin",
    isManager: role === "manager",
    isEmployee: role === "employee",
    isTeamMember: role === "admin" || role === "manager" || role === "employee",
    loading: Boolean(user) && query.isLoading,
    isError: query.isError,
  };
}
