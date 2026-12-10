import { useEffect, useRef, useState, type ElementType } from "react";
import { cn } from "@/lib/utils";

/**
 * Texto largo con «Ver más» discreto. Recorta a `lines` líneas y sólo
 * muestra el botón cuando el texto realmente no cabe, para conservar la
 * geometría aprobada de cada plantilla.
 */
export function ExpandableText({
  children,
  lines = 3,
  as: Tag = "p",
  className,
  buttonClassName,
}: {
  children: React.ReactNode;
  lines?: number;
  as?: ElementType;
  className?: string;
  buttonClassName?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      if (open) return;
      setOverflows(el.scrollHeight - el.clientHeight > 1);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, children, lines]);

  const clampStyle = open
    ? undefined
    : ({
        display: "-webkit-box",
        WebkitBoxOrient: "vertical",
        WebkitLineClamp: lines,
        overflow: "hidden",
      } as const);

  return (
    <>
      <Tag ref={ref} className={className} style={clampStyle}>
        {children}
      </Tag>
      {overflows || open ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen((v) => !v);
          }}
          className={cn(
            "mt-1 inline-block text-[12px] font-medium underline underline-offset-4 opacity-80 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            buttonClassName,
          )}
        >
          {open ? "Ver menos" : "Ver más"}
        </button>
      ) : null}
    </>
  );
}
