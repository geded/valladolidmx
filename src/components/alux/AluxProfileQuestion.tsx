import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  saveMyAluxProfileAnswer,
  type PersonalProfile,
} from "@/lib/traveler/profile-personal.functions";
import type { TravelerProfile } from "@/lib/traveler/traveler-account.functions";
import {
  nextProfileStep,
  profileAnswerSchema,
  type ProfileAnswer,
  type ProfileStep,
} from "@/lib/traveler/profile-progress";
import { friendlyError } from "@/lib/ui/friendly-error";

// The question is outside the model's thread: contact never becomes prompt/history.
const COPY = {
  es: [
    "¿Cómo te llamas?",
    "¿Te avisamos por WhatsApp cuando tu propuesta esté lista?",
    "¿De qué país nos visitas?",
    "¿Qué fechas tienes para tu viaje?",
    "¿Qué presupuesto prefieres?",
    "¿Qué te gustaría disfrutar?",
    "¿Cuántas personas viajan?",
    "¿Qué estilo de viaje prefieres?",
    "Guardar",
    "Ahora no",
    "Mi perfil",
    "Autorizo contacto por WhatsApp sobre mi viaje. No envía mi expediente.",
    "Nombre",
    "Teléfono con código de país",
    "País",
    "Llegada",
    "Salida",
    "Sin este permiso no te escribiremos por WhatsApp.",
  ],
  en: [
    "What is your name?",
    "May we notify you on WhatsApp when your proposal is ready?",
    "Which country are you visiting from?",
    "What are your travel dates?",
    "What budget do you prefer?",
    "What would you like to enjoy?",
    "How many people are travelling?",
    "What travel style do you prefer?",
    "Save",
    "Not now",
    "My profile",
    "I agree to WhatsApp contact about my trip. This does not send my trip brief.",
    "Name",
    "Phone including country code",
    "Country",
    "Arrival",
    "Departure",
    "Without this permission we will not message you on WhatsApp.",
  ],
  fr: [
    "Comment vous appelez-vous ?",
    "Pouvons-nous vous prévenir sur WhatsApp lorsque votre proposition est prête ?",
    "De quel pays venez-vous ?",
    "Quelles sont vos dates de voyage ?",
    "Quel budget préférez-vous ?",
    "Que souhaitez-vous découvrir ?",
    "Combien de personnes voyagent ?",
    "Quel style de voyage préférez-vous ?",
    "Enregistrer",
    "Pas maintenant",
    "Mon profil",
    "J’accepte un contact WhatsApp concernant mon voyage. Cela n’envoie pas mon dossier.",
    "Nom",
    "Téléphone avec indicatif du pays",
    "Pays",
    "Arrivée",
    "Départ",
    "Sans cet accord, nous ne vous écrirons pas sur WhatsApp.",
  ],
  de: [
    "Wie heißen Sie?",
    "Dürfen wir Sie auf WhatsApp benachrichtigen, wenn Ihr Vorschlag fertig ist?",
    "Aus welchem Land kommen Sie?",
    "Wann möchten Sie reisen?",
    "Welches Budget bevorzugen Sie?",
    "Was möchten Sie erleben?",
    "Wie viele Personen reisen?",
    "Welchen Reisestil bevorzugen Sie?",
    "Speichern",
    "Jetzt nicht",
    "Mein Profil",
    "Ich stimme WhatsApp-Kontakt zu meiner Reise zu. Meine Reiseunterlagen werden nicht gesendet.",
    "Name",
    "Telefon mit Landesvorwahl",
    "Land",
    "Ankunft",
    "Abreise",
    "Ohne diese Zustimmung kontaktieren wir Sie nicht auf WhatsApp.",
  ],
  it: [
    "Come ti chiami?",
    "Possiamo avvisarti su WhatsApp quando la tua proposta è pronta?",
    "Da quale paese ci visiti?",
    "Quali sono le date del viaggio?",
    "Quale budget preferisci?",
    "Cosa vorresti scoprire?",
    "Quante persone viaggiano?",
    "Quale stile di viaggio preferisci?",
    "Salva",
    "Non ora",
    "Il mio profilo",
    "Acconsento al contatto WhatsApp per il mio viaggio. Questo non invia il mio dossier.",
    "Nome",
    "Telefono con prefisso internazionale",
    "Paese",
    "Arrivo",
    "Partenza",
    "Senza questo consenso non ti scriveremo su WhatsApp.",
  ],
  pt: [
    "Como você se chama?",
    "Podemos avisar pelo WhatsApp quando sua proposta estiver pronta?",
    "De qual país você nos visita?",
    "Quais são as datas da viagem?",
    "Qual orçamento você prefere?",
    "O que gostaria de aproveitar?",
    "Quantas pessoas viajam?",
    "Qual estilo de viagem prefere?",
    "Salvar",
    "Agora não",
    "Meu perfil",
    "Autorizo contato pelo WhatsApp sobre minha viagem. Isso não envia meu dossiê.",
    "Nome",
    "Telefone com código do país",
    "País",
    "Chegada",
    "Partida",
    "Sem essa autorização não enviaremos mensagens pelo WhatsApp.",
  ],
} as const;
const steps: ProfileStep[] = [
  "name",
  "phone",
  "country",
  "dates",
  "budget",
  "interests",
  "party",
  "style",
];
const budgetLabels = {
  es: ["Económico", "Medio", "Premium", "Lujo"],
  en: ["Budget", "Mid-range", "Premium", "Luxury"],
  fr: ["Économique", "Moyen", "Premium", "Luxe"],
  de: ["Günstig", "Mittel", "Premium", "Luxus"],
  it: ["Economico", "Medio", "Premium", "Lusso"],
  pt: ["Econômico", "Médio", "Premium", "Luxo"],
} as const;
const interestLabels = {
  es: ["Cenotes", "Cultura maya", "Gastronomía", "Playas", "Bienestar"],
  en: ["Cenotes", "Maya culture", "Food", "Beaches", "Wellness"],
  fr: ["Cénotes", "Culture maya", "Gastronomie", "Plages", "Bien-être"],
  de: ["Cenoten", "Maya-Kultur", "Gastronomie", "Strände", "Wellness"],
  it: ["Cenotes", "Cultura maya", "Gastronomia", "Spiagge", "Benessere"],
  pt: ["Cenotes", "Cultura maia", "Gastronomia", "Praias", "Bem-estar"],
} as const;
const styleLabels = {
  es: [
    "Relax",
    "Aventura",
    "Cultura",
    "Gastronomía",
    "Naturaleza",
    "Familiar",
    "Negocios",
    "Romántico",
  ],
  en: ["Relax", "Adventure", "Culture", "Food", "Nature", "Family", "Business", "Romantic"],
  fr: [
    "Détente",
    "Aventure",
    "Culture",
    "Gastronomie",
    "Nature",
    "Famille",
    "Affaires",
    "Romantique",
  ],
  de: [
    "Erholung",
    "Abenteuer",
    "Kultur",
    "Gastronomie",
    "Natur",
    "Familie",
    "Geschäftlich",
    "Romantik",
  ],
  it: ["Relax", "Avventura", "Cultura", "Gastronomia", "Natura", "Famiglia", "Affari", "Romantico"],
  pt: [
    "Relaxar",
    "Aventura",
    "Cultura",
    "Gastronomia",
    "Natureza",
    "Família",
    "Negócios",
    "Romântico",
  ],
} as const;

