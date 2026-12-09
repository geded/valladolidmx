/**
 * Server functions para la Biblioteca de Medios del Experience Builder.
 *
 * Diseño:
 *  - Bucket privado `studio-media` (aprovisionado en migración).
 *  - Todo lo subido queda registrado en `media_assets` con
 *    kind='image' y storage_bucket='studio-media' → se ve en la
 *    Biblioteca CMS existente.
 *  - Los editores obtienen URLs estables `/api/public/studio-media/<path>`
 *    que el proxy convierte en URL firmada al servir. Estas URLs pueden
 *    guardarse dentro de la composición sin que expiren.
 *
 * Reglas: sólo editor/admin/super_admin.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resolveMediaAlt } from "@/lib/media/resolve-alt";
import {
  buildRightsMetadata,
  sha256Hex,
  validateMediaRights,
  validateUploadRights,
  type MediaRightsInput,
} from "./media-rights";
import { getEventBySlug, type PublicEventDetail } from "@/lib/events/public-reads.functions";

const BUCKET = "studio-media";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function assertEditorial(ctx: { supabase: any; userId: string }) {
  const { data, error } = await ctx.supabase.rpc("is_editor_or_admin", {
    _user_id: ctx.userId,
  });
  if (error) throw new Error(`role_check_failed: ${error.message}`);
  if (!data) throw new Error("forbidden");
}

function publicProxyUrl(path: string) {
  return `/api/public/studio-media/${path
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/")}`;
}

/**
 * Vista previa editorial firmada (1 h). El proxy público sólo sirve activos
 * `published`; los borradores gobernados (G8-M1 nacen `draft`) quedaban sin
 * miniatura en el CMS. Misma técnica ya aprobada en los paneles de medios
 * de empresas/destinos/zonas/productos: firma con la sesión del editor, por
 * lo que respeta RLS y no expone nada públicamente.
 */
async function signPreviewUrls(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  paths: string[],
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return out;
  try {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(unique, 3600);
    for (const row of (data ?? []) as Array<{ path?: string | null; signedUrl?: string | null }>) {
      if (row?.path && row?.signedUrl) out.set(row.path, row.signedUrl);
    }
  } catch {
    // Silencioso: sin firma, la tarjeta cae al proxy estable.
  }
  return out;
}

/**
 * Resuelve una portada temporal únicamente para una vista autenticada.
 * No escribe `events.cover_media_id`, no cambia el workflow del evento y
 * rechaza cualquier activo que no sea IA/conceptual/temporal/preview_only.
 */
export const resolveSafeEventCoverPreview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { eventId: string; mediaId: string }) => {
    if (!data?.eventId || !data?.mediaId) throw new Error("invalid_input");
    return data;
  })
  .handler(async ({ data, context }): Promise<PublicEventDetail> => {
    await assertEditorial(context);
    const [{ data: event, error: eventError }, { data: media, error: mediaError }] =
      await Promise.all([
        context.supabase
          .from("events")
          .select("id, slug, status")
          .eq("id", data.eventId)
          .is("deleted_at", null)
          .maybeSingle(),
        context.supabase
          .from("media_assets")
          .select("id, storage_bucket, storage_path, status, review_state, metadata")
          .eq("id", data.mediaId)
          .is("deleted_at", null)
          .maybeSingle(),
      ]);
    if (eventError) throw eventError;
    if (mediaError) throw mediaError;
    if (!event || event.status !== "published") throw new Error("event_not_available");
    if (!media || media.storage_bucket !== BUCKET) throw new Error("media_not_available");

    const metadata = (
      media.metadata && typeof media.metadata === "object" ? media.metadata : {}
    ) as {
      rights?: { nature?: unknown; ai_generated?: unknown; documentary?: unknown };
      lifecycle?: { temporary?: unknown; production_eligible?: unknown; usage?: unknown };
    };
    const rights = metadata.rights ?? {};
    const lifecycle = metadata.lifecycle ?? {};
    const safePreviewOnly =
      media.status === "draft" &&
      media.review_state !== "approved" &&
      rights.nature === "ai_generated" &&
      rights.ai_generated === true &&
      rights.documentary !== true &&
      lifecycle.temporary === true &&
      lifecycle.production_eligible === false &&
      lifecycle.usage === "preview_only";
    if (!safePreviewOnly) throw new Error("media_not_preview_only");

    const realEvent = await getEventBySlug({ data: { slug: String(event.slug) } });
    if (!realEvent || realEvent.id !== event.id) throw new Error("event_not_available");
    return realEvent;
  });

function sanitizeFilename(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || "imagen"
  );
}

