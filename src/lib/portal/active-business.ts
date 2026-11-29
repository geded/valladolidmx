/** Reconcile navigation with the existing accessible-company list, never grant access. */
export function resolveActivePortalBusiness(
  businesses: readonly { business_id: string }[],
  activeId: string | null,
  detailId: string | undefined,
): string | null {
  if (detailId && businesses.some((b) => b.business_id === detailId)) return detailId;
  if (activeId && businesses.some((b) => b.business_id === activeId)) return activeId;
  return businesses[0]?.business_id ?? null;
}

/** Una cuenta interna sin empresas debe poder salir del Portal vacío a su panel. */
export function portalEmptyStateTarget(role: string | null): "/admin" | "/cms" | null {
  if (role === "admin" || role === "super_admin") return "/admin";
  if (role === "editor") return "/cms";
  return null;
}
