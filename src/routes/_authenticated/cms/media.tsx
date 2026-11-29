import { createFileRoute } from "@tanstack/react-router";
import { deriveVariantsInBackground } from "@/lib/media/derive-on-upload-browser";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CmsEntityPage } from "@/components/cms/CmsEntityPage";
import { StatusBadge } from "@/components/cms/EntityListView";
import { listMediaCms } from "@/lib/cms/reads.functions";

import { suggestMediaAltBatch } from "@/lib/cms/media-intelligence.functions";
import { MediaDetailsSheet } from "@/components/cms/media/MediaDetailsSheet";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/lib/toast";
import { useAuth } from "@/hooks/useAuth";
import { uploadStudioMediaViaServer } from "@/lib/experience-builder/studio-media.functions";
import type { MediaRightsInput } from "@/lib/experience-builder/media-rights";
import { Edit3, Loader2, Upload } from "lucide-react";
import { friendlyError } from "@/lib/ui/friendly-error";

type Row = {
  id: string;
  kind: string | null;
  storage_bucket: string | null;
  storage_path: string | null;
  previewUrl?: string | null;
  alt_text: string | null;
  alt_text_ai: string | null;
  alt_text_source: "none" | "ai_pending" | "ai" | "human" | null;
  review_state: "unreviewed" | "ai_suggested" | "approved" | "needs_revision" | null;
  mime_type: string | null;
  width: number | null;
  height: number | null;
  status: string | null;
  usage_context: string | null;
  entity_kind: string | null;
  entity_id: string | null;
  updated_at: string;
  usageRefs?: Array<{
    role: string;
    family: string;
    entityLabel: string;
    href: string | null;
  }>;
};

export const Route = createFileRoute("/_authenticated/cms/media")({
  validateSearch: (search: Record<string, unknown>) => ({
    estado: search["estado"] === "in_review" ? ("in_review" as const) : undefined,
  }),
  head: () => ({
    meta: [{ title: "Media · CMS Studio" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: MediaPage,
});

function BatchToolbar() {
  const batch = useServerFn(suggestMediaAltBatch);
  const [loading, setLoading] = useState(false);
  const { roles } = useAuth();
  /* Herramienta técnica: pide códigos de imagen, así que sólo la ven
     administradores. Los editores describen cada foto desde «Editar». */
  if (!roles.includes("admin") && !roles.includes("super_admin")) return null;
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={loading}
      onClick={async () => {
        const raw = prompt(
          "Herramienta técnica: pega los códigos de hasta 25 imágenes, separados por coma. Se sugiere su descripción en español e inglés.",
          "",
        );
        if (!raw) return;
        const mediaIds = raw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 25);
        if (!mediaIds.length) return;
        try {
          setLoading(true);
          const r = await batch({
            data: { mediaIds, locales: ["es", "en"] },
          });
          toast.success(
            `Listo: ${r.ok} de ${r.total} descritas · ${r.skipped} ya tenían descripción · ${r.failed} con error`,
          );
        } catch (e) {
          toast.error(friendlyError(e, "Error en lote"));
        } finally {
          setLoading(false);
        }
      }}
    >
      {loading ? "Procesando…" : "Describir varias (IA)"}
    </Button>
  );
}

const MAX_BATCH_FILES = 10;
const MAX_FILE_BYTES = 8 * 1024 * 1024;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
    reader.onload = () => {
      const value = String(reader.result ?? "");
      const comma = value.indexOf(",");
      if (comma < 0) reject(new Error("Formato de archivo inválido."));
      else resolve(value.slice(comma + 1));
    };
    reader.readAsDataURL(file);
  });
}

