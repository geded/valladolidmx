/**
 * G8-Q2B · Editor de Lugares y Atractivos del CMS.
 *
 * Agrupa el formulario por secciones (identidad y territorio, ubicación,
 * contenido, visita, contacto, medios y relaciones). Presentación pura:
 * toda validación y autorización efectiva ocurre en las server functions
 * de `places-cms.functions.ts`.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles } from "lucide-react";
import { toast } from "@/lib/toast";
import { AluxAutofillDialog } from "@/components/cms/AluxAutofillDialog";
import { QuickCreateZoneDialog } from "@/components/cms/QuickCreateZoneDialog";
import { StatusBadge } from "@/components/cms/EntityListView";
import { localDraftKey, sameDraftValues } from "@/lib/cms/local-draft";
import { useLocalFormDraft } from "@/lib/cms/use-local-form-draft";
import { meridaDateTime } from "@/lib/time/merida";
import {
  EMPTY_NEW_PLACE,
  placeToForm,
  sanitizeNewPlaceDraft,
  sanitizePlaceFormDraft,
  type NewPlaceState,
  type PlaceFormState,
} from "@/components/cms/places/place-form-draft";
import {
  checkPlaceDuplicates,
  createPlaceCms,
  getPlaceCms,
  listPlaceFormOptions,
  setPlaceCategoriesCms,
  setPlaceLocation,
  setPlaceType,
  transitionPlaceStatus,
  updatePlaceCms,
} from "@/lib/places/places-cms.functions";
import {
  PLACE_ADMISSION_KINDS,
  PLACE_ATTRACTION_FAMILIES,
  PLACE_ATTRACTION_FAMILY_LABELS,
} from "@/lib/places/place-taxonomy";
import {
  ZONE_DESTINATION_MISMATCH,
  ZONE_DESTINATION_MISMATCH_MESSAGE,
  reconcileZoneForDestination,
  zonesForDestination as selectableZonesForDestination,
  type TerritorialZone,
} from "@/lib/places/place-territory";
import { placeDetailsPatchSchema } from "@/lib/places/places-cms-contracts";
import type { ContentStatus } from "@/lib/cms/workflow";
import { getEditorialStatusGuidance } from "@/lib/cms/editorial-language";
import { SeoLandingAction } from "@/components/cms/SeoLandingAction";
import { LocationPickerMap } from "@/components/maps/LocationPickerMap";
import { geocodeAddress } from "@/lib/maps/maps.functions";

import {
  PlaceField,
  PlaceSection,
  buttonClass,
  inputClass,
  primaryButtonClass,
  textareaClass,
} from "./PlaceSection";
import { PlaceHoursPanel, type HoursRow } from "./PlaceHoursPanel";
import { PlaceMediaPanel, type PlaceMediaAsset, type PlaceMediaRow } from "./PlaceMediaPanel";
import { PlacePresentationPanel } from "./PlacePresentationPanel";
import {
  PlaceRelationsPanel,
  type AuthorityRelation,
  type EventRelation,
  type ProductRelation,
} from "./PlaceRelationsPanel";
import { friendlyError } from "@/lib/ui/friendly-error";

const NEXT_ACTIONS: Record<ContentStatus, { to: ContentStatus; label: string }[]> = {
  draft: [{ to: "in_review", label: "Enviar a revisión" }],
  in_review: [
    { to: "approved", label: "Aprobar" },
    { to: "draft", label: "Devolver a borrador" },
  ],
  approved: [
    { to: "published", label: "Publicar" },
    { to: "draft", label: "Devolver a borrador" },
  ],
  published: [{ to: "archived", label: "Archivar" }],
  archived: [{ to: "draft", label: "Restaurar a borrador" }],
};

type Values = Record<string, string>;

/** Traduce los códigos de error del servidor a lenguaje del editor. */
function describePlaceError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : "";
  if (message.includes(ZONE_DESTINATION_MISMATCH)) return ZONE_DESTINATION_MISMATCH_MESSAGE;
  if (message === "conflict_stale_record")
    return "Otra persona editó este lugar mientras trabajabas. Recarga para ver la versión más reciente.";
  return message || fallback;
}

/* Campos de texto: `PLACE_TEXT_FIELDS` en `place-form-draft.ts`. */

/** Campos que Alux puede proponer al completar la ficha. */
const AUTOFILL_FIELDS = [
  { name: "official_name", label: "Nombre oficial" },
  { name: "short_description", label: "Descripción corta" },
  { name: "description", label: "Descripción larga" },
  { name: "directions", label: "Cómo llegar" },
  { name: "address_line", label: "Dirección" },
  { name: "best_time_to_visit", label: "Mejor momento para visitar" },
  { name: "contact_phone", label: "Teléfono" },
  { name: "contact_website", label: "Sitio web" },
  { name: "google_place_id", label: "Ficha de Google Maps" },
];

interface Props {
  placeId?: string;
}

