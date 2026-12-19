import { createContext, useContext } from "react";

const AdminPreviewContext = createContext(false);

export function AdminPreviewProvider({
  children,
  enabled,
}: {
  children: React.ReactNode;
  enabled: boolean;
}) {
  return <AdminPreviewContext.Provider value={enabled}>{children}</AdminPreviewContext.Provider>;
}

export function useAdminPreview() {
  return useContext(AdminPreviewContext);
}
