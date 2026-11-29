import * as React from "react";

import { cn } from "@/lib/utils";

type InputProps = React.ComponentProps<"input">;

/**
 * Comportamiento numérico compartido (toda la plataforma).
 * Se muestra como texto con teclado numérico porque Safari/iPhone deja pegado
 * el «0» o el «1» en los campos `type="number"` y no permite seleccionarlos:
 * - al tocar, selecciona el número para reemplazarlo;
 * - mientras escribes se puede dejar vacío (no regresa a 0/1);
 * - se quitan los ceros de adelante («06» → «6»);
 * - al salir muestra el valor guardado.
 */
function useNumericBehavior(props: InputProps): InputProps {
  const { type, value, onChange, onFocus, onBlur, min, step, ...rest } = props;
  const numeric = type === "number";
  const [draft, setDraft] = React.useState<string | null>(null);
  const justFocused = React.useRef(false);
  const focusValue = React.useRef<string | null>(null);
  if (!numeric) return props;
  const decimals = true; // se aceptan decimales siempre; el teclado sigue al `step`
  const intKeyboard = step !== undefined && step !== "any" && Number.isInteger(Number(step));
  const allowNeg = min === undefined || Number(min) < 0;
  const clean = (raw: string) => {
    let v = raw.replace(",", ".").replace(decimals ? /[^0-9.\-]/g : /[^0-9\-]/g, "");
    const neg = allowNeg && v.startsWith("-");
    v = v.replace(/-/g, "");
    if (decimals) { const [a, ...b] = v.split("."); v = b.length ? `${a}.${b.join("")}` : (a ?? ""); }
    v = v.replace(/^0+(?=\d)/, "");
    return (neg ? "-" : "") + v;
  };
  const shown = draft !== null ? draft : value === undefined || value === null ? undefined : String(value);
  return {
    ...rest,
    type: "text",
    inputMode: rest.inputMode ?? (intKeyboard && !allowNeg ? "numeric" : "decimal"),
    ...(min !== undefined ? { "data-min": String(min) } : {}),
    autoComplete: rest.autoComplete ?? "off",
    ...(shown !== undefined ? { value: shown } : {}),
    onFocus: (e) => {
      if (value !== undefined) setDraft(String(value ?? ""));
      const el = e.currentTarget;
      justFocused.current = true;
      focusValue.current = e.currentTarget.value;
      window.setTimeout(() => { try { el.select(); } catch { /* noop */ } }, 0);
      onFocus?.(e);
    },
    onChange: (e) => {
      let raw = e.target.value;
      // Primer dígito tras tocar el campo: reemplaza el número (aunque el
      // celular no haya respetado la selección), en vez de quedar «18» o «06».
      const before = focusValue.current;
      focusValue.current = null;
      if (before !== null && before !== "" && raw.length > before.length) {
        if (raw.startsWith(before)) raw = raw.slice(before.length);
        else if (raw.endsWith(before)) raw = raw.slice(0, raw.length - before.length);
      }
      const v = clean(raw);
      if (v !== e.target.value) e.target.value = v;
      setDraft(v);
      if (v === "" || v === "-" || v.endsWith(".")) return; // escribiendo: no forzar 0/1
      onChange?.(e);
    },
    onMouseUp: (e) => {
      // El toque que dio el foco no debe quitar la selección del número.
      if (justFocused.current) { e.preventDefault(); justFocused.current = false; }
      rest.onMouseUp?.(e);
    },
    onBlur: (e) => {
      focusValue.current = null;
      // Campo vaciado: al salir se avisa el vacío (p. ej. «sin límite»),
      // igual que un campo numérico nativo; mientras se escribe no se fuerza 0.
      if (draft === "" && value !== undefined && value !== null && String(value) !== "") {
        e.currentTarget.value = "";
        onChange?.(e as unknown as React.ChangeEvent<HTMLInputElement>);
      }
      setDraft(null);
      onBlur?.(e);
    },
  };
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, ...props }, ref) => {
  const p = useNumericBehavior(props);
  return (
    <input
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className,
      )}
      ref={ref}
      {...p}
    />
  );
});
Input.displayName = "Input";

/** Mismo comportamiento numérico para campos con estilo propio (sin clases base). */
const NumberInput = React.forwardRef<HTMLInputElement, InputProps>((props, ref) => {
  const p = useNumericBehavior({ ...props, type: "number" });
  return <input ref={ref} {...p} />;
});
NumberInput.displayName = "NumberInput";

export { Input, NumberInput };
