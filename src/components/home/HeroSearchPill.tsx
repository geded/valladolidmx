/**
 * HeroSearchPill — Buscador Airbnb-style para el Hero de Home.
 *
 * Píldora horizontal con 2 segmentos (Destino → Categoría) y botón lupa.
 * Cada segmento abre un Popover con la lista de opciones. Al enviar, navega
 * a la ruta canónica del Navigation Blueprint:
 *   /oriente-maya/:destino/:categoria
 * Si sólo se elige destino → /oriente-maya/:destino
 * Si sólo categoría (sin destino) → /oriente-maya (con hint futura).
 *
 * Lote 3E — Las categorías provienen del CMS (`business_categories`
 * publicadas y destacadas en Home); sin resultado, el selector muestra su
 * estado vacío honesto. Nunca un fixture en ejecución pública.
 */
import type { ReactNode } from "react";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, MapPin, Compass, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { usePublishedDestinations } from "@/lib/destinations/destination-labels";
import { useHomeFeaturedCategories } from "@/lib/cms/home-featured-categories-query";
import { cn } from "@/lib/utils";

export interface HeroSearchOption {
  slug: string;
  name: string;
  hint?: string;
}

type Option = HeroSearchOption;

export interface HeroSearchPillProps {
  destinoLabel?: string;
  destinoPlaceholder?: string;
  categoriaLabel?: string;
  categoriaPlaceholder?: string;
  submitLabel?: string;
  align?: "left" | "center" | "right";
  maxWidth?: "sm" | "md" | "lg" | "xl" | "full";
  /**
   * Opciones explícitas de la superficie consumidora. Sin override, el
   * buscador sigue leyendo destinos y categorías publicados en el CMS.
   */
  destinoOptionsOverride?: readonly Option[];
  /** Optional controlled selection; absent preserves Home and Studio behavior. */
  selectedDestino?: Option | null;
  categoriaOptionsOverride?: readonly Option[];
  /** Notifica la selección para superficies que filtran en la misma página. */
  onDestinoChange?: (option: Option | null) => void;
  onCategoriaChange?: (option: Option | null) => void;
  /** Segmentos adicionales dentro de la misma píldora (ej. fecha, viajeros). */
  extraSegments?: ReactNode;
  /** Sustituye la navegación canónica cuando la búsqueda ocurre en la página. */
  onSubmitSearch?: (selection: { destino: Option | null; categoria: Option | null }) => void;
}

