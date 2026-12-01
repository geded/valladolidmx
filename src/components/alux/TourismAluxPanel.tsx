import { useMemo, useRef } from "react";
import { Compass, Sparkles } from "lucide-react";

import { TourismChip, TourismChipRow } from "@/components/omxds/TourismChip";
import { useRegisterAluxEmbedded } from "@/lib/alux/embedded-presence";

import { useAluxBrand, useBrand } from "@/lib/brand/brand-context";
import { openAluxFloating, type AluxOpenSelection } from "@/lib/alux/floating-bus";
import { askAluxWithPreferenceMemory } from "@/lib/alux/travel-preferences";
import { cn } from "@/lib/utils";
import { AluxMark } from "./AluxMark";
import { usePlanningIntent } from "@/lib/traveler/use-planning-intent";

export interface TourismAluxPanelProps {
  title: string;
  description: string;
  task: string;
  prompts?: readonly string[];
  className?: string;
  variant?: "bar" | "card";
  compact?: boolean;
  /** Lote 3J.1 · Selección estructurada que el dock consume tal cual. */
  selection?: AluxOpenSelection;
}

// Utility export is intentionally colocated with its canonical panel contract.
// eslint-disable-next-line react-refresh/only-export-components
export function buildAluxStageAwareHint(task: string, preference?: string): string {
  return [
    task,
    preference ? `Preferencia inicial: ${preference}.` : null,
    "El destino que exploro no prueba dónde estoy físicamente; las fechas de Mi Viaje tampoco.",
    "Respeta mi etapa declarada y no vuelvas a preguntarla salvo que yo la cambie.",
    "Si no puedes determinarlo, pregúntamelo.",
    "Solicita ubicación únicamente cuando ya estoy en la región, la cercanía aporta valor y te doy permiso.",
    "Explica cada recomendación y permite guardarla en Mi Viaje.",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Presencia y comportamiento únicos del concierge en superficies turísticas. */
export function TourismAluxPanel({
  title,
  description,
  task,
  prompts = [],
  className,
  variant = "bar",
  compact = false,
  selection,
}: TourismAluxPanelProps) {
  const brand = useBrand();
  const alux = useAluxBrand();
  const { intent, updateIntent } = usePlanningIntent();
  const ref = useRef<HTMLElement | null>(null);
  useRegisterAluxEmbedded(ref);
  /* Lote 3G · sin pistas duplicadas: las sugerencias de la plantilla no
     pueden repetir las dos pistas base (clave React duplicada). */
  const chips = useMemo(
    () =>
      Array.from(
        new Set<string>([
          ...(intent?.declaredStage
            ? []
            : [alux.copy("planningPrompt"), alux.copy("onsitePrompt")]),
          ...prompts,
        ]),
      ),
    [alux, prompts, intent?.declaredStage],
  );
  const ask = async (preference?: string) => {
    const stage =
      preference === alux.copy("onsitePrompt")
        ? "en_region"
        : preference === alux.copy("planningPrompt")
          ? "planeando"
          : null;
    if (stage) await updateIntent((previous) => ({ ...previous, declaredStage: stage }));
    askAluxWithPreferenceMemory({
      surface: "tourism-alux-panel",
      hint: buildAluxStageAwareHint(task, preference),
      ...(preference ? { prompt: preference } : {}),
      ...(selection ? { selection } : {}),
    });
  };

  return (
    <section
      ref={ref}
      data-alux-embedded="panel"
      className={cn(
        /* Lote 3G.1 · presencia secundaria: superficie clara con acento de
           marca en lugar de una masa de color, altura y padding reducidos. */
        "rounded-2xl border border-alux/25 border-l-2 border-l-alux/70 bg-alux-surface",
        compact ? "px-3 py-2.5" : "px-3.5 py-3",
        className,
      )}
      aria-label={`${brand.conciergeName}, concierge IA`}
    >
      <div
        className={cn(
          "grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-2",
          variant === "bar" && "lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-4",
        )}
      >
        <div className="flex min-w-0 items-center gap-2 lg:pr-3">
          <AluxMark
            family="avatar"
            size={28}
            className="size-7 shrink-0 lg:size-8"
            decorative
            loading="eager"
          />
          <div className="min-w-0">
            <h2 className="truncate font-display text-sm leading-tight text-alux-accent">
              {brand.conciergeName}
            </h2>
            <p className="text-[10.5px] leading-tight text-muted-foreground">
              {alux.copy("shortDescriptor")}
            </p>
          </div>
        </div>

        {/* `min-w-0`: la fila de sugerencias hace scroll horizontal interno y
            no debe ensanchar la rejilla ni la página en móvil. */}
        <div className="col-span-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <p className="line-clamp-1 max-w-2xl text-[13px] font-medium leading-snug text-foreground">
            {title}
          </p>
          <p className="sr-only">{description}</p>
          <TourismChipRow
            label={`Pistas para ${brand.conciergeName}`}
            behavior="rail"
            className="mt-1.5 lg:mt-1"
          >
            {chips.map((prompt) => (
              <TourismChip key={prompt} scheme="surface" size="xs" onClick={() => ask(prompt)}>
                {prompt}
              </TourismChip>
            ))}
          </TourismChipRow>
        </div>

        <button
          type="button"
          onClick={() => ask()}
          className="relative col-start-2 row-start-1 inline-flex h-9 w-auto shrink-0 items-center justify-center gap-1.5 justify-self-end rounded-pill lg:col-start-3 lg:justify-self-start border border-alux/40 bg-alux-surface px-3.5 text-[13px] font-semibold text-alux-accent transition-colors hover:bg-alux/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-alux-ring focus-visible:ring-offset-2 after:absolute after:inset-x-0 after:top-1/2 after:h-11 after:-translate-y-1/2 after:content-['']"
        >
          {variant === "card" ? (
            <Sparkles className="size-3.5" aria-hidden />
          ) : (
            <Compass className="size-3.5" aria-hidden />
          )}
          {alux.copy("planCta")}
        </button>
      </div>
    </section>
  );
}
