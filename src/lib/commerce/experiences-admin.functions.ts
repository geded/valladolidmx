/**
 * Catálogo comercial de experiencias y productos vendibles.
 * Reúne publicación, contenido mínimo, venta, calendario y resultados sin
 * sustituir al editor editorial ni crear otra fuente de verdad.
 */
import { createServerFn } from "@tanstack/react-start";
import {
  ExperienceDetailsSchema,
  readExperienceDetails,
  type ExperienceDetails,
} from "@/lib/experiences/experience-details";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { accentInsensitiveOr } from "@/lib/cms/accent-search";
import {
  canDeleteExperience,
  experienceSaleBlockers,
} from "@/lib/commerce/experience-admin-rules";

export const SELLABLE_PRODUCT_TYPES = [
  "experiencia",
  "tour",
  "evento",
  "transporte",
  "servicio",
  "artesanal",
] as const;

type RpcClient = {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: boolean | null; error: { message: string } | null }>;
};

async function assertRoles(
  context: { supabase: unknown; userId: string },
  roles: readonly ("super_admin" | "admin" | "editor")[],
): Promise<void> {
  const client = context.supabase as unknown as RpcClient;
  const results = await Promise.all(
    roles.map((role) => client.rpc("has_role", { _user_id: context.userId, _role: role })),
  );
  for (const result of results) {
    if (result.error) throw new Error(`role_check_failed: ${result.error.message}`);
  }
  if (!results.some((result) => result.data)) throw new Error("forbidden");
}

async function assertStaff(context: { supabase: unknown; userId: string }): Promise<void> {
  await assertRoles(context, ["super_admin", "admin", "editor"]);
}

async function assertAdmin(context: { supabase: unknown; userId: string }): Promise<void> {
  await assertRoles(context, ["super_admin", "admin"]);
}

export interface CommerceExperienceFilters {
  destinationId?: string | null;
  businessId?: string | null;
  productType?: string | null;
  status?: string | null;
  sellable?: "all" | "sellable" | "not_sellable";
  search?: string | null;
  salesFrom?: string | null;
  limit?: number;
  offset?: number;
}

export interface CommerceExperienceRow {
  id: string;
  slug: string;
  name: string;
  product_type: string;
  status: string;
  business_id: string;
  business_name: string | null;
  destination_id: string | null;
  conversion_mode: string;
  price_amount: number | null;
  price_currency: string;
  direct_sale_enabled: boolean;
  direct_sale_price_amount: number | null;
  direct_sale_currency: string;
  direct_sale_commission_bps: number | null;
  direct_sale_min_lead_hours: number | null;
  direct_sale_max_quantity: number | null;
  direct_sale_stock: number | null;
  is_demo_seed: boolean;
  duration_minutes: number | null;
  capacity: number | null;
  requires_availability: boolean;
  updated_at: string;
  photo_count: number;
  upcoming_count: number;
  warnings: string[];
  sold_orders: number;
  sold_amount: number;
}

type RawRow = Record<string, unknown>;

function buildWarnings(row: {
  status: string;
  product_type: string;
  direct_sale_price_amount: number | null;
  price_amount: number | null;
  commission: number | null;
  cancellation: string | null;
  duration_minutes: number | null;
  capacity: number | null;
  max_quantity: number | null;
  photoCount: number;
  upcomingCount: number;
  destinationId: string | null;
  business: RawRow | null;
}): string[] {
  const out: string[] = [];
  if (row.status !== "published") out.push("Ficha sin publicar");
  if (!row.business) out.push("Sin empresa asociada");
  else if (!row.destinationId) out.push("Empresa sin destino");
  if (row.photoCount < 1) out.push("Sin fotos aprobadas");
  const price = row.direct_sale_price_amount ?? row.price_amount;
  if (!price || price <= 0) out.push("Sin precio de venta");
  if (row.commission == null) out.push("Sin comisión definida");
  if (!row.cancellation) out.push("Sin política de cancelación");
  if (row.product_type !== "artesanal" && !(Number(row.duration_minutes) > 0)) {
    out.push("Sin duración");
  }
  if (row.product_type !== "artesanal" && !(Number(row.capacity) > 0)) {
    out.push("Sin cupo por salida");
  }
  if (!(Number(row.max_quantity) > 0)) out.push("Sin cupo por reserva");
  if (row.status === "published" && row.product_type !== "artesanal" && row.upcomingCount === 0) {
    out.push("Sin horario de referencia");
  }
  return out;
}

