import { decodeSlotMedia } from "@/lib/media/slot-media";
import type { EditorialMedia } from "@/components/omxds/editorial-media";
import type { CompositionTree } from "@/lib/experience-builder/composition-tree";

/** Read only the saved experience listing block; never replace its tree or editorial state. */
export function experienceCatalogConfig(
  tree: CompositionTree | null | undefined,
): Record<string, unknown> | null {
  const walk = (nodes: CompositionTree["root"]["children"]): Record<string, unknown> | null => {
    for (const node of nodes) {
      if (node.hidden) continue;
      if (node.type === "vmx.listing.premium-g5" && node.config["family"] === "experiencias")
        return node.config;
      const found = node.children ? walk(node.children) : null;
      if (found) return found;
    }
    return null;
  };
  return tree ? walk(tree.root.children) : null;
}

export function experienceCatalogHero(config: Record<string, unknown> | null | undefined): {
  media: EditorialMedia | null;
  credit: string | null;
} {
  const slot = decodeSlotMedia(config?.["hero_media_url"]);
  if (!slot.src) return { media: null, credit: null };
  return {
    media: {
      url: slot.src,
      alt:
        slot.alt ??
        (typeof config?.["hero_media_alt"] === "string"
          ? config["hero_media_alt"]
          : "Experiencias del Oriente Maya"),
      focal: { x: slot.focalX, y: slot.focalY },
    },
    credit: slot.credit,
  };
}
