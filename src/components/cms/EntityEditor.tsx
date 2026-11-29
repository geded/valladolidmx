/**
 * EntityEditor — Formulario genérico de creación/edición CMS (Ola 1 · Etapa 3).
 *
 * Render exclusivamente UI: TODA validación efectiva ocurre server-side
 * (`upsertCmsEntity`, `transitionEntityStatus`). Las acciones de workflow
 * respetan la máquina oficial: draft → in_review → approved → published →
 * archived.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  getCmsEntityById,
  transitionEntityStatus,
  upsertCmsEntity,
  listEntityHistory,
  type CmsHistoryEntry,
} from "@/lib/cms/writes.functions";
import type { ReactNode } from "react";
import { StatusBadge } from "@/components/cms/EntityListView";
import { MediaIdField } from "@/components/cms/MediaIdField";
import { describeEditorialHistory, getEditorialStatusGuidance } from "@/lib/cms/editorial-language";
import { meridaDateTime } from "@/lib/time/merida";
import { Sparkles } from "lucide-react";
import { AluxWorkspaceChat } from "@/components/workspace/AluxWorkspaceChat";
import { AluxAutofillDialog } from "@/components/cms/AluxAutofillDialog";
import { localDraftKey, sanitizeStringRecord } from "@/lib/cms/local-draft";
import { useLocalFormDraft } from "@/lib/cms/use-local-form-draft";
import { friendlyError } from "@/lib/ui/friendly-error";

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "multiselect"
  | "tags"
  | "datetime"
  | "boolean"
  | "media";

export interface EditorField {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  helpText?: string;
  /**
   * Inicio fijo que se muestra pegado al campo (p. ej. el dominio y la
   * categoría antes de la dirección web). Puede depender de lo ya escrito.
   */
  prefix?: string | ((values: Record<string, string>) => string);
  /** Opciones para el tipo select. */
  options?: { value: string; label: string }[];
}

interface Props {
  table: string;
  id?: string;
  title: string;
  description?: string;
  backTo: string;
  listQueryKey: string;
  fields: EditorField[];
  /** Valores iniciales sólo para altas nuevas (p. ej. el destino de trabajo). */
  defaults?: Record<string, string>;
  /** Territorio con el que Alux debe investigar esta ficha. */
  autofillDestination?: string;
  autofillZone?: string;
  /** Slot para paneles extra (imágenes, galería...) que reciben el id. */
  renderExtras?: (args: {
    id?: string;
    entity: Record<string, unknown> | undefined;
    refresh: () => void;
  }) => ReactNode;
  /** Contenido extra justo después de un campo (p. ej. zona tras destino). */
  renderAfterField?: (fieldName: string, values: Record<string, string>) => ReactNode;
  /** Se ejecuta tras guardar con éxito (antes de navegar en altas nuevas). */
  onSaved?: (id: string) => Promise<void> | void;
}

type ContentStatus = "draft" | "in_review" | "approved" | "published" | "archived";

const NEXT_ACTIONS: Record<ContentStatus, { to: ContentStatus; label: string }[]> = {
  draft: [
    { to: "in_review", label: "Enviar a revisión" },
    { to: "archived", label: "Archivar" },
  ],
  in_review: [
    { to: "approved", label: "Aprobar" },
    { to: "draft", label: "Devolver a borrador" },
    { to: "archived", label: "Archivar" },
  ],
  approved: [
    { to: "published", label: "Publicar" },
    { to: "draft", label: "Devolver a borrador" },
    { to: "archived", label: "Archivar" },
  ],
  published: [{ to: "archived", label: "Archivar" }],
  archived: [{ to: "draft", label: "Restaurar a borrador" }],
};

/* Respaldo local de lo tecleado: autoridad compartida en
   `@/lib/cms/local-draft` + `useLocalFormDraft` (misma llave y formato de
   siempre, así que los respaldos ya guardados en los equipos se conservan). */

