import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Upload, ExternalLink, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { friendlyError } from "@/lib/ui/friendly-error";
import {
  getTransferPayment,
  uploadTransferProof,
  reviewTransferProof,
} from "@/lib/payments/transfer.functions";
import { MAX_TRANSFER_PROOF_BYTES } from "@/lib/payments/transfer-rules";

export function TransferPaymentPanel({
  orderId,
  reviewOnly = false,
}: {
  orderId: string;
  reviewOnly?: boolean;
}) {
  const get = useServerFn(getTransferPayment);
  const upload = useServerFn(uploadTransferProof);
  const review = useServerFn(reviewTransferProof);
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const q = useQuery({
    queryKey: ["transfer-payment", orderId],
    queryFn: () => get({ data: { orderId } }),
    staleTime: 0,
  });
  const refresh = async () => {
    await Promise.all(
      [
        ["transfer-payment", orderId],
        ["concierge-order", orderId],
        ["concierge-reservation", orderId],
        ["order-booking", orderId],
      ].map((queryKey) => qc.invalidateQueries({ queryKey })),
    );
  };
  const mutation = useMutation({
    mutationFn: async (file: File) => {
      if (
        file.size > MAX_TRANSFER_PROOF_BYTES ||
        !["application/pdf", "image/jpeg", "image/png"].includes(file.type)
      )
        throw new Error("Sube un comprobante PDF, JPG o PNG de hasta 5 MB.");
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("No se pudo leer el comprobante."));
        reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
        reader.readAsDataURL(file);
      });
      return upload({
        data: {
          orderId,
          name: file.name.slice(0, 150),
          mime: file.type as "application/pdf" | "image/jpeg" | "image/png",
          base64,
        },
      });
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Comprobante enviado; tu pago está pendiente de revisión");
    },
    onError: (error) => toast.error(friendlyError(error, "No se pudo enviar el comprobante")),
  });
  const decision = useMutation({
    mutationFn: async (accept: boolean) => {
      if (!q.data?.proof) throw new Error("Abre el comprobante de nuevo.");
      return review({ data: { orderId, proofId: q.data.proof.id, accept, note } });
    },
    onSuccess: async (result) => {
      await refresh();
      toast.success(
        result.status === "paid"
          ? "Transferencia aceptada y pago confirmado"
          : "Comprobante rechazado; el pago sigue pendiente",
      );
    },
    onError: (error) => toast.error(friendlyError(error, "No se pudo revisar el pago")),
  });
  if (q.isLoading)
    return <p className="text-sm text-muted-foreground">Consultando transferencia…</p>;
  if (q.isError || !q.data)
    return (
      <p className="text-sm text-destructive">
        {friendlyError(q.error, "No se pudo consultar la transferencia")}
      </p>
    );
  const state = q.data;
  if (reviewOnly && !state.proof) return null;
  const final = ["paid", "fulfilled", "cancelled", "expired", "refunded"].includes(
    state.orderStatus,
  );
  return (
    <section className="border-y border-border py-5">
      <h3 className="font-serif text-lg">
        {reviewOnly ? "Revisar transferencia" : "Transferencia bancaria"}
      </h3>
      {!reviewOnly && !final && (
        <>
          {state.bankReady ? (
            <dl className="mt-3 grid gap-2 text-sm">
              <div>
                <dt className="text-muted-foreground">Banco</dt>
                <dd>{state.bank.bank}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Beneficiario</dt>
                <dd className="break-words">{state.bank.holder}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">CLABE</dt>
                <dd className="break-all font-mono">{state.bank.clabe}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Referencia</dt>
                <dd>{state.folio}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Importe total</dt>
                <dd className="font-semibold">
                  {new Intl.NumberFormat("es-MX", {
                    style: "currency",
                    currency: state.currency,
                  }).format(state.amount / 100)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Los datos bancarios están pendientes de configuración.
            </p>
          )}
          <p className="mt-3 text-sm text-muted-foreground">
            Tu reserva sigue pendiente de pago hasta que el equipo compruebe la transferencia
            completa. Subir el comprobante no confirma la reserva.
          </p>
        </>
      )}
      {state.proof && (
        <div className="mt-4 space-y-2 text-sm">
          <p className="font-medium">
            {state.proof.status === "approved"
              ? "Transferencia aceptada"
              : state.proof.status === "rejected"
                ? "Comprobante rechazado"
                : "Comprobante en revisión"}
          </p>
          {state.proof.note && <p>{state.proof.note}</p>}
          {state.proof.url ? (
            <Button asChild variant="outline">
              <a href={state.proof.url} target="_blank" rel="noreferrer">
                <ExternalLink className="size-4" />
                Ver comprobante
              </a>
            </Button>
          ) : (
            <p className="text-muted-foreground">
              No se pudo abrir el archivo. Actualiza la reserva e inténtalo de nuevo.
            </p>
          )}
        </div>
      )}
      {!reviewOnly && !final && (
        <div className="mt-4">
          <input
            ref={input}
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            className="hidden"
            aria-label="Comprobante de transferencia"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) mutation.mutate(file);
              event.target.value = "";
            }}
          />
          <Button
            variant="outline"
            disabled={mutation.isPending || !state.bankReady}
            onClick={() => input.current?.click()}
          >
            <Upload className="size-4" />
            {mutation.isPending
              ? "Enviando…"
              : state.proof
                ? "Enviar otro comprobante"
                : "Subir comprobante"}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">PDF, JPG o PNG · hasta 5 MB</p>
        </div>
      )}
      {reviewOnly && state.canReview && !final && state.proof?.status === "pending" && (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-muted-foreground">
            Verifica en el banco el abono completo de{" "}
            {new Intl.NumberFormat("es-MX", { style: "currency", currency: state.currency }).format(
              state.amount / 100,
            )}{" "}
            antes de aceptarlo.
          </p>
          <Textarea
            aria-label="Nota de revisión"
            value={note}
            maxLength={500}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Nota o motivo de rechazo"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={decision.isPending || !state.proof.url}
              onClick={() => {
                if (
                  window.confirm(
                    "¿Comprobaste en el banco que llegó el importe completo? Esto confirmará el pago de la reserva.",
                  )
                )
                  decision.mutate(true);
              }}
            >
              <Check className="size-4" />
              Aceptar pago
            </Button>
            <Button
              variant="outline"
              disabled={decision.isPending || note.trim().length < 3}
              onClick={() => decision.mutate(false)}
            >
              <X className="size-4" />
              Rechazar comprobante
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
