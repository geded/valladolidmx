import { useEffect, useId, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Check, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import {
  listExperienceAgenda,
  markExperienceArrival,
} from "@/lib/commerce/experience-arrival.functions";
import {
  canMarkExperienceArrival,
  experiencePassFolio,
  experienceArrivalError,
  type ExperienceAgendaRow,
} from "@/lib/commerce/experience-arrival";
import { portalErrorMessage } from "@/lib/portal/error-messages";
import { toast } from "@/lib/toast";
import { meridaToday } from "@/lib/time/merida";

const STATUS: Record<string, string> = {
  paid: "Confirmada",
  fulfilled: "Cumplida",
  cancelled: "Cancelada",
  refunded: "Reembolsada",
  awaiting_payment: "Pendiente de pago",
  draft: "Sin confirmar",
  expired: "Vencida",
};

function dateTime(value: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      timeZone: timezone,
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return "Fecha por revisar";
  }
}

export function ExperienceArrivalPanel({
  businessId,
  orderId,
}: {
  businessId?: string;
  orderId?: string;
}) {
  const fetchAgenda = useServerFn(listExperienceAgenda);
  const arrive = useServerFn(markExperienceArrival);
  const queryClient = useQueryClient();
  const [day, setDay] = useState(() => (orderId ? "" : meridaToday()));
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<ExperienceAgendaRow | null>(null);
  const [channel, setChannel] = useState<"manual" | "qr">("manual");
  const [scanning, setScanning] = useState(false);
  const scannerId = `experience-pass-${useId().replace(/[^a-z0-9]/gi, "")}`;
  const scanner = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

  useEffect(() => {
    setDay(orderId ? "" : meridaToday());
    setSearch("");
    setSearchDraft("");
    setOffset(0);
    setSelected(null);
    setScanning(false);
  }, [businessId, orderId]);

  const input = {
    ...(businessId ? { businessId } : {}),
    ...(orderId ? { orderId } : {}),
    ...(day ? { day } : {}),
    search,
    offset,
  };
  const query = useQuery({
    queryKey: ["experience-agenda", input],
    queryFn: () => fetchAgenda({ data: input }),
    enabled: Boolean(businessId || orderId),
    staleTime: 15000,
  });
  const mutation = useMutation({
    mutationFn: (row: ExperienceAgendaRow) => arrive({ data: { itemId: row.item_id, channel } }),
    onSuccess: async (result) => {
      toast.success(
        result.already_arrived ? "La llegada ya estaba registrada." : "Llegada registrada.",
      );
      setSelected(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["experience-agenda"] }),
        queryClient.invalidateQueries({ queryKey: ["concierge-reservation"] }),
      ]);
    },
    onError: (error: unknown) => {
      toast.error(experienceArrivalError(error) ?? portalErrorMessage(error));
      void queryClient.invalidateQueries({ queryKey: ["experience-agenda"] });
    },
  });

  useEffect(() => {
    if (!scanning) return;
    let disposed = false;
    const cleanup = async () => {
      const current = scanner.current;
      scanner.current = null;
      if (current) {
        try {
          await current.stop();
        } catch {
          /* camera may not have started */
        }
        try {
          current.clear();
        } catch {
          /* already removed */
        }
      }
    };
    void (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (disposed) return;
        const camera = new Html5Qrcode(scannerId);
        scanner.current = camera;
        await camera.start(
          { facingMode: "environment" },
          { fps: 8, qrbox: { width: 220, height: 220 } },
          (payload) => {
            const folio = experiencePassFolio(payload);
            if (!folio || disposed) return;
            setSearchDraft(folio);
            setSearch(folio);
            setDay("");
            setOffset(0);
            setChannel("qr");
            setScanning(false);
          },
          () => {},
        );
        if (disposed) await cleanup();
      } catch {
        if (!disposed) {
          toast.error("No pudimos abrir la cámara. Permite su acceso o escribe el folio del pase.");
          setScanning(false);
        }
      }
    })();
    return () => {
      disposed = true;
      void cleanup();
    };
  }, [scanning, scannerId]);

  return (
    <section className="space-y-4" aria-label="Reservaciones de experiencias">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl">Reservaciones de experiencias</h2>
        <Button variant="outline" size="sm" onClick={() => setScanning((value) => !value)}>
          {scanning ? <X className="mr-2 size-4" /> : <Camera className="mr-2 size-4" />}
          {scanning ? "Cerrar cámara" : "Escanear pase"}
        </Button>
      </div>
      {!orderId && (
        <form
          className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(experiencePassFolio(searchDraft) ?? searchDraft.trim());
            if (searchDraft.trim()) setDay("");
            setOffset(0);
            setChannel("manual");
          }}
        >
          <label className="flex min-w-0 flex-col gap-1 text-sm">
            Folio o viajero
            <Input
              value={searchDraft}
              onChange={(event) => setSearchDraft(event.target.value)}
              maxLength={100}
              placeholder="ERL-…"
            />
          </label>
          <Button
            type="submit"
            variant="outline"
            size="icon"
            aria-label="Buscar reservación"
            title="Buscar reservación"
          >
            <Search className="size-4" />
          </Button>
          <label className="flex min-w-0 flex-col gap-1 text-sm">
            Día de la experiencia
            <Input
              type="date"
              value={day}
              onChange={(event) => {
                setDay(event.target.value);
                setOffset(0);
              }}
            />
          </label>
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              setDay("");
              setSearch("");
              setSearchDraft("");
              setOffset(0);
              setChannel("manual");
            }}
          >
            Ver todas
          </Button>
        </form>
      )}
      <div
        id={scannerId}
        className={scanning ? "mx-auto w-full max-w-sm overflow-hidden rounded-lg" : "hidden"}
      />
      {query.isLoading ? (
        <p className="text-sm text-muted-foreground">Cargando reservaciones…</p>
      ) : query.error ? (
        <div role="alert" className="text-sm text-destructive">
          {experienceArrivalError(query.error) ?? portalErrorMessage(query.error)}{" "}
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            Reintentar
          </Button>
        </div>
      ) : !query.data?.rows.length ? (
        <p className="py-4 text-sm text-muted-foreground">
          No hay reservaciones de experiencias para esta selección.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {query.data.rows.map((row) => (
            <li
              key={row.item_id}
              className="min-w-0 space-y-3 rounded-lg border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="break-all font-mono text-xs">{row.folio}</span>
                <Badge
                  variant={
                    ["cancelled", "refunded"].includes(row.order_status)
                      ? "destructive"
                      : "secondary"
                  }
                >
                  {STATUS[row.order_status] ?? "Por revisar"}
                </Badge>
              </div>
              <div>
                <h3 className="break-words font-medium">{row.title}</h3>
                <p className="mt-1 break-words text-sm">
                  {row.traveler_name ?? "Viajero sin nombre"} · {row.quantity}{" "}
                  {row.quantity === 1 ? "persona" : "personas"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {row.starts_at
                    ? dateTime(row.starts_at, row.timezone)
                    : "Sin fecha ni horario registrados"}
                </p>
              </div>
              {row.arrived_at ? (
                <div className="text-sm text-success" role="status">
                  <p className="flex items-center gap-1 font-medium">
                    <Check className="size-4" /> Llegó
                  </p>
                  <p className="mt-1 text-xs">
                    {dateTime(row.arrived_at, row.timezone)} ·{" "}
                    {row.arrived_by ?? "Personal autorizado"}
                  </p>
                </div>
              ) : canMarkExperienceArrival(row) ? (
                <Button size="sm" onClick={() => setSelected(row)}>
                  <Check className="mr-2 size-4" /> Marcar llegó
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {["paid", "fulfilled"].includes(row.order_status)
                    ? "Solo el equipo autorizado puede registrar la llegada."
                    : "No habilitada para registrar llegada."}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {(offset > 0 || query.data?.hasMore) && (
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={offset === 0 || query.isFetching}
            onClick={() => setOffset((value) => Math.max(0, value - 50))}
          >
            <ChevronLeft className="mr-1 size-4" /> Anterior
          </Button>
          <span className="text-sm text-muted-foreground">Página {offset / 50 + 1}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={!query.data?.hasMore || query.isFetching}
            onClick={() => setOffset((value) => value + 50)}
          >
            Siguiente <ChevronRight className="ml-1 size-4" />
          </Button>
        </div>
      )}
      <AlertDialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setSelected(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Registrar la llegada?</AlertDialogTitle>
            <AlertDialogDescription>
              {selected?.traveler_name ?? "Viajero"} · {selected?.quantity} personas ·{" "}
              {selected?.title} · {selected?.folio}. La llegada no cambia el pago ni el estado de la
              reservación.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>Volver</AlertDialogCancel>
            <Button
              disabled={mutation.isPending || !selected}
              onClick={() => {
                if (selected) mutation.mutate(selected);
              }}
            >
              {mutation.isPending ? "Registrando…" : "Confirmar llegada"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
