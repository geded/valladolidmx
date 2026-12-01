import * as React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { bodyText, highlightBox, highlightLine } from "./_visibility-shared";
import type { TemplateEntry } from "./registry";

interface Props {
  recipientName?: string;
  restaurant?: string;
  folio?: string;
  statusLabel?: string;
  when?: string;
  partySize?: number;
  tableLabel?: string;
  zone?: string;
  policies?: string;
  address?: string;
  noticeText?: string;
  actionUrl?: string;
  forTeam?: boolean;
}
const TableReservationEmail = (p: Props) => (
  <Html lang="es" dir="ltr">
    <Head />
    <Preview>{`${p.restaurant ?? "Restaurante"} · ${p.statusLabel ?? "Tu reservación de mesa"}`}</Preview>
    <Body style={{ backgroundColor: "#ffffff", fontFamily: "Arial,sans-serif" }}>
      <Container style={{ maxWidth: "520px", padding: "24px" }}>
        <Heading as="h2">Valladolid.mx</Heading>
        <Heading>{p.statusLabel ?? "Tu reservación de mesa"}</Heading>
        <Text style={bodyText}>
          Hola {p.recipientName ?? ""}. {p.noticeText ?? "Aquí está el detalle de tu reservación."}
        </Text>
        <Section style={highlightBox}>
          <Text style={highlightLine}>{p.restaurant}</Text>
          <Text style={highlightLine}>Folio: {p.folio}</Text>
          <Text style={highlightLine}>Fecha y hora: {p.when} (hora de Valladolid)</Text>
          <Text style={highlightLine}>Personas: {p.partySize}</Text>
          <Text style={highlightLine}>
            Mesa: {p.tableLabel ?? "Pendiente de asignar por el restaurante"}
            {p.zone ? ` · ${p.zone}` : ""}
          </Text>
          {p.address ? <Text style={highlightLine}>Dirección: {p.address}</Text> : null}
        </Section>
        {p.policies ? (
          <>
            <Heading as="h3">Políticas del restaurante</Heading>
            <Text style={bodyText}>{p.policies}</Text>
          </>
        ) : null}
        {p.actionUrl ? (
          <Button href={p.actionUrl} style={{ ...bodyText, textDecoration: "underline" }}>
            {p.forTeam
              ? "Abrir la reservación en la agenda"
              : "Ver, cambiar o cancelar mi reservación"}
          </Button>
        ) : null}
        <Text style={bodyText}>
          {p.forTeam
            ? "Este aviso corresponde a la operación de una reservación de mesa."
            : "Conserva tu folio y este enlace privado para consultar tu reservación."}
        </Text>
      </Container>
    </Body>
  </Html>
);
export const template = {
  component: TableReservationEmail,
  subject: (data: Record<string, unknown>) =>
    `${data["statusLabel"] ?? "Reservación de mesa"} · ${data["restaurant"] ?? "Valladolid.mx"} · ${data["folio"] ?? ""}`,
  displayName: "Mesas · Confirmación, cambios y recordatorios",
  previewData: {
    recipientName: "Laura",
    restaurant: "Copalli Café",
    folio: "MESA-DEMO",
    statusLabel: "Reservación confirmada",
    when: "2 de diciembre de 2026, 10:00 a. m.",
    partySize: 2,
    tableLabel: "Mesa 3",
    zone: "Salón",
    forTeam: false,
  },
} satisfies TemplateEntry;