const ListInput = z
  .object({
    destinationId: z.string().uuid().nullable().optional(),
    businessId: z.string().uuid().nullable().optional(),
    productType: z.string().trim().max(40).nullable().optional(),
    status: z.string().trim().max(40).nullable().optional(),
    sellable: z.enum(["all", "sellable", "not_sellable"]).default("all"),
    search: z.string().trim().max(120).nullable().optional(),
    salesFrom: z.string().datetime().nullable().optional(),
    limit: z.number().int().min(1).max(200).default(50),
    offset: z.number().int().min(0).default(0),
  })
  .default({ sellable: "all", limit: 50, offset: 0 });

export const listCommerceExperiences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => ListInput.parse(raw ?? {}))
  .handler(
    async ({
      data,
      context,
    }): Promise<{
      rows: CommerceExperienceRow[];
      total: number;
      limit: number;
      offset: number;
    }> => {
      await assertStaff(context);
      let query = context.supabase
        .from("products")
        .select(
          `id, slug, name, product_type, status, business_id, conversion_mode,
           price_amount, price_currency, duration_minutes, capacity, requires_availability,
           direct_sale_enabled, direct_sale_price_amount, direct_sale_currency,
           direct_sale_commission_bps, direct_sale_min_lead_hours, direct_sale_max_quantity,
           direct_sale_cancellation_policy, direct_sale_stock, is_demo_seed, updated_at,
           business:businesses!inner(id, display_name, legal_name, destination_id)`,
          { count: "exact" },
        )
        .is("deleted_at", null)
        .in("product_type", [...SELLABLE_PRODUCT_TYPES])
        .order("updated_at", { ascending: false })
        .range(data.offset, data.offset + data.limit - 1);

      if (data.destinationId) query = query.eq("business.destination_id", data.destinationId);
      if (data.businessId) query = query.eq("business_id", data.businessId);
      if (data.productType) {
        query = query.eq(
          "product_type",
          data.productType as (typeof SELLABLE_PRODUCT_TYPES)[number],
        );
      }
      if (data.status) {
        query = query.eq(
          "status",
          data.status as "draft" | "in_review" | "approved" | "published" | "archived",
        );
      }
      if (data.sellable === "sellable") query = query.eq("direct_sale_enabled", true);
      if (data.sellable === "not_sellable") query = query.eq("direct_sale_enabled", false);
      if (data.search) {
        const filter = accentInsensitiveOr(["name", "slug"], data.search);
        if (filter) query = query.or(filter);
      }

      const { data: rows, error, count } = await query;
      if (error) throw new Error(error.message);
      const raw = (rows ?? []) as unknown as RawRow[];
      const productIds = raw.map((row) => row.id as string);

      const since = data.salesFrom ?? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const sales = new Map<string, { orders: number; amount: number }>();
      const photosByProduct = new Map<string, number>();
      const upcomingByProduct = new Map<string, number>();
      if (productIds.length > 0) {
        const [itemsResult, mediaResult, departuresResult] = await Promise.all([
          context.supabase
            .from("concierge_order_items")
            .select("entity_id, subtotal_amount, order:concierge_orders!inner(status, paid_at)")
            .eq("entity_kind", "product")
            .in("entity_id", productIds)
            .not("order.paid_at", "is", null)
            .gte("order.paid_at", since),
          context.supabase
            .from("product_media")
            .select("product_id, media_asset:media_assets(review_state)")
            .in("product_id", productIds),
          context.supabase
            .from("commerce_departures")
            .select("product_id, starts_at, status")
            .in("product_id", productIds)
            .eq("status", "scheduled")
            .gte("starts_at", new Date().toISOString())
            .limit(5000),
        ]);
        if (itemsResult.error) throw new Error(itemsResult.error.message);
        if (mediaResult.error) throw new Error(mediaResult.error.message);
        if (departuresResult.error) throw new Error(departuresResult.error.message);

        for (const item of (itemsResult.data ?? []) as unknown as RawRow[]) {
          const key = item.entity_id as string;
          const previous = sales.get(key) ?? { orders: 0, amount: 0 };
          sales.set(key, {
            orders: previous.orders + 1,
            amount: previous.amount + ((item.subtotal_amount as number | null) ?? 0),
          });
        }
        for (const media of (mediaResult.data ?? []) as unknown as RawRow[]) {
          const asset = (media.media_asset as RawRow | null) ?? null;
          if (asset?.review_state !== "approved") continue;
          const productId = media.product_id as string;
          photosByProduct.set(productId, (photosByProduct.get(productId) ?? 0) + 1);
        }
        for (const departure of departuresResult.data ?? []) {
          upcomingByProduct.set(
            departure.product_id,
            (upcomingByProduct.get(departure.product_id) ?? 0) + 1,
          );
        }
      }

      const mapped: CommerceExperienceRow[] = raw.map((row) => {
        const business = (row.business as RawRow | null) ?? null;
        const sale = sales.get(row.id as string);
        const photoCount = photosByProduct.get(row.id as string) ?? 0;
        const upcomingCount = upcomingByProduct.get(row.id as string) ?? 0;
        const destinationId = business ? ((business.destination_id as string | null) ?? null) : null;
        return {
          id: row.id as string,
          slug: row.slug as string,
          name: row.name as string,
          product_type: row.product_type as string,
          status: row.status as string,
          business_id: row.business_id as string,
          business_name: business
            ? ((business.display_name as string | null) ?? (business.legal_name as string | null))
            : null,
          destination_id: destinationId,
          conversion_mode: row.conversion_mode as string,
          price_amount: (row.price_amount as number | null) ?? null,
          price_currency: (row.price_currency as string) ?? "MXN",
          direct_sale_enabled: Boolean(row.direct_sale_enabled),
          direct_sale_price_amount: (row.direct_sale_price_amount as number | null) ?? null,
          direct_sale_currency: (row.direct_sale_currency as string | null) ?? "MXN",
          direct_sale_commission_bps: (row.direct_sale_commission_bps as number | null) ?? null,
          direct_sale_min_lead_hours: (row.direct_sale_min_lead_hours as number | null) ?? null,
          direct_sale_max_quantity: (row.direct_sale_max_quantity as number | null) ?? null,
          direct_sale_stock: (row.direct_sale_stock as number | null) ?? null,
          is_demo_seed: Boolean(row.is_demo_seed),
          duration_minutes: (row.duration_minutes as number | null) ?? null,
          capacity: (row.capacity as number | null) ?? null,
          requires_availability: Boolean(row.requires_availability),
          updated_at: row.updated_at as string,
          photo_count: photoCount,
          upcoming_count: upcomingCount,
          warnings: buildWarnings({
            status: row.status as string,
            product_type: row.product_type as string,
            direct_sale_price_amount: (row.direct_sale_price_amount as number | null) ?? null,
            price_amount: (row.price_amount as number | null) ?? null,
            commission: (row.direct_sale_commission_bps as number | null) ?? null,
            cancellation: (row.direct_sale_cancellation_policy as string | null) ?? null,
            duration_minutes: (row.duration_minutes as number | null) ?? null,
            capacity: (row.capacity as number | null) ?? null,
            max_quantity: (row.direct_sale_max_quantity as number | null) ?? null,
            photoCount,
            upcomingCount,
            destinationId,
            business,
          }),
          sold_orders: sale?.orders ?? 0,
          sold_amount: sale?.amount ?? 0,
        };
      });
      return { rows: mapped, total: count ?? mapped.length, limit: data.limit, offset: data.offset };
    },
  );

