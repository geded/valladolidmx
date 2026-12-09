/** Place photos use the shared CMS panels and Studio upload authority, not another uploader. */
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookImage, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import {
  MediaPickerDialog,
  type PickedMedia,
} from "@/components/experience-builder/MediaPickerDialog";
import { SinglePanel, GalleryPanel } from "@/components/cms/MediaUploadPanels";
import { Button } from "@/components/ui/button";
import { uploadStudioMediaViaServer } from "@/lib/experience-builder/studio-media.functions";
import { validateUploadRights, type MediaRightsInput } from "@/lib/experience-builder/media-rights";
import { prepareImageForIngest } from "@/lib/cms/image-upload";
import { deriveVariantsInBackground } from "@/lib/media/derive-on-upload-browser";
import {
  attachPlaceMedia,
  deletePlaceMediaAsset,
  detachPlaceMedia,
  reorderPlaceMedia,
} from "@/lib/places/places-cms.functions";
import { PlaceSection } from "./PlaceSection";
import { friendlyError } from "@/lib/ui/friendly-error";

export interface PlaceMediaRow {
  id: string;
  media_asset_id: string;
  role: string;
  sort_order: number;
}
export interface PlaceMediaAsset {
  id: string;
  storage_path: string;
  alt_text: string | null;
  previewUrl?: string | null;
  review_state: string | null;
  status: string | null;
  metadata?: {
    temporary_placeholder?: boolean;
    generated_ai?: boolean;
    ai_generated?: boolean;
    rights?: { nature?: string };
  } | null;
  is_demo_seed?: boolean | null;
  demo_seed_batch?: string | null;
}
interface Props {
  placeId: string;
  media: PlaceMediaRow[];
  assets: PlaceMediaAsset[];
  onChanged: () => void;
}
export function PlaceMediaPanel({ placeId, media, assets, onChanged }: Props) {
  const [picker, setPicker] = useState<null | "cover" | "gallery">(null);
  const attachFn = useServerFn(attachPlaceMedia);
  const detachFn = useServerFn(detachPlaceMedia);
  const reorderFn = useServerFn(reorderPlaceMedia);
  const deleteFn = useServerFn(deletePlaceMediaAsset);
  const uploadFn = useServerFn(uploadStudioMediaViaServer);
  const byId = new Map(assets.map((a) => [a.id, a]));
  const cover = media.find((m) => m.role === "cover") ?? null;
  const gallery = media
    .filter((m) => m.role !== "cover")
    .sort((a, b) => a.sort_order - b.sort_order);
  const panelRow = (row: PlaceMediaRow) => {
    const asset = byId.get(row.media_asset_id);
    return {
      id: row.id,
      previewUrl: asset?.previewUrl ?? null,
      alt: asset?.alt_text ?? "Foto del lugar",
    };
  };
  const attach = useMutation({
    mutationFn: (args: { mediaAssetId: string; role: "cover" | "gallery" }) =>
      attachFn({ data: { place_id: placeId, media_asset_id: args.mediaAssetId, role: args.role } }),
    onSuccess: () => {
      onChanged();
      toast.success("Imagen vinculada al lugar.");
    },
    onError: (e) => toast.error(friendlyError(e, "No se pudo vincular la imagen.")),
  });
  const detach = useMutation({
    mutationFn: (id: string) => detachFn({ data: { place_id: placeId, media_id: id } }),
    onSuccess: () => {
      onChanged();
      toast.success("Foto quitada del lugar; el original se conserva en la Biblioteca.");
    },
    onError: (e) => toast.error(friendlyError(e, "No se pudo quitar la foto.")),
  });
  const remove = useMutation({
    mutationFn: (row: PlaceMediaRow) =>
      deleteFn({
        data: { place_id: placeId, media_id: row.id, media_asset_id: row.media_asset_id },
      }),
    onSuccess: () => {
      onChanged();
      toast.success("Foto temporal borrada.");
    },
    onError: (e) =>
      toast.error(friendlyError(e, "No se pudo borrar; las fotos oficiales se conservan.")),
  });
  const reorder = useMutation({
    mutationFn: (ids: string[]) =>
      reorderFn({ data: { place_id: placeId, ordered_media_ids: ids } }),
    onSuccess: onChanged,
    onError: (e) => toast.error(friendlyError(e, "No se pudo reordenar.")),
  });
  const upload = useMutation({
    mutationFn: async (args: {
      files: File[];
      role: "cover" | "gallery";
      rights?: MediaRightsInput;
    }) => {
      const rights = args.rights;
      if (!rights || validateUploadRights(rights))
        throw new Error("Confirma la autoría y los derechos antes de subir.");
      let ok = 0;
      let pending = 0;
      const errors: string[] = [];
      for (const file of args.files) {
        try {
          const prepared = await prepareImageForIngest(file);
          const bytes = new Uint8Array(await prepared.file.arrayBuffer());
          let binary = "";
          for (let i = 0; i < bytes.length; i += 32768)
            binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
          const registered = await uploadFn({
            data: {
              placeId,
              filename: prepared.file.name,
              mime: prepared.file.type,
              sizeBytes: prepared.file.size,
              bytesBase64: btoa(binary),
              rights,
              ...(prepared.width && prepared.height
                ? { width: prepared.width, height: prepared.height }
                : {}),
            },
          });
          deriveVariantsInBackground(prepared.file, registered);
          // Generated/conceptual content stays in the library, never replaces a real photo.
          if (registered.reviewState !== "approved") {
            pending++;
            continue;
          }
          await attachFn({
            data: { place_id: placeId, media_asset_id: registered.id, role: args.role },
          });
          ok++;
        } catch (e) {
          errors.push(`${file.name}: ${friendlyError(e, "No se pudo subir la foto.")}`);
        }
      }
      return { ok, pending, errors };
    },
    onSuccess: (res) => {
      onChanged();
      if (res.ok)
        toast.success(`${res.ok} foto${res.ok > 1 ? "s" : ""} guardada${res.ok > 1 ? "s" : ""}.`);
      if (res.pending)
        toast.message(
          `${res.pending} imagen${res.pending > 1 ? "es" : ""} conceptual${res.pending > 1 ? "es" : ""} en la Biblioteca; no sustituye${res.pending > 1 ? "n" : ""} fotografías reales.`,
        );
      for (const error of res.errors) toast.error(error);
    },
    onError: (e) => toast.error(friendlyError(e, "No se pudo subir la foto.")),
  });
  const move = (id: string, delta: number) => {
    const next = [...gallery];
    const index = next.findIndex((r) => r.id === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= next.length) return;
    const item = next[index];
    if (!item) return;
    next.splice(index, 1);
    next.splice(target, 0, item);
    reorder.mutate(next.map((r) => r.id));
  };
  const pick = (role: "cover" | "gallery") => (picked: PickedMedia) => {
    if (
      picked.reviewState !== "approved" ||
      picked.nature === "ai_generated" ||
      picked.nature === "conceptual"
    ) {
      toast.error("Elige una fotografía real aprobada para este lugar.");
      return;
    }
    attach.mutate({ mediaAssetId: picked.id, role });
    setPicker(null);
  };
  return (
    <PlaceSection
      id="place-media"
      title="Fotos"
      description="Portada y galería del lugar. Las fotografías anteriores se conservan en la Biblioteca."
    >
      <div className="min-w-0 space-y-4 md:col-span-2">
        <SinglePanel
          title="Portada"
          subtitle="Fotografía real del lugar."
          role="hero"
          media={cover ? panelRow(cover) : null}
          requireRights
          onUpload={(file, rights) =>
            upload.mutate({ files: [file], role: "cover", ...(rights ? { rights } : {}) })
          }
          onRemove={(id) => detach.mutate(id)}
          uploading={upload.isPending}
          error={null}
          aspect="h-52 w-full object-cover"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={upload.isPending}
          onClick={() => setPicker("cover")}
        >
          <BookImage className="size-4" />
          Portada desde Biblioteca
        </Button>
        <GalleryPanel
          subtitle="Fotografías del lugar."
          items={gallery.map(panelRow)}
          requireRights
          onUpload={(files, rights) =>
            upload.mutate({ files, role: "gallery", ...(rights ? { rights } : {}) })
          }
          onRemove={(id) => detach.mutate(id)}
          onMove={move}
          uploading={upload.isPending}
          error={null}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={upload.isPending}
          onClick={() => setPicker("gallery")}
        >
          <BookImage className="size-4" />
          Galería desde Biblioteca
        </Button>
        <ul className="space-y-2">
          {media.map((row) => {
            const asset = byId.get(row.media_asset_id);
            const meta = asset?.metadata;
            const temporary =
              meta?.temporary_placeholder ||
              meta?.generated_ai ||
              meta?.ai_generated ||
              meta?.rights?.nature === "ai_generated";
            return (
              <li key={row.id} className="flex min-w-0 items-center justify-between gap-2 text-xs">
                <span className="min-w-0 break-words">
                  {asset?.alt_text || "Foto del lugar"} ·{" "}
                  {temporary
                    ? "Temporal · IA"
                    : asset?.review_state === "approved"
                      ? "Aprobada"
                      : "Pendiente de aprobación"}
                </span>
                {temporary ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    title="Borrar foto temporal"
                    aria-label="Borrar foto temporal"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(row)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
      <MediaPickerDialog
        open={picker !== null}
        role={picker === "cover" ? "hero" : "gallery"}
        onClose={() => setPicker(null)}
        onPick={pick(picker === "cover" ? "cover" : "gallery")}
      />
    </PlaceSection>
  );
}