/* ─────────────────────────────  Listar  ─────────────────────────────── */

interface ListInput {
  limit?: number;
  offset?: number;
  search?: string;
  /** G8-M1: aprobadas | pendientes | conceptuales | todas */
  filter?: "approved" | "pending" | "conceptual" | "all";
}

export const listStudioMediaLibrary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ListInput | undefined) => d ?? {})
  .handler(async ({ data, context }) => {
    await assertEditorial(context);
    const limit = Math.min(Math.max(data.limit ?? 60, 1), 200);
    const offset = Math.max(data.offset ?? 0, 0);
    const filter = data.filter ?? "all";
    let q = context.supabase
      .from("media_assets")
      .select(
        "id, storage_path, alt_text, alt_text_ai, alt_text_source, review_state, status, credit, metadata, original_checksum, title, width, height, mime_type, updated_at, media_asset_translations ( locale, alt_text, alt_text_ai, source, review_state )",
        { count: "exact" },
      )
      .eq("storage_bucket", BUCKET)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (data.search) q = q.ilike("alt_text", `%${data.search}%`);
    if (filter === "approved") q = q.eq("review_state", "approved");
    if (filter === "pending") q = q.neq("review_state", "approved");
    const { data: rows, count, error } = await q;
    if (error) throw error;
    const mapped = (rows ?? []).map(
      (r: {
        id: string;
        storage_path: string;
        alt_text: string | null;
        alt_text_ai: string | null;
        alt_text_source: string | null;
        review_state: string | null;
        status: string | null;
        credit: string | null;
        metadata: unknown;
        original_checksum: string | null;
        title: string | null;
        width: number | null;
        height: number | null;
        mime_type: string | null;
        media_asset_translations?: Array<{
          locale: string;
          alt_text: string | null;
          alt_text_ai: string | null;
          source: string | null;
          review_state: string | null;
        }> | null;
      }) => {
        const meta = (r.metadata && typeof r.metadata === "object" ? r.metadata : {}) as {
          rights?: Record<string, unknown>;
          focal?: { x?: number; y?: number };
        };
        const rights = meta.rights ?? {};
        const focal = meta.focal ?? {};
        const nature = (rights.nature as string | undefined) ?? null;
        return {
          id: r.id,
          storagePath: r.storage_path,
          url: publicProxyUrl(r.storage_path),
          alt: resolveMediaAlt(
            { ...r, translations: r.media_asset_translations ?? [] },
            { locale: "es", fallback: r.title ?? "" },
          ),
          credit: (rights.credit as string | null) ?? r.credit ?? null,
          author: (rights.author as string | null) ?? null,
          source: (rights.source as string | null) ?? null,
          license: (rights.license as string | null) ?? null,
          nature,
          aiGenerated: Boolean(rights.ai_generated),
          documentary: rights.documentary === true,
          conceptual: rights.documentary !== true,
          reviewState: r.review_state ?? "unreviewed",
          status: r.status ?? "draft",
          checksum: r.original_checksum,
          focalX: typeof focal.x === "number" ? focal.x : 0.5,
          focalY: typeof focal.y === "number" ? focal.y : 0.5,
          width: r.width,
          height: r.height,
          mime: r.mime_type,
        };
      },
    );
    const visible = filter === "conceptual" ? mapped.filter((r) => r.conceptual) : mapped;
    const signedByPath = await signPreviewUrls(
      context.supabase,
      visible.map((r) => r.storagePath),
    );
    return {
      rows: visible.map((r) => ({
        ...r,
        previewUrl: signedByPath.get(r.storagePath) ?? r.url,
      })),
      total: count ?? 0,
      limit,
      offset,
    };
  });

/* ────────────────────────  Firmar upload  ───────────────────────────── */

interface SignInput {
  filename: string;
  contentType?: string;
}

export const signStudioMediaUpload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: SignInput) => {
    if (!d?.filename) throw new Error("invalid_input");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertEditorial(context);
    const clean = sanitizeFilename(data.filename);
    const path = `${new Date().getFullYear()}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}-${clean}`;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const storage = context.supabase.storage as any;
    const { data: signed, error } = await storage.from(BUCKET).createSignedUploadUrl(path);
    if (error) throw error;
    return {
      path: signed.path as string,
      token: signed.token as string,
      bucket: BUCKET,
    };
  });

/* ────────────────  Registrar en media_assets  ───────────────────────── */

interface RegisterInput {
  storagePath: string;
  mime?: string | null;
  sizeBytes?: number | null;
  width?: number | null;
  height?: number | null;
  rights: MediaRightsInput;
}

