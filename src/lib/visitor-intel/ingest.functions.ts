/**
 * CV8.1 · Journey Event Ingestion — Server Functions v1.0.
 *
 * Único canal autorizado para escribir en `visitor_intel.events`. Consume
 * exclusivamente los contratos v1.0.0 de CV8.0 (`VisitorEventSchema`).
 * Cumple:
 *  - Founder Signal Quality Principle (Regla de Eventos + Regla de Evolución).
 *  - Founder Visitor Intelligence Principle (sólo transiciones canónicas).
 *  - Founder Progressive Trust Principle (segregación por trust_level).
 *
 * IMPORTANTE (tanstack-server-functions / server-side-modern):
 *  - `client.server` se importa DENTRO del handler (module-graph safe).
 *  - `process.env` se lee dentro del handler.
 */
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { consumeDurableRate, INGEST_RATE_CAPABILITY } from "./rate-limit.server";

import {
  VISITOR_EVENT_SCHEMA_VERSION,
  VisitorEventSchema,
  isCanonicalTransition,
  attributeAuthenticatedEvent,
  type VisitorEvent,
} from "./events";

export interface IngestResult {
  accepted: boolean;
  reason?:
    | "invalid_schema"
    | "non_canonical_transition"
    | "decision_channel_required"
    | "trust_mismatch"
    | "duplicate"
    | "rate_limited"
    | "insert_failed";
  event_id?: string;
  /** Sólo presente cuando `reason === "rate_limited"`. */
  retry_after_seconds?: number;
}

export function validateIngestEvent(event: VisitorEvent): IngestResult | null {
  if (event.schema_version !== VISITOR_EVENT_SCHEMA_VERSION) {
    return { accepted: false, reason: "invalid_schema" };
  }
  // CV8.9 decisions are operational mutations. They must only pass through
  // the role-aware, state-aware functions introduced by CV8.9.2.
  if (event.kind === "recommendation.lifecycle" && event.subtype === "decision") {
    return { accepted: false, reason: "decision_channel_required" };
  }
  if (event.kind === "journey.transition" && !isCanonicalTransition(event.transition.id)) {
    return { accepted: false, reason: "non_canonical_transition" };
  }
  return null;
}

function toRow(event: VisitorEvent) {
  return {
    event_id: event.event_id,
    occurred_at: event.occurred_at,
    schema_version: event.schema_version,
    kind: event.kind,
    subject_id: event.subject.subject_id,
    trust_level: event.subject.trust_level,
    is_authenticated: event.subject.is_authenticated,
    locale: event.subject.locale ?? null,
    destination_id: event.context.destination_id ?? null,
    surface: event.context.surface,
    route: event.context.route,
    travel_stage: event.context.travel_stage ?? null,
    live_day_phase: event.context.live_day_phase ?? null,
    // Store the full typed body so future consumers can reconstruct the event.
    payload: event,
    // `retention_bucket` is derived by BEFORE INSERT trigger; sent as placeholder.
    retention_bucket: "R_30D",
  };
}

/**
 * Ingest an authenticated visitor event.
 *
 * `trust_level` and `is_authenticated` in the payload must be consistent with
 * an authenticated context (N1..N4). Anon events must use the public fn.
 */
export const ingestVisitorEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { event: unknown }) => ({
    event: VisitorEventSchema.parse(data.event),
  }))
  .handler(async ({ data, context }): Promise<IngestResult> => {
    const event = attributeAuthenticatedEvent(data.event, context.userId);

    if (!data.event.subject.is_authenticated || event.subject.trust_level === "N0_anonymous") {
      return { accepted: false, reason: "trust_mismatch" };
    }
    const canonicalError = validateIngestEvent(event);
    if (canonicalError) return canonicalError;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // R1-E-R3 · rate limit DURABLE por sujeto seudónimo (fail-closed).
    const rate = await consumeDurableRate(supabaseAdmin, {
      subjectId: event.subject.subject_id,
      capability: INGEST_RATE_CAPABILITY,
    });
    if (!rate.allowed) {
      return {
        accepted: false,
        reason: "rate_limited",
        retry_after_seconds: rate.retryAfterSeconds,
      };
    }
    // Generated types only cover the `public` schema; `visitor_intel` is
    // an isolated append-only domain (see CV8.1 migration). Cast is safe.
    // `visitor_intel` no está expuesto en la Data API: la escritura pasa por
    // la función interna `public.visitor_intel_ingest_event` (service_role).
    const { error } = await (
      supabaseAdmin as unknown as {
        rpc: (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<{ error: { code?: string; message: string } | null }>;
      }
    ).rpc("visitor_intel_ingest_event", { p_row: toRow(event) });

    if (error) {
      // Idempotent duplicate → treat as accepted-no-op; anything else as failure.
      if (error.code === "23505") {
        return { accepted: true, reason: "duplicate", event_id: event.event_id };
      }
      console.error("[visitor_intel.ingest] insert failed", error);
      return { accepted: false, reason: "insert_failed" };
    }
    return { accepted: true, event_id: event.event_id };
  });

/**
 * Ingest a strictly anonymous visitor event (N0 only).
 *
 * PUBLIC endpoint. Guards:
 *  - `trust_level` must be `N0_anonymous` and `is_authenticated=false`.
 *  - Kind must be one of the 4 canonical kinds (enforced by Zod).
 *  - Idempotency by `event_id` (client-generated UUID).
 *
 * Rate limiting per subject_id + IP is delegated to the platform edge layer
 * (out of scope of CV8.1). Sub-ola CV8.2 will add server-side throttling.
 */
export const ingestAnonymousVisitorEvent = createServerFn({ method: "POST" })
  .inputValidator((data: { event: unknown }) => ({
    event: VisitorEventSchema.parse(data.event),
  }))
  .handler(async ({ data }): Promise<IngestResult> => {
    const { event } = data;

    if (event.subject.is_authenticated || event.subject.trust_level !== "N0_anonymous") {
      return { accepted: false, reason: "trust_mismatch" };
    }
    const canonicalError = validateIngestEvent(event);
    if (canonicalError) return canonicalError;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // R1-E-R3 · rate limit DURABLE por sujeto seudónimo (fail-closed).
    const rate = await consumeDurableRate(supabaseAdmin, {
      subjectId: event.subject.subject_id,
      capability: INGEST_RATE_CAPABILITY,
    });
    if (!rate.allowed) {
      return {
        accepted: false,
        reason: "rate_limited",
        retry_after_seconds: rate.retryAfterSeconds,
      };
    }
    // `visitor_intel` no está expuesto en la Data API: la escritura pasa por
    // la función interna `public.visitor_intel_ingest_event` (service_role).
    const { error } = await (
      supabaseAdmin as unknown as {
        rpc: (
          fn: string,
          args: Record<string, unknown>,
        ) => Promise<{ error: { code?: string; message: string } | null }>;
      }
    ).rpc("visitor_intel_ingest_event", { p_row: toRow(event) });

    if (error) {
      if (error.code === "23505") {
        return { accepted: true, reason: "duplicate", event_id: event.event_id };
      }
      console.error("[visitor_intel.ingest.anon] insert failed", error);
      return { accepted: false, reason: "insert_failed" };
    }
    return { accepted: true, event_id: event.event_id };
  });
