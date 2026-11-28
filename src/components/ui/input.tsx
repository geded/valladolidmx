import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Campo compartido. En campos numéricos conserva lo escrito mientras se edita
 * (se puede borrar todo y escribir «8» sin que regrese el «1» o el «0»),
 * selecciona el número al tocarlo y al salir muestra el valor guardado.
 */
const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, value, onChange, onFocus, onBlur, ...props }, ref) => {
    const numeric = type === "number" && value !== undefined;
    const [draft, setDraft] = React.useState<string | null>(null);
    const shown = numeric && draft !== null ? draft : value;
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        value={shown}
        onFocus={(e) => {
          if (numeric) { setDraft(String(value ?? "")); e.currentTarget.select(); }
          onFocus?.(e);
        }}
        onChange={(e) => {
          if (numeric) {
            setDraft(e.target.value);
            if (e.target.value === "") return; // vacío mientras escribe: no forzar 0/1
          }
          onChange?.(e);
        }}
        onBlur={(e) => {
          if (numeric) setDraft(null);
          onBlur?.(e);
        }}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