export interface CommerceExperienceDetail extends CommerceExperienceRow {
  description: string | null;
  tagline: string | null;
  direct_sale_cancellation_policy: string | null;
  direct_sale_terms: string | null;
  accepts_online_payment: boolean;
  published_at: string | null;
  latitude: number | null;
  longitude: number | null;
  experience_details: ExperienceDetails;
  approved_photo_count: number;
  public_photo_count: number;
  recent_orders: Array<{
    order_id: string;
    folio: string | null;
    status: string;
    paid_at: string | null;
    quantity: number;
    subtotal_amount: number;
    currency: string;
    scheduled_for: string | null;
  }>;
}

export const getCommerceExperience = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ productId: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }): Promise<CommerceExperienceDetail> => {
    await assertStaff(context);
    const { data: row, error } = await context.supabase
      .from("products")
      .select(
        `id, slug, name, product_type, status, business_id, conversion_mode, description, tagline,
         price_amount, price_currency, duration_minutes, capacity, requires_availability,
         accepts_online_payment, published_at, updated_at, is_demo_seed, metadata,
         direct_sale_enabled, direct_sale_price_amount, direct_sale_currency,
         direct_sale_commission_bps, direct_sale_min_lead_hours, direct_sale_max_quantity,
         direct_sale_cancellation_policy, direct_sale_terms, direct_sale_stock,
         business:businesses(id, display_name, legal_name, destination_id),
         location:business_locations(latitude, longitude)`,
      )
      .eq("id", data.productId)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("not_found");
    const raw = row as unknown as RawRow;
    const business = (raw.business as RawRow | null) ?? null;
    let location = (raw.location as RawRow | null) ?? null;
    if (!location && raw.business_id) {
      const { data: inherited, error: locationError } = await context.supabase
        .from("business_locations")
        .select("latitude, longitude")
        .eq("business_id", raw.business_id as string)
        .eq("is_primary", true)
        .is("deleted_at", null)
        .maybeSingle();
      if (locationError) throw new Error(locationError.message);
      location = (inherited as RawRow | null) ?? null;
    }

    const [itemsResult, mediaResult, departuresResult] = await Promise.all([
      context.supabase
        .from("concierge_order_items")
        .select(
          `quantity, subtotal_amount, currency, scheduled_for,
           order:concierge_orders!inner(id, folio, status, paid_at)`,
        )
        .eq("entity_kind", "product")
        .eq("entity_id", data.productId)
        .order("created_at", { ascending: false })
        .limit(20),
      context.supabase
        .from("product_media")
        .select("media_asset:media_assets(review_state)")
        .eq("product_id", data.productId),
      context.supabase
        .from("commerce_departures")
        .select("starts_at")
        .eq("product_id", data.productId)
        .eq("status", "scheduled")
        .gte("starts_at", new Date().toISOString()),
    ]);
    if (itemsResult.error) throw new Error(itemsResult.error.message);
    if (mediaResult.error) throw new Error(mediaResult.error.message);
    if (departuresResult.error) throw new Error(departuresResult.error.message);

    const recent = ((itemsResult.data ?? []) as unknown as RawRow[]).map((item) => {
      const order = (item.order as RawRow | null) ?? {};
      return {
        order_id: (order.id as string) ?? "",
        folio: (order.folio as string | null) ?? null,
        status: (order.status as string) ?? "—",
        paid_at: (order.paid_at as string | null) ?? null,
        quantity: (item.quantity as number) ?? 0,
        subtotal_amount: (item.subtotal_amount as number) ?? 0,
        currency: (item.currency as string) ?? "MXN",
        scheduled_for: (item.scheduled_for as string | null) ?? null,
      };
    });
    const paid = recent.filter((order) => order.paid_at);
    const mediaRows = (mediaResult.data ?? []) as unknown as RawRow[];
    const approvedPhotoCount = mediaRows.filter((media) => {
      const asset = (media.media_asset as RawRow | null) ?? null;
      return asset?.review_state === "approved";
    }).length;
    const upcomingCount = departuresResult.data?.length ?? 0;
    const destinationId = business ? ((business.destination_id as string | null) ?? null) : null;

    return {
      id: raw.id as string,
      slug: raw.slug as string,
      name: raw.name as string,
      product_type: raw.product_type as string,
      status: raw.status as string,
      business_id: raw.business_id as string,
      business_name: business
        ? ((business.display_name as string | null) ?? (business.legal_name as string | null))
        : null,
      destination_id: destinationId,
      conversion_mode: raw.conversion_mode as string,
      price_amount: (raw.price_amount as number | null) ?? null,
      price_currency: (raw.price_currency as string) ?? "MXN",
      direct_sale_enabled: Boolean(raw.direct_sale_enabled),
      direct_sale_price_amount: (raw.direct_sale_price_amount as number | null) ?? null,
      direct_sale_currency: (raw.direct_sale_currency as string | null) ?? "MXN",
      direct_sale_commission_bps: (raw.direct_sale_commission_bps as number | null) ?? null,
      direct_sale_min_lead_hours: (raw.direct_sale_min_lead_hours as number | null) ?? null,
      direct_sale_max_quantity: (raw.direct_sale_max_quantity as number | null) ?? null,
      direct_sale_stock: (raw.direct_sale_stock as number | null) ?? null,
      is_demo_seed: Boolean(raw.is_demo_seed),
      duration_minutes: (raw.duration_minutes as number | null) ?? null,
      capacity: (raw.capacity as number | null) ?? null,
      requires_availability: Boolean(raw.requires_availability),
      updated_at: raw.updated_at as string,
      photo_count: approvedPhotoCount,
      upcoming_count: upcomingCount,
      warnings: buildWarnings({
        status: raw.status as string,
        product_type: raw.product_type as string,
        direct_sale_price_amount: (raw.direct_sale_price_amount as number | null) ?? null,
        price_amount: (raw.price_amount as number | null) ?? null,
        commission: (raw.direct_sale_commission_bps as number | null) ?? null,
        cancellation: (raw.direct_sale_cancellation_policy as string | null) ?? null,
        duration_minutes: (raw.duration_minutes as number | null) ?? null,
        capacity: (raw.capacity as number | null) ?? null,
        max_quantity: (raw.direct_sale_max_quantity as number | null) ?? null,
        photoCount: approvedPhotoCount,
        upcomingCount,
        destinationId,
        business,
      }),
      sold_orders: paid.length,
      sold_amount: paid.reduce((total, order) => total + order.subtotal_amount, 0),
      description: (raw.description as string | null) ?? null,
      tagline: (raw.tagline as string | null) ?? null,
      direct_sale_cancellation_policy: (raw.direct_sale_cancellation_policy as string | null) ?? null,
      direct_sale_terms: (raw.direct_sale_terms as string | null) ?? null,
      accepts_online_payment: Boolean(raw.accepts_online_payment),
      published_at: (raw.published_at as string | null) ?? null,
      latitude: location ? (location.latitude as number | null) : null,
      longitude: location ? (location.longitude as number | null) : null,
      experience_details: readExperienceDetails(raw.metadata),
      approved_photo_count: approvedPhotoCount,
      public_photo_count: mediaRows.length,
      recent_orders: recent,
    };
  });

