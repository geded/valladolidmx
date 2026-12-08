import * as React from "react";
import { SITE } from "@/config/site";
import { Text } from "@react-email/components";
import { VisibilityShell } from "./_visibility-shared";
import type { TemplateEntry } from "./registry";

interface Props {
  travelerName?: string;
  language?: "es" | "en";
  travelWindow?: string;
  profileUrl?: string;
}

const p = { fontSize: 15, color: "#4a3a2e", lineHeight: 1.6, margin: "0 0 14px" };

const Email = ({ travelerName, language = "es", travelWindow, profileUrl = `${SITE.url}/cuenta/perfil` }: Props) =>
  language === "en" ? (
    <VisibilityShell
      preview="We're in Eastern Maya Yucatán, ready to help you plan your trip"
      eyebrow="Your trip to Valladolid"
      heading={travelerName ? `Hi ${travelerName}, let's plan your trip` : "Let's plan your trip"}
      ctaLabel="Complete my profile"
      ctaUrl={profileUrl}
    >
      <Text style={p}>
        Thanks for joining Valladolid.mx{travelWindow ? ", and for telling us you plan to travel soon" : ""}.
        Our team lives here, in Eastern Maya Yucatán, and we're ready to help you put your trip together.
      </Text>
      <Text style={p}>
        A few details — your dates, interests, budget and a phone number — let Alux and our local concierge
        suggest places, routes and timings that fit you, so you enjoy a better experience.
      </Text>
      <Text style={p}>It takes about two minutes and you can change it anytime.</Text>
    </VisibilityShell>
  ) : (
    <VisibilityShell
      preview="Ya estamos en el Oriente Maya de Yucatán para ayudarte a armar tu viaje"
      eyebrow="Tu viaje a Valladolid"
      heading={travelerName ? `Hola ${travelerName}, armemos tu viaje` : "Armemos tu viaje"}
      ctaLabel="Completar mi perfil"
      ctaUrl={profileUrl}
    >
      <Text style={p}>
        Gracias por registrarte en Valladolid.mx
        {travelWindow ? ` y por contarnos que viajarás ${travelWindow.toLowerCase()}` : ""}. Nuestro equipo ya
        está aquí, en el Oriente Maya de Yucatán, listo para ayudarte a armar tu viaje.
      </Text>
      <Text style={p}>
        Con algunos datos —fechas, intereses, presupuesto y un teléfono— Alux y nuestro concierge local pueden
        sugerirte lugares, rutas y horarios a tu medida para que vivas una mejor experiencia.
      </Text>
      <Text style={p}>Toma unos dos minutos y puedes cambiarlo cuando quieras.</Text>
    </VisibilityShell>
  );

export const template = {
  component: Email,
  subject: (d: Record<string, any>) =>
    d["language"] === "en" ? "Let's plan your trip to Valladolid" : "Armemos tu viaje a Valladolid",
  displayName: "Viajero · Completar perfil (24 h)",
  previewData: { travelerName: "María", language: "es", travelWindow: "En los próximos 3 meses" },
} satisfies TemplateEntry;