export function HeroSearchPill({
  destinoLabel = "Destino",
  destinoPlaceholder = "¿A dónde vas?",
  categoriaLabel = "Categoría",
  categoriaPlaceholder = "¿Qué buscas?",
  submitLabel = "Buscar",
  align = "left",
  maxWidth = "xl",
  destinoOptionsOverride,
  selectedDestino,
  categoriaOptionsOverride,
  onDestinoChange,
  onCategoriaChange,
  extraSegments,
  onSubmitSearch,
}: HeroSearchPillProps) {
  const navigate = useNavigate();
  // Lote 3B — Los destinos del buscador provienen del CMS publicado.
  const { data: publishedDestinations } = usePublishedDestinations();
  const destinoOptions: Option[] =
    destinoOptionsOverride?.slice() ??
    (publishedDestinations ?? []).map((d) => ({
      slug: d.slug,
      name: d.name,
      ...(d.tagline ? { hint: d.tagline } : {}),
    }));
  // Lote 3E — Las categorías del buscador provienen del CMS publicado.
  const { data: publishedCategories } = useHomeFeaturedCategories();
  const categoriaOptions: Option[] =
    categoriaOptionsOverride?.slice() ??
    (publishedCategories ?? []).map((c) => ({
      slug: c.slug,
      name: c.name,
      ...(c.description ? { hint: c.description } : {}),
    }));
  const [localDestino, setDestino] = useState<Option | null>(null);
  const destino = selectedDestino === undefined ? localDestino : selectedDestino;
  const [categoria, setCategoria] = useState<Option | null>(null);
  const [openDestino, setOpenDestino] = useState(false);
  const [openCategoria, setOpenCategoria] = useState(false);

  const wrapperJustify =
    align === "center" ? "justify-center" : align === "right" ? "justify-end" : "justify-start";
  const maxWidthClass =
    maxWidth === "sm"
      ? "max-w-sm"
      : maxWidth === "md"
        ? "max-w-md"
        : maxWidth === "lg"
          ? "max-w-lg"
          : maxWidth === "full"
            ? "max-w-none"
            : "max-w-2xl";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    /* Superficies que filtran en la misma página resuelven su propia
       búsqueda; el resto conserva la navegación canónica del Blueprint. */
    if (onSubmitSearch) {
      onSubmitSearch({ destino, categoria });
      return;
    }
    if (destino && categoria) {
      navigate({
        to: "/oriente-maya/$destino/$categoria",
        params: { destino: destino.slug, categoria: categoria.slug },
      });
      return;
    }
    if (destino) {
      navigate({ to: "/oriente-maya/$destino", params: { destino: destino.slug } });
      return;
    }
    if (!destino) {
      setOpenDestino(true);
      return;
    }
    navigate({ to: "/oriente-maya" });
  };

  const hasExtras = Boolean(extraSegments);

  return (
    <form
      role="search"
      aria-label="Buscador principal"
      onSubmit={handleSubmit}
      className={cn("flex w-full", wrapperJustify)}
    >
      <div
        className={cn(
          "w-full min-w-0 items-center gap-1 rounded-3xl bg-white p-1 shadow-[0_8px_28px_-10px_rgba(0,0,0,0.32)] ring-1 ring-black/5 backdrop-blur-sm",
          hasExtras
            ? /* Con segmentos adicionales la píldora fluye en varias líneas
                 y sólo se vuelve una sola fila cuando hay ancho real. */
              "flex flex-wrap gap-1"
            : "grid grid-cols-[minmax(0,1fr)_2.75rem_2.75rem] rounded-full sm:flex sm:flex-row sm:gap-0",
          maxWidthClass,
        )}
      >
        {/* Segmento: Destino */}
        <Popover open={openDestino} onOpenChange={setOpenDestino}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`${destinoLabel}: ${destino?.name ?? destinoPlaceholder}`}
              className={cn(
                "group relative flex min-h-12 min-w-0 items-center gap-2 rounded-full px-3 py-1 text-left transition-colors sm:flex-[1.12] sm:px-3 sm:py-1.5",
                hasExtras && "!w-[calc(50%-0.5rem)] !flex-none",
                "hover:bg-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                openDestino && "bg-muted/70",
              )}
            >
              <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground sm:text-[10px] sm:tracking-[0.14em]">
                  {destinoLabel}
                </span>
                <span
                  className={cn(
                    "truncate text-xs sm:text-[13px]",
                    destino ? "font-medium text-foreground" : "text-muted-foreground/80",
                  )}
                >
                  {destino?.name ?? destinoPlaceholder}
                </span>
              </span>
              <ChevronDown
                className="ml-auto hidden size-3.5 shrink-0 text-muted-foreground/70 sm:block"
                aria-hidden
              />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 p-1.5">
            <OptionList
              options={destinoOptions}
              selected={destino?.slug}
              onSelect={(opt) => {
                setDestino(opt);
                onDestinoChange?.(opt);
                setOpenDestino(false);
                if (!categoria) setTimeout(() => setOpenCategoria(true), 80);
              }}
              emptyLabel="Sin destinos disponibles"
            />
          </PopoverContent>
        </Popover>

        {/* Divisor */}
        <div aria-hidden className="my-auto hidden h-6 w-px shrink-0 bg-border/70 sm:block" />

        {/* Segmento: Categoría */}
        <Popover open={openCategoria} onOpenChange={setOpenCategoria}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`${categoriaLabel}: ${categoria?.name ?? categoriaPlaceholder}`}
              className={cn(
                "group relative flex size-11 min-h-11 min-w-11 items-center justify-center rounded-full border border-border/70 p-0 text-left transition-colors sm:flex sm:min-h-12 sm:min-w-0 sm:flex-1 sm:justify-start sm:gap-2 sm:border-0 sm:px-3 sm:py-1.5",
                hasExtras &&
                  "!size-auto min-h-12 !w-[calc(50%-0.5rem)] !flex-none min-w-0 justify-start gap-2 border-0 px-3 py-1.5",
                "hover:bg-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                openCategoria && "bg-muted/70",
              )}
            >
              <Compass className="size-4 shrink-0 text-primary" aria-hidden />
              <span
                className={cn("hidden min-w-0 flex-col leading-tight sm:flex", hasExtras && "flex")}
              >
                <span className="text-[9px] font-semibold uppercase tracking-[0.13em] text-muted-foreground sm:text-[10px] sm:tracking-[0.14em]">
                  {categoriaLabel}
                </span>
                <span
                  className={cn(
                    "truncate text-xs sm:text-[13px]",
                    categoria ? "font-medium text-foreground" : "text-muted-foreground/80",
                  )}
                >
                  {categoria?.name ?? categoriaPlaceholder}
                </span>
              </span>
              <ChevronDown
                className="ml-auto hidden size-3.5 shrink-0 text-muted-foreground/70 sm:block"
                aria-hidden
              />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 p-1.5">
            <OptionList
              options={categoriaOptions}
              selected={categoria?.slug}
              onSelect={(opt) => {
                setCategoria(opt);
                onCategoriaChange?.(opt);
                setOpenCategoria(false);
              }}
              emptyLabel="Sin categorías disponibles"
            />
          </PopoverContent>
        </Popover>

        {/* Segmentos adicionales de la superficie consumidora (misma píldora) */}
        {extraSegments}

        {/* Botón lupa */}
        <button
          type="submit"
          aria-label={submitLabel}
          className={cn(
            "inline-flex size-11 min-h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary p-0 text-primary-foreground shadow-md",
            "sm:ml-1 sm:w-auto sm:px-3 sm:py-0",
            hasExtras && "size-auto min-h-11 w-full basis-full px-4 py-2 sm:ml-0 sm:w-full",
            "transition-all hover:brightness-110 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
          )}
        >
          <Search className="size-4" aria-hidden />
          <span
            className={cn(
              "sr-only text-sm font-semibold sm:not-sr-only",
              hasExtras && "not-sr-only",
            )}
          >
            {submitLabel}
          </span>
        </button>
      </div>
    </form>
  );
}

function OptionList({
  options,
  selected,
  onSelect,
  emptyLabel,
}: {
  options: Option[];
  selected?: string;
  onSelect: (opt: Option) => void;
  emptyLabel: string;
}) {
  if (options.length === 0) {
    return <div className="p-3 text-sm text-muted-foreground">{emptyLabel}</div>;
  }
  return (
    <ul className="max-h-72 overflow-y-auto">
      {options.map((opt) => {
        const isActive = opt.slug === selected;
        return (
          <li key={opt.slug}>
            <button
              type="button"
              onClick={() => onSelect(opt)}
              className={cn(
                "flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left transition-colors",
                "hover:bg-muted focus:outline-none focus-visible:bg-muted",
                isActive && "bg-muted",
              )}
            >
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium text-foreground">{opt.name}</span>
                {opt.hint ? (
                  <span className="truncate text-xs text-muted-foreground">{opt.hint}</span>
                ) : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