interface ServerUploadInput {
  filename: string;
  mime: string;
  sizeBytes: number;
  bytesBase64: string;
  width?: number | null;
  height?: number | null;
  rights: MediaRightsInput;
  /** Upload declaration scoped to an existing place; other Studio uploads stay drafts. */
  placeId?: string;
}

const MAX_SERVER_UPLOAD_BYTES = 8 * 1024 * 1024;
const ACCEPTED_SERVER_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

async function insertMediaAsset(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  context: { supabase: any; userId: string },
  data: RegisterInput,
  bytes: ArrayBuffer,
  placeId?: string,
) {
  const checksum = await sha256Hex(bytes);
  const metadata = buildRightsMetadata(data.rights);
  const accredited = Boolean(placeId) && data.rights.nature === "documentary";
  const reviewedAt = new Date().toISOString();
  const uploadMetadata = placeId
    ? {
        ...metadata,
        upload_declaration: {
          actor: context.userId,
          at: reviewedAt,
          place_id: placeId,
          policy: "place-editor-rights-2026-12-09",
        },
      }
    : metadata;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = context.supabase as any;
  const { data: asset, error } = await db
    .from("media_assets")
    .insert({
      kind: "image",
      storage_bucket: BUCKET,
      storage_path: data.storagePath,
      alt_text: data.rights.alt.trim(),
      alt_text_source: "human",
      credit: data.rights.credit?.trim() || data.rights.author?.trim() || null,
      title: data.rights.place?.trim() || null,
      mime_type: data.mime ?? null,
      size_bytes: data.sizeBytes ?? bytes.byteLength,
      width: data.width ?? null,
      height: data.height ?? null,
      original_bucket: BUCKET,
      original_path: data.storagePath,
      original_bytes: bytes.byteLength,
      original_mime: data.mime ?? null,
      original_checksum: checksum,
      metadata: uploadMetadata,
      status: accredited ? "published" : "draft",
      review_state: accredited ? "approved" : "unreviewed",
      ...(accredited ? { reviewed_by: context.userId, reviewed_at: reviewedAt } : {}),
      created_by: context.userId,
      updated_by: context.userId,
    })
    .select("id, storage_path, alt_text, credit, review_state, status, original_checksum")
    .single();
  if (error) throw error;
  if (placeId) {
    const { error: auditError } = await db.from("content_audit_log").insert({
      entity_kind: "media_asset",
      entity_id: asset.id,
      action: accredited ? "place_editor_rights_publish" : "place_upload_draft",
      to_status: accredited ? "published" : "draft",
      actor_user_id: context.userId,
      metadata: { place_id: placeId, checksum, ownership: data.rights.ownership ?? null },
    });
    // The asset is retained if the audit sink is unavailable; never delete its original.
    if (auditError)
      throw new Error(
        "No se pudo registrar la declaración de la foto. El archivo se conserva en la Biblioteca.",
      );
  }
  return {
    id: asset.id as string,
    url: publicProxyUrl(asset.storage_path as string),
    alt: asset.alt_text as string | null,
    credit: asset.credit as string | null,
    nature: data.rights.nature,
    reviewState: asset.review_state as string,
    status: asset.status as string,
    checksum: asset.original_checksum as string | null,
    focalX: metadata.focal.x,
    focalY: metadata.focal.y,
  };
}

/**
 * G8-M1 · Registro seguro.
 *  - Siempre crea un `media_asset` NUEVO (nunca sobrescribe).
 *  - Calcula el SHA-256 en el servidor a partir del objeto ya almacenado.
 *  - Nace `status=draft` + `review_state=unreviewed`: excluido de superficies
 *    públicas hasta aprobación gobernada.
 */
export const registerStudioMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: RegisterInput) => {
    if (!d?.storagePath) throw new Error("invalid_input");
    const invalid = validateMediaRights(d.rights);
    if (invalid) throw new Error(invalid);
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertEditorial(context);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const storage = context.supabase.storage as any;
    const { data: blob, error: dlErr } = await storage.from(BUCKET).download(data.storagePath);
    if (dlErr) throw dlErr;
    const bytes: ArrayBuffer = await blob.arrayBuffer();
    return insertMediaAsset(context, data, bytes);
  });

/**
 * Fallback del mismo flujo gobernado para navegadores donde el PUT firmado
 * directo al bucket es bloqueado por red/CORS. Los bytes viajan al server-fn,
 * se conservan sin recorte ni recompresión y mantienen permisos y auditoría.
 */