export const archiveCommerceExperience = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ productId: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    await assertStaff(context);
    const { error } = await context.supabase.rpc("archive_business_product", {
      _product_id: data.productId,
    });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

const SaleInput = z.object({
  productId: z.string().uuid(),
  enabled: z.boolean(),
  priceAmount: z.number().int().nonnegative().nullable(),
  currency: z.enum(["MXN", "USD", "EUR"]),
  commissionBps: z.number().int().min(0).max(10000).nullable(),
  minLeadHours: z.number().int().min(0).nullable(),
  maxQuantity: z.number().int().positive().nullable(),
  cancellationPolicy: z.string().trim().max(4000).nullable(),
  terms: z.string().trim().max(4000).nullable(),
});

/** Guarda condiciones y, al autorizar, conecta también el contrato público de reserva. */
export const saveCommerceExperienceSale = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => SaleInput.parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: product, error: productError } = await context.supabase
      .from("products")
      .select(
        `id, status, business_id, product_type, duration_minutes, capacity,
         location:business_locations(latitude, longitude)`,
      )
      .eq("id", data.productId)
      .is("deleted_at", null)
      .maybeSingle();
    if (productError) throw new Error(productError.message);
    if (!product) throw new Error("not_found");

    const { data: mediaRows, error: mediaError } = await context.supabase
      .from("product_media")
      .select("media_asset:media_assets(review_state)")
      .eq("product_id", data.productId);
    if (mediaError) throw new Error(mediaError.message);
    const photoCount = ((mediaRows ?? []) as unknown as RawRow[]).filter((media) => {
      const asset = (media.media_asset as RawRow | null) ?? null;
      return asset?.review_state === "approved";
    }).length;

    let hasLocation = product.location != null;
    if (data.enabled && !hasLocation) {
      const { data: inherited, error: locationError } = await context.supabase
        .from("business_locations")
        .select("id")
        .eq("business_id", product.business_id)
        .eq("is_primary", true)
        .is("deleted_at", null)
        .maybeSingle();
      if (locationError) throw new Error(locationError.message);
      hasLocation = inherited != null;
    }

    if (data.enabled) {
      const blockers = experienceSaleBlockers({
        status: product.status,
        businessId: product.business_id,
        productType: product.product_type,
        durationMinutes: product.duration_minutes,
        capacity: product.capacity,
        photoCount: photoCount ?? 0,
        hasLocation,
        priceAmount: data.priceAmount,
        commissionBps: data.commissionBps,
        cancellationPolicy: data.cancellationPolicy ?? "",
        maxQuantity: data.maxQuantity,
      });
      if (blockers.length > 0) throw new Error("experience_sale_incomplete");

      const { error: contractError } = await context.supabase
        .from("products")
        .update({
          conversion_mode: "reservar_en_linea",
          accepts_online_payment: true,
          requires_availability: true,
        })
        .eq("id", data.productId);
      if (contractError) throw new Error(contractError.message);
    }

    const { error } = await context.supabase.rpc("update_product_direct_sale_settings", {
      _product_id: data.productId,
      _enabled: data.enabled,
      _price_amount: data.priceAmount ?? undefined,
      _currency: data.currency,
      _commission_bps: data.commissionBps ?? undefined,
      _cancellation_policy: data.cancellationPolicy ?? undefined,
      _terms: data.terms ?? undefined,
      _min_lead_hours: data.minLeadHours ?? undefined,
      _max_quantity: data.maxQuantity ?? undefined,
    });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/** Eliminación administrativa lógica: conserva ventas y auditoría, pero sale del catálogo. */
