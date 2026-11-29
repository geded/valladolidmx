/**
 * Reglas puras del catálogo comercial de experiencias.
 * La interfaz y el servidor comparten estos requisitos antes de autorizar una venta.
 */
export interface ExperienceSaleReadiness {
  status: string;
  businessId: string | null;
  productType: string;
  durationMinutes: number | null;
  capacity: number | null;
  photoCount: number;
  hasLocation: boolean;
  priceAmount: number | null;
  commissionBps: number | null;
  cancellationPolicy: string;
  maxQuantity: number | null;
}

export function experienceSaleBlockers(row: ExperienceSaleReadiness): string[] {
  const missing: string[] = [];
  if (row.status !== "published") missing.push("Publicar la experiencia");
  if (!row.businessId) missing.push("Asignar la empresa operadora");
  if (row.photoCount < 1) missing.push("Añadir al menos una foto aprobada");
  if (!row.hasLocation) missing.push("Confirmar el punto de encuentro en el mapa");
  if (row.productType !== "artesanal" && !(Number(row.durationMinutes) > 0)) {
    missing.push("Indicar la duración");
  }
  if (row.productType !== "artesanal" && !(Number(row.capacity) > 0)) {
    missing.push("Indicar el cupo disponible");
  }
  if (!(Number(row.priceAmount) > 0)) missing.push("Definir el precio final");
  if (row.commissionBps == null || row.commissionBps < 0 || row.commissionBps > 10000) {
    missing.push("Definir la comisión");
  }
  if (!row.cancellationPolicy.trim()) missing.push("Escribir la política de cancelación");
  if (!(Number(row.maxQuantity) > 0)) missing.push("Definir el cupo máximo por reserva");
  return missing;
}

/** El precio de ficha ya está en pesos; sólo el precio directo llega en centavos. */
export function salePriceInMajorUnits(
  directSaleCents: number | null,
  catalogPrice: number | null,
): number | null {
  if (directSaleCents != null) return directSaleCents / 100;
  return catalogPrice;
}

/** Los datos del Demo Pack no se borran sin la frase literal de validación del Founder. */
export function canDeleteExperience(record: { isDemoSeed: boolean }): boolean {
  return !record.isDemoSeed;
}