export const uploadStudioMediaViaServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ServerUploadInput) => {
    if (!d?.filename || !d?.bytesBase64 || !d?.mime) throw new Error("invalid_input");
    if (!ACCEPTED_SERVER_MIME.has(d.mime)) throw new Error("invalid_mime");
    if (
      !Number.isFinite(d.sizeBytes) ||
      d.sizeBytes <= 0 ||
      d.sizeBytes > MAX_SERVER_UPLOAD_BYTES
    ) {
      throw new Error("server_upload_too_large");
    }
    if (d.placeId !== undefined) z.string().uuid().parse(d.placeId);
    const invalid =
      d.placeId === undefined ? validateMediaRights(d.rights) : validateUploadRights(d.rights);
    if (invalid) throw new Error(invalid);
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertEditorial(context);
    if (data.placeId) {
      const { data: place, error } = await context.supabase
        .from("points_of_interest")
        .select("id")
        .eq("id", data.placeId)
        .is("deleted_at", null)
        .single();
      if (error || !place) throw new Error("El lugar ya no está disponible para subir fotos.");
    }
    const decoded = Uint8Array.from(Buffer.from(data.bytesBase64, "base64"));
    if (decoded.byteLength !== data.sizeBytes) throw new Error("upload_size_mismatch");
    const bytes = decoded.buffer;
    const clean = sanitizeFilename(data.filename);
    const path = `${new Date().getFullYear()}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}-${clean}`;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const storage = context.supabase.storage as any;
    const { error: uploadError } = await storage.from(BUCKET).upload(path, bytes, {
      contentType: data.mime,
      upsert: false,
    });
    if (uploadError) throw uploadError;
    try {
      let storedBytes: ArrayBuffer = bytes;
      if (data.placeId) {
        const { data: original, error } = await storage.from(BUCKET).download(path);
        if (error || !original || original.size !== decoded.byteLength)
          throw new Error("No se pudo comprobar la foto subida.");
        storedBytes = await original.arrayBuffer();
      }
      return await insertMediaAsset(
        context,
        {
          storagePath: path,
          mime: data.mime,
          sizeBytes: decoded.byteLength,
          width: data.width ?? null,
          height: data.height ?? null,
          rights: data.rights,
        },
        storedBytes,
        data.placeId,
      );
    } catch (error) {
      // Only remove an unregistered failed upload, never an immutable registered original.
      const { data: registered } = await context.supabase
        .from("media_assets")
        .select("id")
        .eq("storage_bucket", BUCKET)
        .eq("storage_path", path)
        .maybeSingle();
      if (!registered) await storage.from(BUCKET).remove([path]);
      throw error;
    }
  });

/* ───────────────  Aprobar para uso público (gobernado)  ─────────────── */

interface ApproveInput {
  mediaId: string;
}

export const approveStudioMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ApproveInput) => {
    if (!d?.mediaId) throw new Error("invalid_input");
    return d;
  })
  .handler(async ({ data, context }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = context.supabase as any;
    const [{ data: isAdmin }, { data: isSuper }] = await Promise.all([
      db.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
      db.rpc("has_role", { _user_id: context.userId, _role: "super_admin" }),
    ]);
    if (!isAdmin && !isSuper) throw new Error("forbidden_requires_admin");

    const { data: asset, error: readErr } = await db
      .from("media_assets")
      .select("id, alt_text, credit, metadata, original_checksum, created_by, storage_path")
      .eq("id", data.mediaId)
      .eq("storage_bucket", BUCKET)
      .is("deleted_at", null)
      .single();
    if (readErr) throw readErr;

    // Separación de funciones: quien sube no autoaprueba salvo super_admin.
    if (asset.created_by === context.userId && !isSuper) {
      throw new Error("self_approval_not_allowed");
    }

    const meta = (asset.metadata && typeof asset.metadata === "object" ? asset.metadata : {}) as {
      rights?: Record<string, unknown>;
    };
    const rights = meta.rights ?? {};
    if (!asset.alt_text || String(asset.alt_text).trim().length < 3)
      throw new Error("alt_required");
    if (!rights.rights_confirmed) throw new Error("rights_confirmation_required");
    if (!rights.nature) throw new Error("nature_required");
    if (rights.documentary === true && rights.ai_generated === true) {
      throw new Error("ai_cannot_be_documentary");
    }
    if (rights.documentary === true && !rights.source)
      throw new Error("documentary_requires_source");
    if (!asset.original_checksum) throw new Error("checksum_missing");

    const reviewedAt = new Date().toISOString();
    const { error: upErr } = await db
      .from("media_assets")
      .update({
        review_state: "approved",
        status: "published",
        reviewed_by: context.userId,
        reviewed_at: reviewedAt,
        updated_by: context.userId,
        metadata: {
          ...meta,
          governance: {
            approved_by: context.userId,
            approved_at: reviewedAt,
            authority: "G8-M1 · Safe Media Replacement MVP v1.0",
          },
        },
      })
      .eq("id", data.mediaId);
    if (upErr) throw upErr;

    return {
      id: data.mediaId,
      reviewState: "approved",
      status: "published",
      reviewedAt,
      url: publicProxyUrl(asset.storage_path as string),
    };
  });