export const deleteCommerceExperience = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) => z.object({ productId: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: product, error: productError } = await context.supabase
      .from("products")
      .select("id, is_demo_seed")
      .eq("id", data.productId)
      .is("deleted_at", null)
      .maybeSingle();
    if (productError) throw new Error(productError.message);
    if (!product) throw new Error("not_found");
    if (!canDeleteExperience({ isDemoSeed: Boolean(product.is_demo_seed) })) {
      throw new Error("demo_delete_requires_founder_confirmation");
    }
    const { error } = await context.supabase.rpc("archive_business_product", {
      _product_id: data.productId,
    });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const listExperienceBusinesses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertStaff(context);
    const { data, error } = await context.supabase
      .from("businesses")
      .select("id, display_name, legal_name, slug")
      .is("deleted_at", null)
      .order("display_name")
      .limit(1000);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

/** Guarda los detalles de confianza (destacados, incluye, itinerario…) sin tocar el resto de metadata. */
export const saveCommerceExperienceDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw) =>
    z.object({ productId: z.string().uuid(), details: ExperienceDetailsSchema }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    await assertStaff(context);
    const { data: row, error } = await context.supabase
      .from("products")
      .select("metadata")
      .eq("id", data.productId)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("not_found");
    const current =
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {};
    const { error: updateError } = await context.supabase
      .from("products")
      .update({ metadata: { ...current, experience_details: data.details } as never })
      .eq("id", data.productId);
    if (updateError) throw new Error(updateError.message);
    return { ok: true as const };
  });