export function EntityEditor(props: Props) {
  const { table, id, title, description, backTo, listQueryKey, fields } = props;

  const navigate = useNavigate();
  const qc = useQueryClient();
  const fetchById = useServerFn(getCmsEntityById);
  const upsert = useServerFn(upsertCmsEntity);
  const transition = useServerFn(transitionEntityStatus);
  const fetchHistory = useServerFn(listEntityHistory);

  const isEdit = Boolean(id);

  type DetailRow = Record<string, string | number | boolean | null>;
  const detail = useQuery({
    queryKey: ["cms", listQueryKey, "detail", id],
    queryFn: (): Promise<DetailRow> =>
      fetchById({ data: { table, id: id! } }) as Promise<DetailRow>,
    enabled: isEdit,
  });

  const history = useQuery({
    queryKey: ["cms", listQueryKey, "history", id],
    queryFn: (): Promise<CmsHistoryEntry[]> =>
      fetchHistory({ data: { table, id: id! } }) as Promise<CmsHistoryEntry[]>,
    enabled: isEdit,
  });

  const initialValues = useMemo(() => {
    const init: Record<string, string> = {};
    for (const f of fields) init[f.name] = "";
    return init;
  }, [fields]);

  const [values, setValues] = useState<Record<string, string>>(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [aluxOpen, setAluxOpen] = useState(false);
  const [autofillOpen, setAutofillOpen] = useState(false);

  /* ---- Respaldo local de lo tecleado (ver nota arriba) ---- */
  const draftKey = localDraftKey(table, id);
  /** Mientras haya respaldo recuperado, la ficha guardada no lo pisa. */
  const recoveredRef = useRef(false);
  const dirtyRef = useRef(false);
  const isDraftDirty = useCallback(() => dirtyRef.current, []);
  const localDraft = useLocalFormDraft<Record<string, string>>({
    key: draftKey,
    value: values,
    isDirty: isDraftDirty,
    sanitize: sanitizeStringRecord,
  });
  const recovered = localDraft.recoveredAt;
  const takeLocalDraft = localDraft.take;
  const clearStoredDraft = localDraft.clear;

  const clearLocalDraft = useCallback(() => {
    dirtyRef.current = false;
    recoveredRef.current = false;
    clearStoredDraft();
  }, [clearStoredDraft]);

  /* Al abrir el formulario, recuperamos lo que quedó escrito en este equipo
     y regresamos al punto de la pantalla donde iba el editor. */
  useEffect(() => {
    const draft = takeLocalDraft();
    if (!draft) return;
    recoveredRef.current = true;
    dirtyRef.current = true;
    setValues((current) => ({ ...current, ...draft }));
  }, [draftKey, takeLocalDraft]);

  const updateValue = useCallback((name: string, value: string) => {
    dirtyRef.current = true;
    setValues((s) => ({ ...s, [name]: value }));
  }, []);

  /* Altas nuevas: adoptan el contexto de trabajo (p. ej. el destino elegido)
     sin pisar lo que el editor ya escribió. */
  const defaultsKey = JSON.stringify(props.defaults ?? {});
  useEffect(() => {
    if (isEdit) return;
    const defaults = JSON.parse(defaultsKey) as Record<string, string>;
    const entries = Object.entries(defaults).filter(([, v]) => v);
    if (entries.length === 0) return;
    setValues((current) => {
      const next = { ...current };
      let changed = false;
      for (const [key, value] of entries) {
        if (!next[key]) {
          next[key] = value;
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }, [defaultsKey, isEdit]);

  /* Nombre de la ficha: base de la búsqueda que hace Alux.
     Cada familia nombra su campo principal distinto (empresas usan
     `display_name`), por eso se recorren las claves acreditadas y, como
     último recurso, el primer campo de texto obligatorio del formulario. */
  const autofillName =
    values["name"] ||
    values["title"] ||
    values["display_name"] ||
    values["legal_name"] ||
    values[fields.find((f) => f.type === "text" && f.required)?.name ?? ""] ||
    "";
  /** Sólo campos de texto: Alux no elige catálogos ni relaciones. */
  const autofillFields = useMemo(
    () =>
      fields
        .filter((f) => f.type === "text" || f.type === "textarea")
        .map((f) => ({
          name: f.name,
          label: f.label,
          ...(f.helpText ? { help: f.helpText } : {}),
        })),
    [fields],
  );

  /** Valores tal como están guardados en el CMS (base para descartar el respaldo). */
  const savedValues = useMemo(() => {
    if (!detail.data) return null;
    const next: Record<string, string> = { ...initialValues };
    for (const f of fields) {
      const v = (detail.data as Record<string, unknown>)[f.name];
      if (v === null || v === undefined) {
        next[f.name] = "";
      } else if (f.type === "datetime") {
        // `datetime-local` requiere "YYYY-MM-DDTHH:mm" en hora local.
        const date = new Date(String(v));
        next[f.name] = Number.isNaN(date.getTime())
          ? ""
          : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      } else if (Array.isArray(v)) {
        next[f.name] = v.join("\n");
      } else {
        next[f.name] = String(v);
      }
    }
    return next;
  }, [detail.data, fields, initialValues]);

  useEffect(() => {
    // Lo recuperado del propio equipo tiene prioridad: es trabajo del editor
    // que todavía no llegó al CMS.
    if (!savedValues || recoveredRef.current) return;
    setValues(savedValues);
  }, [savedValues]);

  const discardLocalDraft = useCallback(() => {
    clearLocalDraft();
    setValues(savedValues ?? initialValues);
  }, [clearLocalDraft, savedValues, initialValues]);

  const status = (detail.data?.status as unknown as ContentStatus | undefined) ?? "draft";

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = {};
      for (const f of fields) {
        const raw = values[f.name];
        if (raw === "" || raw === undefined) {
          payload[f.name] = f.type === "boolean" ? false : null;
          continue;
        }
        if (f.type === "boolean") {
          payload[f.name] = raw === "true";
        } else if (f.type === "datetime") {
          const date = new Date(raw);
          payload[f.name] = Number.isNaN(date.getTime()) ? null : date.toISOString();
        } else if (f.type === "number") {
          payload[f.name] = Number(raw);
        } else if (f.type === "tags" || f.type === "multiselect") {
          payload[f.name] = raw
            .split(/[\n,]+/)
            .map((s) => s.trim())
            .filter(Boolean);
        } else {
          payload[f.name] = raw;
        }
      }
      return upsert({ data: { table, id: id ?? null, payload } });
    },
    onSuccess: async (res) => {
      // Ya está en el CMS: el respaldo local deja de ser necesario.
      clearLocalDraft();
      if (props.onSaved && res?.id) {
        try {
          await props.onSaved(res.id as string);
        } catch (e) {
          setError(friendlyError(e, "No se pudo completar el guardado."));
        }
      }
      await qc.invalidateQueries({ queryKey: ["cms", listQueryKey] });
      if (!isEdit) {
        navigate({ to: `${backTo}/${res.id}/editar` as never });
      } else {
        await detail.refetch();
        await history.refetch();
      }
    },
    onError: (e) => setError(friendlyError(e, "Error al guardar.")),
  });

  const transitionMutation = useMutation({
    mutationFn: (to: ContentStatus) => transition({ data: { table, id: id!, to } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["cms", listQueryKey] });
      await detail.refetch();
      await history.refetch();
    },
    onError: (e) => setError(friendlyError(e, "Error en transición.")),
  });

  return (
    <section className="mx-auto w-full max-w-3xl">
      <header className="flex flex-col gap-2 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
            Edición
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {isEdit ? title : `Nuevo · ${title}`}
          </h1>
          {description && (
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          {isEdit && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Estado actual:</span>
              <StatusBadge value={status} />
            </div>
          )}
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={() => setAutofillOpen(true)}
              disabled={autofillName.trim().length < 2}
              title={
                autofillName.trim().length < 2
                  ? "Escribe primero el nombre de la ficha"
                  : "Alux propone el contenido de esta ficha"
              }
              className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-alux" aria-hidden />
              Completar con Alux
            </button>
            {autofillName.trim().length < 2 && (
              <span className="text-[11px] text-muted-foreground">
                Escribe primero el nombre para que Alux investigue.
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setAluxOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:bg-muted"
          >
            <Sparkles className="h-3.5 w-3.5 text-alux" aria-hidden />
            ¿Qué escribo aquí?
          </button>
        </div>
      </header>

      <AluxAutofillDialog
        open={autofillOpen}
        onClose={() => setAutofillOpen(false)}
        entityKind={title}
        name={autofillName}
        {...(props.autofillDestination ? { destination: props.autofillDestination } : {})}
        {...(props.autofillZone ? { zone: props.autofillZone } : {})}
        fields={autofillFields}
        onApply={(patch) => {
          dirtyRef.current = true;
          setValues((v) => ({ ...v, ...patch }));
        }}
      />

      <AluxWorkspaceChat
        open={aluxOpen}
        onOpenChange={setAluxOpen}
        subject={{
          kind: "entity",
          id: id ?? undefined,
          label: `${title}${values["name"] || values["title"] ? ` · ${values["name"] || values["title"]}` : ""}`,
          status: isEdit ? status : "draft",
          fields: fields.map((f) => `${f.label}${f.required ? " (obligatorio)" : ""}`),
        }}
        starters={[
          "¿Qué escribo en el resumen de esta ficha?",
          "¿Qué campos me faltan para poder publicarla?",
          "¿Cómo debe ser la descripción larga?",
        ]}
        description="Pregunta qué escribir en cada campo de esta ficha, con qué extensión y qué falta para publicarla."
      />

      {recovered !== null && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">
          <span>
            Recuperamos lo que estabas escribiendo en este equipo (
            {meridaDateTime(new Date(recovered).toISOString())}). Guarda la ficha para conservarlo.
          </span>
          <button
            type="button"
            onClick={discardLocalDraft}
            className="rounded-pill border border-border bg-surface px-3 py-1 text-xs font-medium hover:bg-muted"
          >
            Descartar y volver a lo guardado
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <form
        className="mt-5 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          saveMutation.mutate();
        }}
      >
        {fields.map((f) => (
          <Fragment key={f.name}>
            <FieldInput
              field={f}
              prefix={typeof f.prefix === "function" ? f.prefix(values) : f.prefix}
              value={values[f.name] ?? ""}
              onChange={(v) => updateValue(f.name, v)}
            />
            {props.renderAfterField?.(f.name, values)}
          </Fragment>
        ))}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="h-9 rounded-md bg-primary px-4 text-xs font-semibold uppercase tracking-wider text-primary-foreground disabled:opacity-60"
          >
            {saveMutation.isPending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear borrador"}
          </button>
          <button
            type="button"
            onClick={() => navigate({ to: backTo as never })}
            className="h-9 rounded-md border border-border bg-card px-4 text-xs font-medium hover:bg-accent"
          >
            Volver al listado
          </button>
          {isEdit && (
            <p className="text-[11px] text-muted-foreground">
              Los cambios de campos NO modifican el estado editorial.
            </p>
          )}
        </div>
      </form>

      {isEdit && props.renderExtras && (
        <section className="mt-6">
          {props.renderExtras({
            id,
            entity: detail.data as Record<string, unknown> | undefined,
            refresh: () => {
              void detail.refetch();
            },
          })}
        </section>
      )}

      {isEdit && (
        <section className="mt-8 rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold tracking-tight">Estado de publicación</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {getEditorialStatusGuidance(status)} Cada cambio de estado queda registrado con la
            persona responsable.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {NEXT_ACTIONS[status].map((action) => (
              <button
                key={action.to}
                type="button"
                disabled={transitionMutation.isPending}
                onClick={() => {
                  setError(null);
                  transitionMutation.mutate(action.to);
                }}
                className="h-9 rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-accent disabled:opacity-60"
              >
                {action.label}
              </button>
            ))}
            {NEXT_ACTIONS[status].length === 0 && (
              <span className="text-xs text-muted-foreground">
                No hay acciones disponibles para este estado.
              </span>
            )}
          </div>
        </section>
      )}

      {isEdit && (
        <section className="mt-6 rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold tracking-tight">Historial editorial</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Aquí puedes consultar qué cambió, cuándo ocurrió y quién realizó cada acción.
          </p>
          <div className="mt-4 divide-y divide-border text-xs">
            {history.isLoading && <p className="py-2 text-muted-foreground">Cargando historial…</p>}
            {history.data && history.data.length === 0 && (
              <p className="py-2 text-muted-foreground">Sin eventos registrados aún.</p>
            )}
            {history.data?.map((h) => (
              <div
                key={h.id}
                className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">{describeEditorialHistory(h)}</p>
                  {h.notes && <p className="mt-1 text-muted-foreground">Nota: {h.notes}</p>}
                  {h.actor_user_id && (
                    <p className="mt-1 text-muted-foreground">Responsable registrado</p>
                  )}
                  <details className="mt-1 text-muted-foreground">
                    <summary className="cursor-pointer select-none">Detalle técnico</summary>
                    <dl className="mt-1 grid gap-1 rounded-md bg-muted/50 p-2 font-mono text-[10px]">
                      <div>Registro: content_audit_log</div>
                      <div>Acción: {h.action}</div>
                      <div>
                        Estado: {h.from_status ?? "—"} → {h.to_status ?? "—"}
                      </div>
                      {h.actor_user_id && <div>Usuario: {h.actor_user_id}</div>}
                    </dl>
                  </details>
                </div>
                <time className="text-muted-foreground">
                  {meridaDateTime(h.created_at)} · hora de Mérida
                </time>
              </div>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}

function FieldInput(props: {
  field: EditorField;
  value: string;
  onChange: (v: string) => void;
  prefix?: string | undefined;
}) {
  const { field, value, onChange, prefix } = props;
  if (field.type === "media") {
    return (
      <MediaIdField
        label={field.label}
        value={value}
        onChange={onChange}
        helpText={field.helpText}
        required={field.required}
      />
    );
  }
  const common =
    "w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary";
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {field.label}
        {field.required && <span className="ml-1 text-destructive">*</span>}
      </label>
      {field.type === "textarea" ? (
        <textarea
          required={field.required}
          rows={4}
          value={value}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={common}
        />
      ) : field.type === "tags" ? (
        <textarea
          required={field.required}
          rows={3}
          value={value}
          placeholder={field.placeholder ?? "Una entrada por línea"}
          onChange={(e) => onChange(e.target.value)}
          className={common}
        />
      ) : field.type === "multiselect" ? (
        <select
          multiple
          value={value.split("\n").filter(Boolean)}
          onChange={(event) =>
            onChange(
              Array.from(event.currentTarget.selectedOptions)
                .map((option) => option.value)
                .join("\n"),
            )
          }
          className={`${common} min-h-32`}
        >
          {(field.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : field.type === "boolean" ? (
        <select
          value={value || "false"}
          onChange={(e) => onChange(e.target.value)}
          className={common}
        >
          <option value="false">No</option>
          <option value="true">Sí</option>
        </select>
      ) : field.type === "select" ? (
        <select
          required={field.required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={common}
        >
          <option value="">— sin seleccionar —</option>
          {(field.options ?? []).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : prefix && field.type === "text" ? (
        <div className="flex w-full flex-col overflow-hidden rounded-md border border-border bg-background focus-within:ring-2 focus-within:ring-primary sm:flex-row sm:items-stretch">
          <span className="flex items-center break-all border-b border-border bg-muted/60 px-3 py-2 text-sm text-muted-foreground sm:max-w-[60%] sm:border-b-0 sm:border-r">
            {prefix}
          </span>
          <input
            required={field.required}
            type="text"
            value={value}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none"
          />
        </div>
      ) : (
        <input
          required={field.required}
          type={
            field.type === "number"
              ? "number"
              : field.type === "datetime"
                ? "datetime-local"
                : "text"
          }
          value={value}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={common}
        />
      )}
      {field.helpText && <p className="text-[11px] text-muted-foreground">{field.helpText}</p>}
    </div>
  );
}