export function AluxProfileQuestion({
  userId,
  personal,
  travel,
  locale,
  onLeave,
}: {
  userId: string;
  personal: PersonalProfile;
  travel: TravelerProfile | null;
  locale: string;
  onLeave?: (() => void) | undefined;
}) {
  const [skipped, setSkipped] = useState<ProfileStep[]>([]);
  const step = nextProfileStep(personal, travel, skipped);
  const lang = locale in COPY ? (locale as keyof typeof COPY) : "es";
  if (!step) return null;
  return (
    <ProfileAnswerForm
      key={step}
      {...{ userId, personal, travel, step, lang, onLeave }}
      onSkip={() => setSkipped((v) => [...v, step])}
    />
  );
}

function ProfileAnswerForm({
  userId,
  personal,
  travel,
  step,
  lang,
  onSkip,
  onLeave,
}: {
  userId: string;
  personal: PersonalProfile;
  travel: TravelerProfile | null;
  step: ProfileStep;
  lang: keyof typeof COPY;
  onSkip: () => void;
  onLeave?: (() => void) | undefined;
}) {
  const c = COPY[lang];
  const [value, setValue] = useState(step === "phone" ? (personal.phone ?? "") : "");
  const [consent, setConsent] = useState(personal.whatsapp_contact_consent);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [interests, setInterests] = useState<string[]>(travel?.interests ?? []);
  const qc = useQueryClient();
  const save = useServerFn(saveMyAluxProfileAnswer);
  const mutation = useMutation({
    mutationFn: (answer: ProfileAnswer) => save({ data: answer }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["traveler", "personal", userId] }),
        qc.invalidateQueries({ queryKey: ["traveler", "profile", userId] }),
        qc.invalidateQueries({ queryKey: ["traveler", "concierge-contact"] }),
      ]);
      onSkip();
    },
  });
  const answer =
    step === "phone"
      ? { step, value: value.replace(/[ ()-]/g, ""), whatsappConsent: consent }
      : step === "dates"
        ? { step, start, end }
        : step === "interests"
          ? { step, value: interests }
          : step === "party"
            ? { step, value: Number(value) }
            : { step, value };
  const parsed = profileAnswerSchema.safeParse(answer);
  const options =
    step === "budget"
      ? ["economico", "medio", "premium", "lujo"]
      : step === "style"
        ? [
            "relax",
            "aventura",
            "cultura",
            "gastronomia",
            "naturaleza",
            "familiar",
            "negocios",
            "romantico",
          ]
        : [];
  const labels = step === "budget" ? budgetLabels[lang] : styleLabels[lang];
  return (
    <form
      className="mt-3 border-t border-alux-border pt-3"
      aria-label={c[steps.indexOf(step)]}
      onSubmit={(e) => {
        e.preventDefault();
        if (parsed.success) mutation.mutate(parsed.data);
      }}
    >
      <p className="mb-2 text-sm font-medium">{c[steps.indexOf(step)]}</p>
      {step === "dates" ? (
        <div className="grid grid-cols-2 gap-2">
          <label className="min-w-0 text-xs">
            {c[15]}
            <Input
              aria-label={c[15]}
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="mt-1 min-w-0"
            />
          </label>
          <label className="min-w-0 text-xs">
            {c[16]}
            <Input
              aria-label={c[16]}
              type="date"
              min={start}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="mt-1 min-w-0"
            />
          </label>
        </div>
      ) : step === "interests" ? (
        <div className="flex flex-wrap gap-2">
          {["Cenotes", "Ruinas mayas", "Gastronomía yucateca", "Playas", "Bienestar"].map(
            (item, i) => (
              <Button
                key={item}
                type="button"
                size="sm"
                variant={interests.includes(item) ? "default" : "outline"}
                aria-pressed={interests.includes(item)}
                onClick={() =>
                  setInterests((v) =>
                    v.includes(item) ? v.filter((x) => x !== item) : [...v, item],
                  )
                }
              >
                {interestLabels[lang][i]}
              </Button>
            ),
          )}
        </div>
      ) : options.length ? (
        <select
          aria-label={c[steps.indexOf(step)]}
          className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        >
          <option value="">—</option>
          {options.map((opt, i) => (
            <option key={opt} value={opt}>
              {labels[i]}
            </option>
          ))}
        </select>
      ) : (
        <Input
          aria-label={
            step === "phone" ? c[13] : step === "country" ? c[14] : step === "name" ? c[12] : c[6]
          }
          type={step === "phone" ? "tel" : step === "party" ? "number" : "text"}
          autoComplete={
            step === "phone"
              ? "tel"
              : step === "country"
                ? "country-name"
                : step === "name"
                  ? "name"
                  : "off"
          }
          min={1}
          max={50}
          placeholder={step === "phone" ? "+52…" : undefined}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      )}
      {step === "phone" ? (
        <>
          <label className="mt-3 flex items-start gap-2 text-xs leading-relaxed">
            <Checkbox
              checked={consent}
              onCheckedChange={(v) => setConsent(v === true)}
              className="mt-0.5"
            />
            <span>{c[11]}</span>
          </label>
          <p className="mt-1 text-xs text-muted-foreground">{c[17]}</p>
        </>
      ) : null}
      {mutation.error ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {friendlyError(mutation.error, "No se pudo guardar. Inténtalo otra vez.")}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" type="submit" disabled={!parsed.success || mutation.isPending}>
          {mutation.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {c[8]}
        </Button>
        <Button
          size="sm"
          type="button"
          variant="ghost"
          onClick={onSkip}
          disabled={mutation.isPending}
        >
          {c[9]}
        </Button>
        <Button size="sm" variant="link" asChild>
          <Link to="/cuenta/perfil" onClick={onLeave}>
            {c[10]}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </form>
  );
}
