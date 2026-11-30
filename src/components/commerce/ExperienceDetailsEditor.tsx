/**
 * Editor de detalles de confianza de una experiencia (CMS). Secciones
 * desplegables cómodas en celular; listas «una por renglón».
 */
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input, NumberInput } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveCommerceExperienceDetails } from "@/lib/commerce/experiences-admin.functions";
import {
  ExperienceDetailsSchema,
  PRICE_TIER_KEYS,
  PRICE_TIER_LABELS,
  detailsGaps,
  type ExperienceDetails,
} from "@/lib/experiences/experience-details";
import { useLocalFormDraft } from "@/lib/cms/use-local-form-draft";
import { friendlyError } from "@/lib/ui/friendly-error";
import { toast } from "@/lib/toast";

const toLines = (v: string) =>
  v
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

type ListKey =
  | "highlights"
  | "includes"
  | "excludes"
  | "languages"
  | "accessibility"
  | "requirements"
  | "what_to_bring";

function Section({ title, hint, children, open }: { title: string; hint?: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-xl border bg-card shadow-soft">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
        <span className="min-w-0">
          <span className="block text-sm font-semibold">{title}</span>
          {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
        </span>
        <span aria-hidden className="text-muted-foreground transition group-open:rotate-180">⌄</span>
      </summary>
      <div className="space-y-3 border-t px-4 py-4">{children}</div>
    </details>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <span className="mb-1 block text-xs font-semibold text-muted-foreground">{children}</span>;
}

export function ExperienceDetailsEditor({
  productId,
  initial,
  photoCount,
}: {
  productId: string;
  initial: ExperienceDetails;
  photoCount: number;
}) {
  const [form, setForm] = useState<ExperienceDetails>(initial);
  const [text, setText] = useState<Record<ListKey, string>>(() => ({
    highlights: initial.highlights.join("\n"),
    includes: initial.includes.join("\n"),
    excludes: initial.excludes.join("\n"),
    languages: initial.languages.join("\n"),
    accessibility: initial.accessibility.join("\n"),
    requirements: initial.requirements.join("\n"),
    what_to_bring: initial.what_to_bring.join("\n"),
  }));
  const value = useMemo<ExperienceDetails>(
    () => ({
      ...form,
      highlights: toLines(text.highlights),
      includes: toLines(text.includes),
      excludes: toLines(text.excludes),
      languages: toLines(text.languages),
      accessibility: toLines(text.accessibility),
      requirements: toLines(text.requirements),
      what_to_bring: toLines(text.what_to_bring),
    }),
    [form, text],
  );
  const baseline = JSON.stringify(initial);
  const draft = useLocalFormDraft<{ form: ExperienceDetails; text: Record<ListKey, string> }>({
    key: `experience-details:${productId}`,
    value: { form, text },
    isDirty: () => JSON.stringify(value) !== baseline,
    sanitize: (raw) => {
      const r = raw as { form?: unknown; text?: Record<ListKey, string> } | null;
      const parsed = ExperienceDetailsSchema.safeParse(r?.form);
      return parsed.success && r?.text ? { form: parsed.data, text: r.text } : null;
    },
  });
  useEffect(() => {
    const restored = draft.take();
    if (restored) {
      setForm(restored.form);
      setText(restored.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const qc = useQueryClient();
  const save = useServerFn(saveCommerceExperienceDetails);
  const mutation = useMutation({
    mutationFn: () => {
      const parsed = ExperienceDetailsSchema.safeParse(value);
      if (!parsed.success) throw new Error("Revisa los campos: algún texto es demasiado largo o falta completar un paso.");
      return save({ data: { productId, details: parsed.data } });
    },
    onSuccess: () => {
      draft.clear();
      toast.success("Detalles guardados. Ya se ven en la ficha pública.");
      void qc.invalidateQueries();
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  const gaps = detailsGaps(value, photoCount);
  const list = (key: ListKey, label: string, placeholder: string) => (
    <label className="block">
      <Label>{label} · uno por renglón</Label>
      <Textarea
        rows={4}
        value={text[key]}
        placeholder={placeholder}
        onChange={(e) => setText((t) => ({ ...t, [key]: e.target.value }))}
      />
    </label>
  );
  const patch = (p: Partial<ExperienceDetails>) => setForm((f) => ({ ...f, ...p }));
  const num = (v: string) => (v.trim() === "" ? null : Math.max(0, Math.round(Number(v)) || 0));

  return (
    <section className="space-y-3" aria-labelledby="exp-details-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="exp-details-title" className="font-display text-lg">Detalles que generan confianza</h2>
          <p className="text-xs text-muted-foreground">Lo que el viajero revisa antes de reservar. Solo se muestra lo que captures.</p>
        </div>
        <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          {mutation.isPending ? "Guardando…" : "Guardar detalles"}
        </Button>
      </div>
      {draft.recoveredAt ? (
        <p className="text-xs text-muted-foreground">Recuperamos cambios sin guardar de esta ficha.</p>
      ) : null}
      {gaps.length ? (
        <div className="rounded-xl border border-warning/40 bg-warning/5 p-3 text-xs">
          <p className="font-semibold text-warning">Para una ficha completa ({8 - gaps.length}/8)</p>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">{gaps.map((g) => <li key={g}>{g}</li>)}</ul>
        </div>
      ) : (
        <p className="rounded-xl border border-success/40 bg-success/5 p-3 text-xs font-semibold text-success">Ficha completa: tiene todo lo que un viajero espera ver.</p>
      )}

      <Section title="Puntos destacados" hint="3 a 6 frases de por qué vale la pena" open>
        {list("highlights", "Destacados", "Nado en un cenote poco visitado\nGuía local maya")}
      </Section>

      <Section title="Incluye y no incluye">
        {list("includes", "Incluye", "Transporte desde Valladolid\nEntrada al cenote")}
        {list("excludes", "No incluye", "Propinas\nAlimentos")}
      </Section>

      <Section title="Itinerario paso a paso" hint="Paradas con hora y tiempo en cada una">
        {form.itinerary.map((step, i) => (
          <div key={i} className="space-y-2 rounded-lg border p-3">
            <div className="grid grid-cols-[5.5rem_1fr] gap-2">
              <Input aria-label="Hora" placeholder="9:00" value={step.time} onChange={(e) => patch({ itinerary: form.itinerary.map((s, j) => (j === i ? { ...s, time: e.target.value } : s)) })} />
              <Input aria-label="Parada" placeholder="Nombre de la parada" value={step.title} onChange={(e) => patch({ itinerary: form.itinerary.map((s, j) => (j === i ? { ...s, title: e.target.value } : s)) })} />
            </div>
            <div className="grid grid-cols-[5.5rem_1fr] gap-2">
              <NumberInput className="h-10 rounded-md border bg-background px-3 text-sm" aria-label="Minutos" placeholder="min" value={step.minutes ?? ""} onChange={(e) => patch({ itinerary: form.itinerary.map((s, j) => (j === i ? { ...s, minutes: num(e.target.value) } : s)) })} />
              <Input aria-label="Qué se hace" placeholder="Qué se hace ahí" value={step.detail} onChange={(e) => patch({ itinerary: form.itinerary.map((s, j) => (j === i ? { ...s, detail: e.target.value } : s)) })} />
            </div>
            <div className="flex gap-2 text-xs">
              <Button type="button" size="sm" variant="ghost" disabled={i === 0} onClick={() => { const a = [...form.itinerary]; [a[i - 1], a[i]] = [a[i]!, a[i - 1]!]; patch({ itinerary: a }); }}>Subir</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => patch({ itinerary: form.itinerary.filter((_, j) => j !== i) })}>Quitar</Button>
            </div>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" disabled={form.itinerary.length >= 15} onClick={() => patch({ itinerary: [...form.itinerary, { title: "", time: "", minutes: null, detail: "" }] })}>
          Agregar parada
        </Button>
      </Section>

      <Section title="Punto de encuentro y regreso" hint="El pin del mapa es la ubicación de la experiencia">
        <label className="block"><Label>Punto de encuentro</Label><Input value={form.meeting_point} placeholder="Lobby del hotel o parque principal" onChange={(e) => patch({ meeting_point: e.target.value })} /></label>
        <label className="block"><Label>Cómo llegar</Label><Textarea rows={3} value={form.meeting_instructions} onChange={(e) => patch({ meeting_instructions: e.target.value })} /></label>
        <label className="block"><Label>Termina en</Label><Input value={form.end_point} placeholder="Mismo punto de encuentro" onChange={(e) => patch({ end_point: e.target.value })} /></label>
      </Section>

      <Section title="Idiomas, accesibilidad y requisitos">
        {list("languages", "Idiomas del guía", "Español\nInglés")}
        {list("accessibility", "Accesibilidad", "Apto para silla de ruedas")}
        <div className="grid grid-cols-2 gap-2">
          <label className="block"><Label>Edad mínima</Label><NumberInput className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={form.min_age ?? ""} onChange={(e) => patch({ min_age: num(e.target.value) })} /></label>
          <label className="block"><Label>Condición física</Label>
            <select className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={form.fitness_level} onChange={(e) => patch({ fitness_level: e.target.value as ExperienceDetails["fitness_level"] })}>
              <option value="">Sin indicar</option><option value="baja">Baja</option><option value="media">Moderada</option><option value="alta">Alta</option>
            </select>
          </label>
        </div>
        {list("requirements", "Otros requisitos", "Saber nadar")}
      </Section>

      <Section title="Qué llevar">{list("what_to_bring", "Qué llevar", "Traje de baño\nBloqueador biodegradable\nEfectivo")}</Section>

      <Section title="Cancelación y confirmación" hint="Se muestra en verde junto al botón de reservar">
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={form.non_refundable} onChange={(e) => patch({ non_refundable: e.target.checked, ...(e.target.checked ? { free_cancellation_hours: null } : {}) })} />No acepta cancelaciones ni reembolsos (el viajero no podrá cancelar una vez pagada)</label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block"><Label>Cancelación gratis hasta (horas antes)</Label><NumberInput className="h-10 w-full rounded-md border bg-background px-3 text-sm" placeholder="24" disabled={form.non_refundable} value={form.free_cancellation_hours ?? ""} onChange={(e) => patch({ free_cancellation_hours: num(e.target.value) })} /></label>
          <label className="block"><Label>Confirmación</Label>
            <select className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={form.confirmation} onChange={(e) => patch({ confirmation: e.target.value as ExperienceDetails["confirmation"] })}>
              <option value="">Sin indicar</option><option value="instantanea">Inmediata</option><option value="24h">En menos de 24 h</option>
            </select>
          </label>
        </div>
      </Section>

      <Section title="Precios por tipo de persona" hint="Si activas al menos uno, el viajero elige cuántos de cada tipo y se cobra con estos precios. Sin activar, se cobra el precio de venta igual para todos.">
        {PRICE_TIER_KEYS.map((key) => {
          const tier = form.price_tiers.find((t) => t.key === key);
          const set = (next: { age_range: string; amount: number | null } | null) =>
            patch({ price_tiers: [...form.price_tiers.filter((t) => t.key !== key), ...(next ? [{ key, ...next }] : [])].sort((a, b) => PRICE_TIER_KEYS.indexOf(a.key) - PRICE_TIER_KEYS.indexOf(b.key)) });
          return (
            <div key={key} className="grid grid-cols-[6.5rem_1fr_1fr] items-center gap-2">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(tier)} onChange={(e) => set(e.target.checked ? { age_range: "", amount: null } : null)} />{PRICE_TIER_LABELS[key]}</label>
              <Input aria-label="Edades" placeholder="Edades" disabled={!tier} value={tier?.age_range ?? ""} onChange={(e) => tier && set({ ...tier, age_range: e.target.value })} />
              <NumberInput className="h-10 rounded-md border bg-background px-3 text-sm" aria-label="Precio en pesos" placeholder="$ (0 = gratis)" disabled={!tier} value={tier?.amount != null ? tier.amount / 100 : ""} onChange={(e) => tier && set({ ...tier, amount: e.target.value.trim() === "" ? null : Math.round(Number(e.target.value) * 100) || 0 })} />
            </div>
          );
        })}
      </Section>

      <Section title="Preguntas frecuentes">
        {form.faqs.map((faq, i) => (
          <div key={i} className="space-y-2 rounded-lg border p-3">
            <Input placeholder="Pregunta" value={faq.question} onChange={(e) => patch({ faqs: form.faqs.map((f, j) => (j === i ? { ...f, question: e.target.value } : f)) })} />
            <Textarea rows={2} placeholder="Respuesta" value={faq.answer} onChange={(e) => patch({ faqs: form.faqs.map((f, j) => (j === i ? { ...f, answer: e.target.value } : f)) })} />
            <Button type="button" size="sm" variant="ghost" onClick={() => patch({ faqs: form.faqs.filter((_, j) => j !== i) })}>Quitar</Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" disabled={form.faqs.length >= 12} onClick={() => patch({ faqs: [...form.faqs, { question: "", answer: "" }] })}>Agregar pregunta</Button>
      </Section>

      <div className="flex justify-end">
        <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          {mutation.isPending ? "Guardando…" : "Guardar detalles"}
        </Button>
      </div>
    </section>
  );
}
