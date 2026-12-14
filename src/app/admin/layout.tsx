import React from "react";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import {
  SuperadminRestrictedGate,
  SuperadminWorkspaceShell,
} from "@/modules/superadmin/ui/superadmin-workspace-shell";

export default async function SuperadminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await resolveSuperadminPageContext();

  if (!ctx.authorized) {
    return (
      <SuperadminRestrictedGate
        canClaimInitialLocal={ctx.canClaimInitialLocal}
        userEmail={ctx.user.email}
      />
    );
  }

  return (
    <SuperadminWorkspaceShell user={ctx.user}>
      {children}
    </SuperadminWorkspaceShell>
  );
}
