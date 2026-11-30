import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { ConciergeOrderItemView } from "@/lib/concierge/orders.functions";
import type { OrderBookingRow } from "./booking.functions";
import { toStablePublicMediaUrl } from "@/lib/media/stable-public-url";
import { signStorageObjects, storageObjectKey } from "@/lib/media/batch-sign.server";

type Item = ConciergeOrderItemView & { scheduled_for?: string | null };

/** Called only after the existing order read has authorized the caller through RLS. */
export async function attachReservationPass(
  client: SupabaseClient<Database>,
  orderId: string,
  items: Item[],
): Promise<ConciergeOrderItemView[]> {
  const productIds = [
    ...new Set(
      items
        .filter((i) => i.entity_kind === "product" && i.entity_id)
        .map((i) => String(i.entity_id)),
    ),
  ];
  if (!productIds.length) return items;
  const { data: products, error } = await client
    .from("products")
    .select(
      "id, name, business_id, location_id, product_type, direct_sale_cancellation_policy, direct_sale_terms",
    )
    .in("id", productIds)
    .limit(200);
  if (error) throw new Error("No pudimos leer los detalles de la reservación. Intenta de nuevo.");
  const businessIds = [
    ...new Set(
      (products ?? []).map((p) => p.business_id).filter((id): id is string => Boolean(id)),
    ),
  ];
  if (!businessIds.length) return items;
  const [businessesQ, locationsQ, logosQ, bookingsQ] = await Promise.all([
    client.from("businesses").select("id, display_name").in("id", businessIds).limit(200),
    client
      .from("business_locations")
      .select("id, business_id, label, address_line1, address_line2, is_primary")
      .in("business_id", businessIds)
      .is("deleted_at", null)
      .order("is_primary", { ascending: false })
      .limit(1000),
    client
      .from("business_media")
      .select("business_id, media_assets(id, storage_bucket, storage_path, status, deleted_at)")
      .in("business_id", businessIds)
      .eq("role", "logo")
      .order("sort_order", { ascending: true })
      .limit(200),
    client.rpc("commerce_order_booking", { _order_id: orderId }),
  ]);
  if (businessesQ.error || locationsQ.error || logosQ.error || bookingsQ.error)
    throw new Error("No pudimos completar tu pase. Intenta de nuevo con conexión.");
  const bookings = (bookingsQ.data ?? []) as unknown as OrderBookingRow[];
  const logos = (logosQ.data ?? []).flatMap((row) => {
    const a = row.media_assets;
    return a && a.status === "published" && !a.deleted_at && a.storage_bucket && a.storage_path
      ? [{ businessId: row.business_id, bucket: a.storage_bucket, path: a.storage_path }]
      : [];
  });
  const signed = await signStorageObjects(
    logos.filter((l) => !toStablePublicMediaUrl(l.bucket, l.path)),
    604800,
  );
  return items.map((item) => {
    const product = (products ?? []).find((p) => p.id === item.entity_id);
    if (!product || product.product_type !== "experiencia") return item;
    const business = (businessesQ.data ?? []).find((b) => b.id === product.business_id);
    const locations = (locationsQ.data ?? []).filter((l) => l.business_id === product.business_id);
    const location =
      locations.find((l) => l.id === product.location_id) ??
      locations.find((l) => l.is_primary) ??
      locations[0];
    const logo = logos.find((l) => l.businessId === product.business_id);
    const departure = bookings.find((b) => b.product_name === product.name);
    return {
      ...item,
      reservation: {
        operatorName: business?.display_name ?? null,
        operatorLogoUrl: logo
          ? (toStablePublicMediaUrl(logo.bucket, logo.path) ??
            signed.get(storageObjectKey(logo)) ??
            null)
          : null,
        startsAt: departure?.starts_at ?? item.scheduled_for ?? null,
        endsAt: departure?.ends_at ?? null,
        timezone: departure?.timezone ?? "America/Merida",
        meetingPoint: location?.label ?? null,
        address:
          [location?.address_line1, location?.address_line2].filter(Boolean).join(", ") || null,
        cancellationPolicy: product.direct_sale_cancellation_policy ?? null,
        terms: product.direct_sale_terms ?? null,
      },
    };
  });
}
