/** Shared server contract + per-day feedback; unsaved hours use the CMS draft authority. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "@/lib/toast";
import { setPlaceHoursCms } from "@/lib/places/places-cms.functions";
import {
  PLACE_WEEKDAYS,
  placeHoursErrors,
  sanitizePlaceHoursDraft,
  type PlaceHoursRow,
} from "@/lib/places/places-cms-contracts";
import { localDraftKey, sameDraftValues } from "@/lib/cms/local-draft";
import { useLocalFormDraft } from "@/lib/cms/use-local-form-draft";
import { Button } from "@/components/ui/button";
import { PlaceSection, inputClass } from "./PlaceSection";
import { friendlyError } from "@/lib/ui/friendly-error";

export type HoursRow = PlaceHoursRow;
interface Props {
  placeId: string;
  initial: HoursRow[];
  onSaved?: () => void;
}
function week(initial: HoursRow[]): HoursRow[] {
  return PLACE_WEEKDAYS.map((_, day) => {
    const row = initial.find((r) => r.day_of_week === day);
    return {
      day_of_week: day,
      is_closed: row?.is_closed ?? true,
      opens_at: row?.opens_at?.slice(0, 5) ?? null,
      closes_at: row?.closes_at?.slice(0, 5) ?? null,
      notes: row?.notes ?? null,
    };
  });
}
export function PlaceHoursPanel({ placeId, initial, onSaved }: Props) {
  const baseline = useMemo(() => week(initial), [initial]);
  const baselineRef = useRef(baseline);
  const [rows, setRows] = useState<HoursRow[]>(baseline);
  const [attempted, setAttempted] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const hydrated = useRef<string | null>(null);
  const saveFn = useServerFn(setPlaceHoursCms);
  const draft = useLocalFormDraft({
    key: localDraftKey("place-hours", placeId),
    value: rows,
    isDirty: (v) => !sameDraftValues(v, baselineRef.current),
    sanitize: sanitizePlaceHoursDraft,
  });
  const take = draft.take;
  useEffect(() => {
    hydrated.current = placeId;
    const saved = baselineRef.current;
    setRows(take(saved) ?? saved);
    return () => {
      hydrated.current = null;
    };
  }, [placeId, take]);
  useEffect(() => {
    if (hydrated.current !== placeId) return;
    if (sameDraftValues(baselineRef.current, baseline)) return;
    // A photo refresh must not overwrite an unsaved timetable.
    setRows((current) => (sameDraftValues(current, baselineRef.current) ? baseline : current));
    baselineRef.current = baseline;
  }, [baseline, placeId, take]);
  const errors = placeHoursErrors(rows);
  const save = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          place_id: placeId,
          hours: rows.map((r) => ({
            ...r,
            opens_at: r.is_closed ? null : r.opens_at,
            closes_at: r.is_closed ? null : r.closes_at,
          })),
        },
      }),
    onSuccess: () => {
      baselineRef.current = rows;
      draft.clear();
      setFailure(null);
      setAttempted(false);
      toast.success("Horarios guardados.");
      onSaved?.();
    },
    onError: (e) => {
      const message = friendlyError(
        e,
        "No se pudieron guardar los horarios. Lo escrito se conserva; vuelve a intentarlo.",
      );
      setFailure(message);
      toast.error(message);
    },
  });
  const submit = () => {
    setAttempted(true);
    setFailure(null);
    const first = errors.values().next().value;
    if (first) {
      toast.error(first);
      return;
    }
    save.mutate();
  };
  const update = (day: number, patch: Partial<HoursRow>) => {
    setRows((prev) => prev.map((r) => (r.day_of_week === day ? { ...r, ...patch } : r)));
    setFailure(null);
  };
  return (
    <PlaceSection
      id="place-hours"
      title="Horarios de visita"
      description="Marca los días cerrados o define apertura y cierre en formato de 24 horas."
      actions={
        <Button type="button" size="sm" disabled={save.isPending} onClick={submit}>
          {save.isPending ? "Guardando…" : "Guardar horarios"}
        </Button>
      }
    >
      <ul className="space-y-2 md:col-span-2">
        {rows.map((row) => {
          const error = attempted ? errors.get(row.day_of_week) : null;
          return (
            <li
              key={row.day_of_week}
              className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <span className="w-28 shrink-0 text-xs font-medium">
                  {PLACE_WEEKDAYS[row.day_of_week]}
                </span>
                <label className="inline-flex min-h-11 items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={row.is_closed}
                    disabled={save.isPending}
                    onChange={(e) => update(row.day_of_week, { is_closed: e.target.checked })}
                  />
                  Cerrado
                </label>
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <label className="sr-only" htmlFor={`opens-${row.day_of_week}`}>
                    Apertura {PLACE_WEEKDAYS[row.day_of_week]}
                  </label>
                  <input
                    id={`opens-${row.day_of_week}`}
                    type="time"
                    disabled={row.is_closed || save.isPending}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `hours-error-${row.day_of_week}` : undefined}
                    value={row.opens_at ?? ""}
                    onChange={(e) => update(row.day_of_week, { opens_at: e.target.value || null })}
                    className={`${inputClass} min-w-0 max-w-[9rem] disabled:opacity-50`}
                  />
                  <span aria-hidden className="text-xs text-muted-foreground">
                    a
                  </span>
                  <label className="sr-only" htmlFor={`closes-${row.day_of_week}`}>
                    Cierre {PLACE_WEEKDAYS[row.day_of_week]}
                  </label>
                  <input
                    id={`closes-${row.day_of_week}`}
                    type="time"
                    disabled={row.is_closed || save.isPending}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `hours-error-${row.day_of_week}` : undefined}
                    value={row.closes_at ?? ""}
                    onChange={(e) => update(row.day_of_week, { closes_at: e.target.value || null })}
                    className={`${inputClass} min-w-0 max-w-[9rem] disabled:opacity-50`}
                  />
                </div>
              </div>
              {error ? (
                <p
                  id={`hours-error-${row.day_of_week}`}
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {error}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
      {failure ? (
        <p role="alert" className="text-sm text-destructive md:col-span-2">
          {failure}
        </p>
      ) : null}
    </PlaceSection>
  );
}