export function PlaceEditor({ placeId }: Props) {
  const navigate = useNavigate();
  const isEdit = Boolean(placeId);

  const optionsFn = useServerFn(listPlaceFormOptions);
  const detailFn = useServerFn(getPlaceCms);
  const createFn = useServerFn(createPlaceCms);
  const updateFn = useServerFn(updatePlaceCms);
  const locationFn = useServerFn(setPlaceLocation);
  const typeFn = useServerFn(setPlaceType);
  const categoriesFn = useServerFn(setPlaceCategoriesCms);
  const transitionFn = useServerFn(transitionPlaceStatus);
  const duplicatesFn = useServerFn(checkPlaceDuplicates);

  const options = useQuery({
    queryKey: ["cms", "places", "options"],
    queryFn: () => optionsFn(),
  });

  const detail = useQuery({
    queryKey: ["cms", "places", "detail", placeId],
    queryFn: () => detailFn({ data: { placeId: placeId! } }),
    enabled: isEdit,
  });

  type NamedRow = { id: string; name: string };
  const opts = (options.data ?? {}) as {
    destinations?: NamedRow[];
    zones?: TerritorialZone[];
    placeTypes?: NamedRow[];
    categories?: NamedRow[];
    authorityKinds?: NamedRow[];
  };
  const det = (detail.data ?? {}) as {
    place?: Record<string, unknown>;
    categoryIds?: string[];
    hours?: unknown[];
    media?: unknown[];
    assets?: unknown[];
    products?: unknown[];
    events?: unknown[];
    authorities?: unknown[];
  };

  /* ── Alta ─────────────────────────────────────────────────────────── */
  const [newPlace, setNewPlace] = useState<NewPlaceState>(EMPTY_NEW_PLACE);

  const [zoneDialogOpen, setZoneDialogOpen] = useState(false);
  /** Addendum Q2B: zonas activas del destino elegido en el alta. */
  const newPlaceZones = useMemo(
    () => selectableZonesForDestination(opts.zones ?? [], newPlace.destination_id),
    [opts.zones, newPlace.destination_id],
  );

  /** Al cambiar de destino, cualquier zona incompatible se limpia. */
  const selectNewDestination = (destinationId: string) =>
    setNewPlace((prev) => ({
      ...prev,
      destination_id: destinationId,
      destination_zone_id: reconcileZoneForDestination(
        opts.zones ?? [],
        destinationId,
        prev.destination_zone_id,
      ),
    }));
  const [duplicates, setDuplicates] = useState<Array<{ place_name: string; slug: string }>>([]);

  useEffect(() => {
    if (isEdit || newPlace.name.trim().length < 3) {
      setDuplicates([]);
      return;
    }
    const handle = setTimeout(() => {
      void duplicatesFn({ data: { name: newPlace.name } })
        .then((res) => setDuplicates(res.warnings as Array<{ place_name: string; slug: string }>))
        .catch(() => setDuplicates([]));
    }, 400);
    return () => clearTimeout(handle);
  }, [duplicatesFn, isEdit, newPlace.name]);

  const create = useMutation({
    mutationFn: () =>
      createFn({
        data: {
          name: newPlace.name.trim(),
          slug: newPlace.slug.trim(),
          destination_id: newPlace.destination_id,
          destination_zone_id: newPlace.destination_zone_id || null,
          place_type_id: newPlace.place_type_id,
          description: newPlace.description.trim() || undefined,
        },
      }),
    onSuccess: (res) => {
      toast.success("Lugar creado como borrador. No se publica automáticamente.");
      newDraft.clear();
      navigate({ to: `/cms/lugares/${res.id}/editar` as never });
    },
    onError: (e) => toast.error(describePlaceError(e, "No se pudo crear el lugar.")),
  });

  /* ── Edición ──────────────────────────────────────────────────────── */
  const place = det.place as Record<string, unknown> | undefined;
  const [values, setValues] = useState<Values>({});
  const [zoneId, setZoneId] = useState("");
  const [admission, setAdmission] = useState("");
  const [attractionFamily, setAttractionFamily] = useState("");
  const [priceFrom, setPriceFrom] = useState("");
  const [priceTo, setPriceTo] = useState("");
  const [duration, setDuration] = useState("");
  const [highlights, setHighlights] = useState("");
  const [amenities, setAmenities] = useState("");
  const [accessibility, setAccessibility] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [fieldError, setFieldError] = useState<string | null>(null);
  /* Búsqueda de dirección en Google (gateway) para capturar coordenadas. */
  const geocodeFn = useServerFn(geocodeAddress);
  const [placeSearch, setPlaceSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const mapLat = Number(latitude);
  const mapLng = Number(longitude);
  const searchOnGoogle = async () => {
    const query = placeSearch.trim();
    if (query.length < 3) {
      toast.error("Escribe al menos 3 caracteres para buscar.");
      return;
    }
    setSearching(true);
    try {
      const res = await geocodeFn({ data: { address: query } });
      if (!res.ok || res.lat == null || res.lng == null) {
        toast.error("No encontramos ese lugar en Google. Ajusta la búsqueda o mueve el pin.");
        return;
      }
      setLatitude(String(res.lat));
      setLongitude(String(res.lng));
      if (res.formatted && !values.address_line) set("address_line")(res.formatted);
      toast.success("Coordenadas capturadas. Ajusta el pin si es necesario y guarda.");
    } catch {
      toast.error("No pudimos consultar Google en este momento.");
    } finally {
      setSearching(false);
    }
  };
  const useMyLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Tu navegador no soporta geolocalización.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(String(pos.coords.latitude));
        setLongitude(String(pos.coords.longitude));
        toast.success("Ubicación capturada. Ajusta el pin si es necesario y guarda.");
      },
      (err) => toast.error(friendlyError(err, "No pudimos leer tu ubicación.")),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  /* ── Respaldo local (si el editor sale a copiar un dato y vuelve) ── */
  const editSnapshot = useMemo<PlaceFormState>(
    () => ({
      values,
      zoneId,
      admission,
      attractionFamily,
      priceFrom,
      priceTo,
      duration,
      highlights,
      amenities,
      accessibility,
      latitude,
      longitude,
      categoryIds,
    }),
    [
      values,
      zoneId,
      admission,
      attractionFamily,
      priceFrom,
      priceTo,
      duration,
      highlights,
      amenities,
      accessibility,
      latitude,
      longitude,
      categoryIds,
    ],
  );
  const savedForm = useMemo(
    () => (place ? placeToForm(place, det.categoryIds) : null),
    [place, det.categoryIds],
  );
  const editDraft = useLocalFormDraft<PlaceFormState>({
    key: isEdit ? localDraftKey("places", placeId) : null,
    value: editSnapshot,
    isDirty: (v) => (savedForm ? !sameDraftValues(v, savedForm) : false),
    sanitize: sanitizePlaceFormDraft,
  });
  const newDraft = useLocalFormDraft<NewPlaceState>({
    key: isEdit ? null : localDraftKey("places", null),
    value: newPlace,
    isDirty: (v) => !sameDraftValues(v, EMPTY_NEW_PLACE),
    sanitize: sanitizeNewPlaceDraft,
  });
  const takeNewDraft = newDraft.take;
  useEffect(() => {
    if (isEdit) return;
    const draft = takeNewDraft(EMPTY_NEW_PLACE);
    if (draft) setNewPlace(draft);
  }, [isEdit, takeNewDraft]);

  const applyForm = (form: PlaceFormState) => {
    setValues(form.values);
    setZoneId(form.zoneId);
    setAdmission(form.admission);
    setAttractionFamily(form.attractionFamily);
    setPriceFrom(form.priceFrom);
    setPriceTo(form.priceTo);
    setDuration(form.duration);
    setHighlights(form.highlights);
    setAmenities(form.amenities);
    setAccessibility(form.accessibility);
    setLatitude(form.latitude);
    setLongitude(form.longitude);
    setCategoryIds(form.categoryIds);
  };
  const discardEditDraft = () => {
    editDraft.clear();
    if (savedForm) applyForm(savedForm);
  };
  const discardNewDraft = () => {
    newDraft.clear();
    setNewPlace(EMPTY_NEW_PLACE);
  };

  /** Última versión del lugar ya volcada al formulario. */
  const hydratedRef = useRef<string | null>(null);
  const [autofillOpen, setAutofillOpen] = useState(false);

  useEffect(() => {
    if (!place) return;
    /* Sólo se recarga el formulario cuando cambia la versión persistida del
       lugar. Un refresco en segundo plano (guardar medios, horarios…) ya no
       descarta los cambios que el editor todavía no ha guardado, como la
       subzona recién elegida. */
    const stamp = `${String(place.id ?? "")}:${String(place.updated_at ?? "")}`;
    if (hydratedRef.current === stamp) return;
    hydratedRef.current = stamp;
    const saved = placeToForm(place, det.categoryIds);
    /* Lo escrito en este equipo y aún sin guardar tiene prioridad. */
    applyForm(editDraft.take(saved) ?? saved);
  }, [place, det.categoryIds]);

  /**
   * Addendum Q2B: la lista de zonas depende SIEMPRE del destino del lugar.
   * El destino no es editable después del alta, así que aquí sólo se filtra.
   */
  const editZones = useMemo(
    () =>
      selectableZonesForDestination(
        opts.zones ?? [],
        (place?.destination_id as string | undefined) ?? "",
      ),
    [opts.zones, place?.destination_id],
  );

  // Si la zona guardada dejó de pertenecer al destino (o fue archivada), se
  // limpia en el formulario para no reenviar una relación incompatible.
  useEffect(() => {
    if (!place) return;
    setZoneId((current) =>
      reconcileZoneForDestination(
        opts.zones ?? [],
        (place.destination_id as string | undefined) ?? "",
        current,
      ),
    );
  }, [opts.zones, place]);

  const buildPatch = () => {
    const text = (key: string) => {
      const raw = (values[key] ?? "").trim();
      return raw === "" ? null : raw;
    };
    const list = (raw: string) =>
      raw
        .split(/[\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    return {
      destination_zone_id: zoneId || null,
      official_name: text("official_name"),
      short_description: text("short_description"),
      description: text("description"),
      directions: text("directions"),
      address_line: text("address_line"),
      google_place_id: text("google_place_id"),
      best_time_to_visit: text("best_time_to_visit"),
      entry_fee_notes: text("entry_fee_notes"),
      contact_phone: text("contact_phone"),
      contact_whatsapp: text("contact_whatsapp"),
      contact_email: text("contact_email"),
      contact_website: text("contact_website"),
      price_currency: (values.price_currency || "MXN").trim().toUpperCase(),
      admission_kind: admission ? (admission as (typeof PLACE_ADMISSION_KINDS)[number]) : null,
      attraction_family: attractionFamily
        ? (attractionFamily as (typeof PLACE_ATTRACTION_FAMILIES)[number])
        : null,
      price_from: priceFrom === "" ? null : Number(priceFrom),
      price_to: priceTo === "" ? null : Number(priceTo),
      visit_duration_minutes: duration === "" ? null : Number(duration),
      highlights: list(highlights),
      amenities: list(amenities),
      accessibility: Object.fromEntries(
        list(accessibility).map((line) => {
          const [key, ...rest] = line.split(":");
          const label = (key ?? "").trim();
          const value = rest.join(":").trim();
          return [label, value.length ? value : true];
        }),
      ) as Record<string, unknown>,
    };
  };

  const save = useMutation({
    mutationFn: async () => {
      const parsed = placeDetailsPatchSchema.safeParse(buildPatch());
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Datos inválidos.");
      const result = await updateFn({
        data: {
          place_id: placeId!,
          expected_updated_at: String(place?.updated_at ?? ""),
          patch: parsed.data,
        },
      });
      /* Las coordenadas viven fuera del patch de detalles: si el editor movió
         el pin, se persisten en la misma acción de "Guardar cambios" para no
         perder la ubicación marcada en el mapa. */
      const lat = Number(latitude);
      const lng = Number(longitude);
      const changed =
        latitude !== "" &&
        longitude !== "" &&
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        (Number(place?.latitude ?? NaN) !== lat || Number(place?.longitude ?? NaN) !== lng);
      if (changed) {
        await locationFn({ data: { place_id: placeId!, latitude: lat, longitude: lng } });
      }
      return result;
    },

    onSuccess: async () => {
      setFieldError(null);
      toast.success("Cambios guardados.");
      editDraft.clear();
      await detail.refetch();
    },
    onError: (e) => {
      const message = describePlaceError(e, "No se pudo guardar.");
      setFieldError(message);
      toast.error(message);
    },
  });

  const saveLocation = useMutation({
    mutationFn: () =>
      locationFn({
        data: {
          place_id: placeId!,
          latitude: Number(latitude),
          longitude: Number(longitude),
        },
      }),
    onSuccess: async () => {
      toast.success("Ubicación actualizada.");
      await detail.refetch();
    },
    onError: (e) => toast.error(friendlyError(e, "Ubicación inválida.")),
  });

  const saveType = useMutation({
    mutationFn: (typeId: string) => typeFn({ data: { place_id: placeId!, place_type_id: typeId } }),
    onSuccess: async () => {
      toast.success("Tipo de lugar actualizado.");
      await detail.refetch();
    },
    onError: (e) => toast.error(friendlyError(e, "No se pudo cambiar el tipo.")),
  });

  const saveCategories = useMutation({
    mutationFn: () => categoriesFn({ data: { place_id: placeId!, category_ids: categoryIds } }),
    onSuccess: async () => {
      toast.success("Categorías guardadas.");
      await detail.refetch();
    },
    onError: (e) => toast.error(friendlyError(e, "No se pudieron guardar.")),
  });

  const transition = useMutation({
    mutationFn: (to: ContentStatus) => transitionFn({ data: { place_id: placeId!, to } }),
    onSuccess: async () => {
      toast.success("Estado actualizado.");
      await detail.refetch();
    },
    onError: (e) => toast.error(friendlyError(e, "Transición denegada.")),
  });

  /* ── Render: alta ─────────────────────────────────────────────────── */
  if (!isEdit) {
    const ready =
      newPlace.name.trim().length >= 2 &&
      newPlace.slug.trim().length >= 2 &&
      newPlace.destination_id &&
      newPlace.place_type_id;
    return (
      <section className="mx-auto w-full max-w-3xl space-y-5">
        <header className="border-b border-border pb-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            Lugares y sitios de interés
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Nuevo lugar o atractivo</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            El alta se crea siempre como borrador. No hay publicación automática ni clasificación
            silenciosa: el tipo de lugar es obligatorio y explícito.
          </p>
        </header>

        {newDraft.recoveredAt !== null && (
          <RecoveredDraftNotice at={newDraft.recoveredAt} onDiscard={discardNewDraft} />
        )}

        {duplicates.length > 0 && (
          <div
            role="status"
            className="rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs"
          >
            <p className="font-semibold">Posible duplicado</p>
            <ul className="mt-1 list-disc pl-4">
              {duplicates.map((d) => (
                <li key={d.slug}>
                  {d.place_name} <code className="text-muted-foreground">/{d.slug}</code>
                </li>
              ))}
            </ul>
          </div>
        )}

        <PlaceSection
          id="place-new"
          title="Identidad y territorio"
          description="Nombre, dirección web, destino y tipo ya no se pueden cambiar después de crear el lugar."
        >
          <PlaceField name="new-name" label="Nombre" required>
            {({ id, describedBy }) => (
              <input
                id={id}
                aria-describedby={describedBy}
                className={inputClass}
                value={newPlace.name}
                onChange={(e) => setNewPlace((p) => ({ ...p, name: e.target.value }))}
              />
            )}
          </PlaceField>
          <PlaceField
            name="new-slug"
            label="Dirección web"
            required
            help="Final de la dirección de la página, p. ej. cenote-zaci. Minúsculas y guiones, sin acentos ni espacios."
          >
            {({ id, describedBy }) => (
              <input
                id={id}
                aria-describedby={describedBy}
                className={inputClass}
                value={newPlace.slug}
                onChange={(e) => setNewPlace((p) => ({ ...p, slug: e.target.value }))}
              />
            )}
          </PlaceField>
          <PlaceField name="new-destination" label="Destino" required>
            {({ id }) => (
              <select
                id={id}
                className={inputClass}
                value={newPlace.destination_id}
                onChange={(e) => selectNewDestination(e.target.value)}
              >
                <option value="">Selecciona un destino…</option>
                {(opts.destinations ?? []).map((d: { id: string; name: string }) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            )}
          </PlaceField>
          <PlaceField
            name="new-zone"
            label="Subzona del destino (opcional)"
            help={
              !newPlace.destination_id
                ? "Elige primero un destino para ver sus zonas."
                : newPlaceZones.length === 0
                  ? "Este destino todavía no tiene zonas registradas. Puedes crear el lugar sin zona."
                  : "Sólo se listan zonas activas del destino seleccionado."
            }
          >
            {({ id, describedBy }) => (
              <div className="flex gap-2">
                <select
                  id={id}
                  aria-describedby={describedBy}
                  className={`${inputClass} min-w-0 flex-1`}
                  value={newPlace.destination_zone_id}
                  disabled={!newPlace.destination_id || newPlaceZones.length === 0}
                  onChange={(e) =>
                    setNewPlace((p) => ({ ...p, destination_zone_id: e.target.value }))
                  }
                >
                  <option value="">Sin zona</option>
                  {newPlaceZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!newPlace.destination_id}
                  onClick={() => setZoneDialogOpen(true)}
                  className="shrink-0 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted disabled:opacity-50"
                >
                  + Nueva zona
                </button>
              </div>
            )}
          </PlaceField>
          {newPlace.destination_id ? (
            <QuickCreateZoneDialog
              open={zoneDialogOpen}
              onOpenChange={setZoneDialogOpen}
              destinationId={newPlace.destination_id}
              destinationName={
                (opts.destinations ?? []).find((d) => d.id === newPlace.destination_id)?.name ??
                null
              }
              onCreated={async (zone) => {
                await options.refetch();
                setNewPlace((p) => ({ ...p, destination_zone_id: zone.id }));
              }}
            />
          ) : null}
          <PlaceField name="new-type" label="Tipo de lugar" required>
            {({ id }) => (
              <select
                id={id}
                className={inputClass}
                value={newPlace.place_type_id}
                onChange={(e) => setNewPlace((p) => ({ ...p, place_type_id: e.target.value }))}
              >
                <option value="">Selecciona un tipo…</option>
                {(opts.placeTypes ?? []).map((t: { id: string; name: string }) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </PlaceField>
          <PlaceField name="new-description" label="Descripción inicial" wide>
            {({ id }) => (
              <textarea
                id={id}
                className={textareaClass}
                value={newPlace.description}
                onChange={(e) => setNewPlace((p) => ({ ...p, description: e.target.value }))}
              />
            )}
          </PlaceField>
        </PlaceSection>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className={primaryButtonClass}
            disabled={!ready || create.isPending}
            onClick={() => create.mutate()}
          >
            {create.isPending ? "Creando…" : "Crear borrador"}
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => navigate({ to: "/cms/lugares" as never })}
          >
            Cancelar
          </button>
        </div>
      </section>
    );
  }

  /* ── Render: edición ──────────────────────────────────────────────── */
  if (detail.isLoading) {
    return (
      <p role="status" className="py-10 text-center text-sm text-muted-foreground">
        Cargando lugar…
      </p>
    );
  }
  if (detail.isError || !place) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-destructive/40 bg-destructive/5 p-5 text-sm">
        <p className="font-semibold text-destructive">No se pudo cargar el lugar.</p>
        <p className="mt-1 text-destructive/80">
          {detail.error instanceof Error ? detail.error.message : "Error desconocido."}
        </p>
        <button
          type="button"
          className={`${buttonClass} mt-3`}
          onClick={() => void detail.refetch()}
        >
          Reintentar
        </button>
      </div>
    );
  }

  const status = (place.status as ContentStatus) ?? "draft";
  /** Territorio de la ficha: acota la búsqueda que hace Alux. */
  const destinationName =
    (opts.destinations ?? []).find(
      (d: { id: string; name: string }) => d.id === (place.destination_id as string | undefined),
    )?.name ?? "";
  const zoneName = editZones.find((z) => z.id === zoneId)?.name ?? "";
  const set = (key: string) => (value: string) => setValues((v) => ({ ...v, [key]: value }));

  return (
    <section className="mx-auto w-full max-w-4xl space-y-5 pb-16">
      <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            Lugares y sitios de interés
          </p>
          <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight">
            {String(place.name)}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            <code>/{String(place.slug)}</code> · nombre, slug y destino son campos protegidos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <button
            type="button"
            onClick={() => setAutofillOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
          >
            <Sparkles className="h-3.5 w-3.5 text-alux" aria-hidden />
            Completar con Alux
          </button>
          <span>Estado:</span>
          <StatusBadge value={status} />
        </div>
      </header>

      {editDraft.recoveredAt !== null && (
        <RecoveredDraftNotice at={editDraft.recoveredAt} onDiscard={discardEditDraft} />
      )}

      <AluxAutofillDialog
        open={autofillOpen}
        onClose={() => setAutofillOpen(false)}
        entityKind="lugar o sitio de interés"
        name={String(place.name ?? "")}
        destination={destinationName}
        zone={zoneName}
        fields={AUTOFILL_FIELDS}
        onApply={(patch, facts) => {
          setValues((v) => ({ ...v, ...patch }));
          if (facts?.latitude != null && facts.longitude != null && !latitude && !longitude) {
            setLatitude(String(facts.latitude));
            setLongitude(String(facts.longitude));
          }
        }}
      />

      {fieldError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {fieldError}
        </div>
      )}

      <PlaceSection
        id="place-identity"
        title="Identidad y territorio"
        description="El tipo se cambia por endpoint gobernado; las categorías son autoridad de descubrimiento independiente."
      >
        <PlaceField name="attraction_family" label="Familia de atractivo (Inventario Oriente Maya)">
          {({ id }) => (
            <select
              id={id}
              className={inputClass}
              value={attractionFamily}
              onChange={(e) => setAttractionFamily(e.target.value)}
            >
              <option value="">Heredar del tipo</option>
              {PLACE_ATTRACTION_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {PLACE_ATTRACTION_FAMILY_LABELS[f]}
                </option>
              ))}
            </select>
          )}
        </PlaceField>
        <PlaceField name="type" label="Tipo de lugar">
          {({ id }) => (
            <select
              id={id}
              className={inputClass}
              value={(place.place_type_id as string | null) ?? ""}
              onChange={(e) => e.target.value && saveType.mutate(e.target.value)}
            >
              <option value="">Sin tipo asignado</option>
              {(opts.placeTypes ?? []).map((t: { id: string; name: string }) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </PlaceField>
        <PlaceField
          name="zone"
          label="Subzona del destino (opcional)"
          help={
            editZones.length === 0
              ? "Este destino todavía no tiene subzonas registradas. Puedes guardar el lugar sin subzona."
              : "Jerarquía territorial: Oriente Maya > Destino > Subzona > Lugar. Sólo se listan subzonas activas del destino de este lugar."
          }
        >
          {({ id, describedBy }) => (
            <select
              id={id}
              aria-describedby={describedBy}
              className={inputClass}
              value={zoneId}
              disabled={editZones.length === 0}
              onChange={(e) => setZoneId(e.target.value)}
            >
              <option value="">Sin zona</option>
              {editZones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          )}
        </PlaceField>
        <PlaceField name="official_name" label="Nombre oficial">
          {({ id }) => (
            <input
              id={id}
              className={inputClass}
              value={values.official_name ?? ""}
              onChange={(e) => set("official_name")(e.target.value)}
            />
          )}
        </PlaceField>
        <div className="md:col-span-2">
          <fieldset>
            <legend className="text-xs font-medium">Categorías de descubrimiento</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(opts.categories ?? []).map((c: { id: string; name: string }) => {
                const checked = categoryIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 text-xs ${
                      checked ? "border-primary bg-primary/10 text-primary" : "border-border"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="size-4"
                      checked={checked}
                      onChange={() =>
                        setCategoryIds((prev) =>
                          prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id],
                        )
                      }
                    />
                    {c.name}
                  </label>
                );
              })}
            </div>
            <button
              type="button"
              className={`${buttonClass} mt-3`}
              disabled={saveCategories.isPending}
              onClick={() => saveCategories.mutate()}
            >
              Guardar categorías
            </button>
          </fieldset>
        </div>
      </PlaceSection>

      <PlaceSection
        id="place-location"
        title="Ubicación"
        description="Latitud y longitud son obligatorias: sin coordenadas el lugar no puede avanzar de borrador."
        actions={
          <button
            type="button"
            className={primaryButtonClass}
            disabled={saveLocation.isPending || latitude === "" || longitude === ""}
            onClick={() => saveLocation.mutate()}
          >
            Guardar ubicación
          </button>
        }
      >
        <div className="md:col-span-2 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className={inputClass}
              placeholder="Buscar en Google: nombre del lugar o dirección"
              value={placeSearch}
              onChange={(e) => setPlaceSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void searchOnGoogle();
                }
              }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                className={buttonClass}
                disabled={searching}
                onClick={() => void searchOnGoogle()}
              >
                {searching ? "Buscando…" : "Buscar"}
              </button>
              <button type="button" className={buttonClass} onClick={useMyLocation}>
                Mi ubicación
              </button>
            </div>
          </div>
          <LocationPickerMap
            lat={Number.isFinite(mapLat) && latitude !== "" ? mapLat : 20.6896}
            lng={Number.isFinite(mapLng) && longitude !== "" ? mapLng : -88.2019}
            onChange={(p) => {
              setLatitude(String(p.lat));
              setLongitude(String(p.lng));
            }}
          />
          <p className="text-[11px] text-muted-foreground">
            Busca el lugar, toca el mapa o arrastra el pin. Las coordenadas se llenan solas y se
            guardan con “Guardar ubicación”.
          </p>
        </div>
        <PlaceField name="latitude" label="Latitud" required>
          {({ id }) => (
            <input
              id={id}
              inputMode="decimal"
              className={inputClass}
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="longitude" label="Longitud" required>
          {({ id }) => (
            <input
              id={id}
              inputMode="decimal"
              className={inputClass}
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="address_line" label="Dirección" wide>
          {({ id }) => (
            <input
              id={id}
              className={inputClass}
              value={values.address_line ?? ""}
              onChange={(e) => set("address_line")(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="directions" label="Cómo llegar" wide>
          {({ id }) => (
            <textarea
              id={id}
              className={textareaClass}
              value={values.directions ?? ""}
              onChange={(e) => set("directions")(e.target.value)}
            />
          )}
        </PlaceField>
      </PlaceSection>

      <PlaceSection id="place-content" title="Contenido">
        <PlaceField name="short_description" label="Descripción corta" wide>
          {({ id }) => (
            <textarea
              id={id}
              className={textareaClass}
              value={values.short_description ?? ""}
              onChange={(e) => set("short_description")(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="description" label="Descripción completa" wide>
          {({ id }) => (
            <textarea
              id={id}
              className={`${textareaClass} min-h-[180px]`}
              value={values.description ?? ""}
              onChange={(e) => set("description")(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="highlights" label="Recomendaciones" help="Una idea por línea.">
          {({ id }) => (
            <textarea
              id={id}
              className={textareaClass}
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField
          name="amenities"
          label="Servicios"
          help="Un servicio por línea (estacionamiento, sanitarios, guardarropa…)."
        >
          {({ id }) => (
            <textarea
              id={id}
              className={textareaClass}
              value={amenities}
              onChange={(e) => setAmenities(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField
          name="accessibility"
          label="Accesibilidad"
          help="Un rasgo por línea (rampa, sendero firme, escaleras empinadas). Puedes usar «rasgo: detalle». Déjalo vacío si no hay dato verificado."
        >
          {({ id }) => (
            <textarea
              id={id}
              className={textareaClass}
              value={accessibility}
              onChange={(e) => setAccessibility(e.target.value)}
            />
          )}
        </PlaceField>
      </PlaceSection>

      <PlaceSection id="place-visit" title="Visita">
        <PlaceField name="admission_kind" label="Tipo de admisión">
          {({ id }) => (
            <select
              id={id}
              className={inputClass}
              value={admission}
              onChange={(e) => setAdmission(e.target.value)}
            >
              <option value="">Sin definir</option>
              {PLACE_ADMISSION_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          )}
        </PlaceField>
        <PlaceField name="visit_duration_minutes" label="Duración sugerida (min)">
          {({ id }) => (
            <input
              id={id}
              inputMode="numeric"
              className={inputClass}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="price_from" label="Precio mínimo">
          {({ id }) => (
            <input
              id={id}
              inputMode="decimal"
              className={inputClass}
              value={priceFrom}
              onChange={(e) => setPriceFrom(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="price_to" label="Precio máximo">
          {({ id }) => (
            <input
              id={id}
              inputMode="decimal"
              className={inputClass}
              value={priceTo}
              onChange={(e) => setPriceTo(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="price_currency" label="Moneda" help="Código ISO (MXN, USD, EUR).">
          {({ id }) => (
            <input
              id={id}
              className={inputClass}
              value={values.price_currency ?? ""}
              onChange={(e) => set("price_currency")(e.target.value.toUpperCase())}
            />
          )}
        </PlaceField>
        <PlaceField name="best_time_to_visit" label="Mejor momento para visitar">
          {({ id }) => (
            <input
              id={id}
              className={inputClass}
              value={values.best_time_to_visit ?? ""}
              onChange={(e) => set("best_time_to_visit")(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="entry_fee_notes" label="Condiciones de acceso" wide>
          {({ id }) => (
            <textarea
              id={id}
              className={textareaClass}
              value={values.entry_fee_notes ?? ""}
              onChange={(e) => set("entry_fee_notes")(e.target.value)}
            />
          )}
        </PlaceField>
      </PlaceSection>

      <PlaceSection id="place-contact" title="Contacto">
        <PlaceField name="contact_phone" label="Teléfono">
          {({ id }) => (
            <input
              id={id}
              className={inputClass}
              value={values.contact_phone ?? ""}
              onChange={(e) => set("contact_phone")(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="contact_whatsapp" label="WhatsApp" help="Formato E.164: +5219851234567.">
          {({ id }) => (
            <input
              id={id}
              className={inputClass}
              value={values.contact_whatsapp ?? ""}
              onChange={(e) => set("contact_whatsapp")(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="contact_email" label="Correo">
          {({ id }) => (
            <input
              id={id}
              type="email"
              className={inputClass}
              value={values.contact_email ?? ""}
              onChange={(e) => set("contact_email")(e.target.value)}
            />
          )}
        </PlaceField>
        <PlaceField name="contact_website" label="Sitio web" help="Debe iniciar con https://">
          {({ id }) => (
            <input
              id={id}
              className={inputClass}
              value={values.contact_website ?? ""}
              onChange={(e) => set("contact_website")(e.target.value)}
            />
          )}
        </PlaceField>
      </PlaceSection>

      <div className="sticky bottom-0 z-10 flex flex-wrap gap-3 border-t border-border bg-background/95 py-3 backdrop-blur">
        <button
          type="button"
          className={primaryButtonClass}
          disabled={save.isPending}
          onClick={() => save.mutate()}
        >
          {save.isPending ? "Guardando…" : "Guardar cambios"}
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => navigate({ to: "/cms/lugares" as never })}
        >
          Volver al listado
        </button>
      </div>

      <PlaceHoursPanel
        placeId={placeId!}
        initial={(det.hours ?? []) as HoursRow[]}
        onSaved={() => void detail.refetch()}
      />

      <PlaceMediaPanel
        placeId={placeId!}
        media={(det.media ?? []) as PlaceMediaRow[]}
        assets={(det.assets ?? []) as PlaceMediaAsset[]}
        onChanged={() => void detail.refetch()}
      />

      <PlacePresentationPanel
        placeId={placeId!}
        typeSlug={
          ((opts.placeTypes ?? []) as Array<{ id: string; slug?: string }>).find(
            (t) => t.id === (place?.place_type_id as string | undefined),
          )?.slug ?? null
        }
        value={
          (((place?.metadata as Record<string, unknown> | null)?.presentation_mode as
            | "editorial"
            | "cinematic"
            | undefined) ?? null) as "editorial" | "cinematic" | null
        }
        hasApprovedCover={(() => {
          const rows = (det.media ?? []) as PlaceMediaRow[];
          const assetsById = new Map(
            ((det.assets ?? []) as PlaceMediaAsset[]).map((a) => [a.id, a]),
          );
          const cover = rows.find((m) => m.role === "cover");
          return Boolean(
            cover && assetsById.get(cover.media_asset_id)?.review_state === "approved",
          );
        })()}
        onChanged={() => void detail.refetch()}
      />

      <PlaceRelationsPanel
        placeId={placeId!}
        products={(det.products ?? []) as ProductRelation[]}
        events={(det.events ?? []) as EventRelation[]}
        authorities={(det.authorities ?? []) as AuthorityRelation[]}
        authorityKinds={(opts.authorityKinds ?? []) as { id: string; name: string }[]}
        onChanged={() => void detail.refetch()}
      />

      <SeoLandingAction entityType="place" entityId={placeId!} />

      <PlaceSection
        id="place-workflow"
        title="Estado de publicación"
        description={`${getEditorialStatusGuidance(status)} Para publicar, completa la ubicación, el tipo, la descripción corta y agrega medios aprobados.`}
      >
        <div className="md:col-span-2 flex flex-wrap gap-2">
          {NEXT_ACTIONS[status].map((action) => (
            <button
              key={action.to}
              type="button"
              className={buttonClass}
              disabled={transition.isPending}
              onClick={() => transition.mutate(action.to)}
            >
              {action.label}
            </button>
          ))}
        </div>
      </PlaceSection>
    </section>
  );
}

/** Aviso discreto: lo escrito en este equipo volvió al formulario. */
function RecoveredDraftNotice({ at, onDiscard }: { at: number; onDiscard: () => void }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm"
    >
      <span>
        Recuperamos lo que estabas escribiendo en este equipo (
        {meridaDateTime(new Date(at).toISOString())}). Guarda para conservarlo.
      </span>
      <button
        type="button"
        onClick={onDiscard}
        className="rounded-pill border border-border bg-surface px-3 py-1 text-xs font-medium hover:bg-muted"
      >
        Descartar y volver a lo guardado
      </button>
    </div>
  );
}