function altFromFilename(filename: string) {
  return filename
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b(v\d+|conceptual|preview)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function AiConceptBatchUpload() {
  const upload = useServerFn(uploadStudioMediaViaServer);
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  async function handleFiles(list: FileList | null) {
    const files = Array.from(list ?? []).slice(0, MAX_BATCH_FILES);
    if (!files.length || uploading) return;

    const invalid = files.find(
      (file) => !file.type.startsWith("image/") || file.size <= 0 || file.size > MAX_FILE_BYTES,
    );
    if (invalid) {
      toast.error(`${invalid.name}: usa una imagen válida de máximo 8 MB.`);
      return;
    }

    setUploading(true);
    setProgress({ done: 0, total: files.length });
    let uploaded = 0;
    try {
      for (const file of files) {
        const rights: MediaRightsInput = {
          alt: altFromFilename(file.name) || "Imagen conceptual del Oriente Maya de Yucatán",
          author: "Valladolid.mx · generación asistida por IA",
          credit: "Imagen conceptual generada con IA para Valladolid.mx",
          source: "image-generation",
          license: "Uso interno temporal — no apta para producción",
          place: "Oriente Maya de Yucatán",
          capturedOn: null,
          nature: "ai_generated",
          rightsConfirmed: true,
          focalX: 0.5,
          focalY: 0.5,
        };
        const saved = await upload({
          data: {
            filename: file.name,
            mime: file.type,
            sizeBytes: file.size,
            bytesBase64: await fileToBase64(file),
            rights,
          },
        });
        deriveVariantsInBackground(file, saved);
        uploaded += 1;
        setProgress({ done: uploaded, total: files.length });
      }
      toast.success(
        `${uploaded} imagen${uploaded === 1 ? "" : "es"} guardada${uploaded === 1 ? "" : "s"} como IA, conceptual${uploaded === 1 ? "" : "es"} y reemplazable${uploaded === 1 ? "" : "s"}.`,
      );
      window.location.reload();
    } catch (error) {
      toast.error(
        `Se cargaron ${uploaded} de ${files.length}. ${friendlyError(error, "No se pudo completar el lote.")}`,
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        multiple
        className="sr-only"
        onChange={(event) => void handleFiles(event.target.files)}
      />
      <Button
        size="sm"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        title="Máximo 10 imágenes por lote. Se guardan como borrador, IA y no aptas para producción."
      >
        {uploading ? (
          <Loader2 className="mr-1 size-4 animate-spin" aria-hidden />
        ) : (
          <Upload className="mr-1 size-4" aria-hidden />
        )}
        {uploading ? `Subiendo ${progress.done}/${progress.total}` : "Subir imágenes IA"}
      </Button>
    </>
  );
}

const SCOPE_OPTIONS = [
  { value: "all", label: "Todas las imágenes" },
  { value: "mine", label: "Mis imágenes" },
] as const;

const STATE_OPTIONS = [
  { value: "all", label: "Todos los estados" },
  { value: "draft", label: "Borradores" },
  { value: "in_review", label: "Pendientes de aprobación" },
  { value: "published", label: "Publicadas" },
] as const;

const USAGE_OPTIONS = [
  { value: "all", label: "Todos los usos" },
  { value: "cover", label: "Portadas" },
  { value: "gallery", label: "Galerías" },
  { value: "logo", label: "Logos" },
  { value: "other", label: "Otros" },
] as const;

type ScopeValue = (typeof SCOPE_OPTIONS)[number]["value"];
type StateValue = (typeof STATE_OPTIONS)[number]["value"];
type UsageValue = (typeof USAGE_OPTIONS)[number]["value"];

const USAGE_LABELS: Record<string, string> = {
  cover: "Portada",
  cover_mobile: "Portada móvil",
  hero: "Portada",
  business_cover_preview: "Portada",
  gallery: "Galería",
  logo: "Logo",
  icon: "Logo",
  avatar: "Logo",
  social: "Redes",
  offer: "Oferta",
  territory: "Territorio",
};

function CompactFilterSelect<T extends string>({
  options,
  value,
  onChange,
  label,
  className = "",
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div className={`min-w-0 space-y-1 ${className}`}>
      <p className="px-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <Select value={value} onValueChange={(next) => onChange(next as T)}>
        <SelectTrigger
          className="h-10 min-w-0 rounded-lg bg-background px-3 text-xs font-medium shadow-none"
          aria-label={label}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} className="text-xs">
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function MediaPage() {
  const { estado } = Route.useSearch();
  const [scope, setScope] = useState<ScopeValue>("all");
  const [usage, setUsage] = useState<UsageValue>("all");
  const [state, setState] = useState<StateValue>(estado === "in_review" ? "in_review" : "all");
  const [detailId, setDetailId] = useState<string | null>(null);

  return (
    <>
      <CmsEntityPage<Row>
        queryKey="media"
        fn={listMediaCms}
        title="Biblioteca multimedia"
        description="Filtra por quién subió la imagen, su estado de aprobación y para qué se usa."
        rowKey={(r) => r.id}
        emptyMessage="Sin imágenes con estos filtros."
        extraParams={{ scope, usage, state }}
        toolbarVariant="compact"
        headerActions={
          <div className="grid min-w-0 gap-2 rounded-lg border border-border bg-card p-2.5 shadow-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:p-3">
            <div className="grid min-w-0 grid-cols-1 gap-2 min-[520px]:grid-cols-3">
              <CompactFilterSelect
                label="Biblioteca"
                options={SCOPE_OPTIONS}
                value={scope}
                onChange={setScope}
              />
              <CompactFilterSelect
                label="Estado"
                options={STATE_OPTIONS}
                value={state}
                onChange={setState}
              />
              <CompactFilterSelect
                label="Uso"
                options={USAGE_OPTIONS}
                value={usage}
                onChange={setUsage}
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5 border-t border-border/70 pt-2 sm:flex sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0 [&_button]:h-10 [&_button]:whitespace-nowrap [&_button]:px-3 [&_button]:text-xs">
              <AiConceptBatchUpload />
              <BatchToolbar />
            </div>
          </div>
        }
        columns={[
          {
            key: "thumb",
            header: "Imagen",
            render: (r) => (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setDetailId(r.id)}
                className="h-14 w-20 p-0"
                aria-label="Ver ficha de la imagen"
                title="Ver y editar la imagen"
              >
                {r.previewUrl ? (
                  <img
                    src={r.previewUrl}
                    alt={r.alt_text ?? ""}
                    loading="lazy"
                    className="h-14 w-20 rounded-md border border-border object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-20 items-center justify-center rounded-md border border-border bg-muted text-[10px] text-muted-foreground">
                    Sin vista previa
                  </div>
                )}
              </Button>
            ),
          },
          {
            key: "alt",
            header: "Descripción",
            render: (r) => (
              <div className="w-40 space-y-1 sm:w-48">
                <div
                  className="line-clamp-2 text-xs font-medium leading-snug"
                  title={r.alt_text ?? "Sin descripción"}
                >
                  {r.alt_text ?? <span className="text-muted-foreground italic">(sin descripción)</span>}
                </div>
                {r.alt_text_ai && r.alt_text_source !== "human" && (
                  <div className="line-clamp-1 text-[10px] text-muted-foreground">
                    IA: {r.alt_text_ai}
                  </div>
                )}
              </div>
            ),
          },
          {
            key: "usage",
            header: "Uso",
            render: (r) => {
              const refs = r.usageRefs ?? [];
              if (refs.length === 0) {
                return (
                  <span className="text-xs text-muted-foreground">
                    {r.usage_context
                      ? (USAGE_LABELS[r.usage_context] ?? r.usage_context)
                      : "Sin usar todavía"}
                  </span>
                );
              }
              return (
                <ul className="w-36 space-y-0.5 text-[11px] sm:w-44">
                  {refs.slice(0, 1).map((ref, i) => (
                    <li key={`${ref.role}-${ref.entityLabel}-${i}`}>
                      <span className="text-muted-foreground">
                        {ref.role} · {ref.family}
                      </span>
                      <span className="block truncate font-medium" title={ref.entityLabel}>
                        {ref.entityLabel}
                      </span>
                    </li>
                  ))}
                  {refs.length > 1 ? (
                    <li className="text-muted-foreground">
                      +{refs.length - 1} uso{refs.length === 2 ? "" : "s"}
                    </li>
                  ) : null}
                </ul>
              );
            },
          },

          {
            key: "kind",
            header: "Tipo",
            className: "hidden lg:table-cell",
            render: (r) => (
              <span className="text-xs text-muted-foreground">
                {r.kind === "image" ? "Foto" : r.kind === "video" ? "Video" : (r.kind ?? "—")}
              </span>
            ),
          },
          {
            key: "bucket",
            header: "Carpeta",
            className: "hidden xl:table-cell",
            render: (r) => (
              <code className="text-xs text-muted-foreground">{r.storage_bucket ?? "—"}</code>
            ),
          },
          {
            key: "dim",
            header: "Tamaño",
            className: "hidden xl:table-cell",
            render: (r) => (
              <span className="text-xs text-muted-foreground">
                {r.width && r.height ? `${r.width}×${r.height}` : "—"}
              </span>
            ),
          },
          { key: "status", header: "Estado", render: (r) => <StatusBadge value={r.status} /> },
          {
            key: "actions",
            header: "Acción",
            render: (r) => (
              <Button size="sm" variant="outline" onClick={() => setDetailId(r.id)}>
                <Edit3 className="size-3.5" aria-hidden />
                Editar
              </Button>
            ),
          },
        ]}
      />
      <MediaDetailsSheet mediaId={detailId} onOpenChange={(open) => !open && setDetailId(null)} />
    </>
  );
}