/* ─────────────  Importar URL externa a la Biblioteca  ───────────────── */

interface ImportUrlInput {
  url: string;
  alt?: string | null;
}

export const importUrlToStudioMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ImportUrlInput) => {
    if (!d?.url) throw new Error("invalid_input");
    if (!/^https?:\/\//i.test(d.url) && !/^data:image\//i.test(d.url)) {
      throw new Error("only_http_or_data_urls");
    }
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertEditorial(context);

    let mime = "image/jpeg";
    let buf: Uint8Array;
    let baseName = "importada";
    if (/^data:image\//i.test(data.url)) {
      const match = data.url.match(/^data:([^;,]+)(;base64)?,(.*)$/);
      if (!match) throw new Error("invalid_data_uri");
      mime = match[1] || "image/jpeg";
      const isB64 = !!match[2];
      const payload = match[3];
      if (isB64) {
        const bin = atob(payload);
        buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      } else {
        buf = new TextEncoder().encode(decodeURIComponent(payload));
      }
    } else {
      const { safeFetch } = await import("@/lib/security/safe-fetch");
      const resp = await safeFetch(data.url);
      if (!resp.ok) throw new Error(`download_failed_${resp.status}`);
      mime = resp.headers.get("content-type")?.split(";")[0]?.trim() || "image/jpeg";
      if (!mime.startsWith("image/")) throw new Error("not_an_image");
      buf = new Uint8Array(await resp.arrayBuffer());
      try {
        const u = new URL(data.url);
        const last = u.pathname.split("/").filter(Boolean).pop();
        if (last) baseName = last;
      } catch {
        /* ignore */
      }
    }
    if (buf.byteLength > 12 * 1024 * 1024) throw new Error("file_too_large");

    const ext =
      mime === "image/png"
        ? "png"
        : mime === "image/webp"
          ? "webp"
          : mime === "image/gif"
            ? "gif"
            : mime === "image/svg+xml"
              ? "svg"
              : "jpg";
    const clean = sanitizeFilename(baseName.replace(/\.[a-z0-9]+$/i, "")) + "." + ext;
    const path = `${new Date().getFullYear()}/imported-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}-${clean}`;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const storage = context.supabase.storage as any;
    const { error: upErr } = await storage
      .from(BUCKET)
      .upload(path, buf, { contentType: mime, upsert: false });
    if (upErr) throw upErr;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = context.supabase as any;
    const { data: asset, error } = await db
      .from("media_assets")
      .insert({
        kind: "image",
        storage_bucket: BUCKET,
        storage_path: path,
        alt_text: data.alt ?? null,
        mime_type: mime,
        size_bytes: buf.byteLength,
        status: "published",
        created_by: context.userId,
        updated_by: context.userId,
      })
      .select("id, storage_path")
      .single();
    if (error) throw error;

    return {
      id: asset.id as string,
      url: publicProxyUrl(asset.storage_path as string),
    };
  });

/* ──────────────  Resolver un activo por id (previsualización CMS)  ────────── */

/**
 * Devuelve la URL estable y el ALT de un `media_asset` del bucket
 * `studio-media`. Sólo lectura y sólo para roles editoriales: permite que
 * los editores del CMS vean la miniatura de la portada seleccionada sin
 * copiar identificadores a mano.
 */
export const getStudioMediaAssetById = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { mediaId: string }) => {
    if (!d?.mediaId) throw new Error("invalid_input");
    return d;
  })
  .handler(async ({ data, context }) => {
    await assertEditorial(context);
    const { data: row, error } = await context.supabase
      .from("media_assets")
      .select("id, storage_path, storage_bucket, alt_text, title, review_state")
      .eq("id", data.mediaId)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw error;
    if (!row || row.storage_bucket !== BUCKET) return null;
    const stableUrl = publicProxyUrl(row.storage_path as string);
    const signed = await signPreviewUrls(context.supabase, [row.storage_path as string]);
    return {
      id: row.id as string,
      url: stableUrl,
      previewUrl: signed.get(row.storage_path as string) ?? stableUrl,
      alt: (row.alt_text as string | null) ?? (row.title as string | null) ?? null,
      reviewState: (row.review_state as string | null) ?? "unreviewed",
    };
  });
