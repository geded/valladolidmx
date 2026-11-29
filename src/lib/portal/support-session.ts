/**
 * Sesión de ayuda del administrador en el Portal.
 *
 * En modo Empresa el Portal sólo lista las empresas de la persona. Cuando un
 * administrador entra desde Administración → Anfitriones a «Entrar a su
 * Portal», se abre una sesión de ayuda limitada a esa única empresa y a esta
 * pestaña (sessionStorage): al cerrar la app o tocar «Salir» termina. El
 * servidor vuelve a comprobar el rol de administrador en cada lectura.
 */
const KEY = "valladolidmx.portal.supportBusinessId";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidSupportBusinessId(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export function readPortalSupportBusinessId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.sessionStorage.getItem(KEY);
    return isValidSupportBusinessId(v) ? v : null;
  } catch {
    return null;
  }
}

export function startPortalSupport(businessId: string): void {
  if (typeof window === "undefined" || !isValidSupportBusinessId(businessId)) return;
  try {
    window.sessionStorage.setItem(KEY, businessId);
  } catch {
    /* sin almacenamiento: la sesión de ayuda no se abre */
  }
}

export function endPortalSupport(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* nada que limpiar */
  }
}

/** Entrada para `listMyBusinesses`: sólo incluye la empresa de ayuda activa. */
export function portalBusinessesInput(): { supportBusinessId?: string } {
  const id = readPortalSupportBusinessId();
  return id ? { supportBusinessId: id } : {};
}
