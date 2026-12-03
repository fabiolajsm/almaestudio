import nodemailer from "nodemailer";

export type AppointmentEvent = "created" | "updated" | "deleted";

export interface AppointmentNotificationInput {
  event: AppointmentEvent;
  bookingCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  serviceName: string;
  dateLabel: string;
  timeLabel: string;
  studioAddress: string;
  studioMapsUrl?: string;
  priceLabel?: string;
}

const THEME = {
  fontSerif: `"The Seasons", Georgia, "Times New Roman", serif`,
  fontSans: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif`,
  ink: "#2E2A26",
  brown: "#715F51",
  stone: "#D3C4B2",
  cream: "#F0E9E1",
  white: "#FFFFFF",
} as const;

function getEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing env variable: ${key}`);
  return val;
}

function createTransporter() {
  return nodemailer.createTransport({
    host: getEnv("SMTP_HOST"),
    port: Number(getEnv("SMTP_PORT")),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: getEnv("SMTP_USER"),
      pass: getEnv("SMTP_PASS"),
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface EventCopy {
  badge: string;
  clientSubject: (d: AppointmentNotificationInput) => string;
  businessSubject: (d: AppointmentNotificationInput) => string;
  clientHeading: string;
  businessHeading: string;
  clientLead: (d: AppointmentNotificationInput) => string;
  businessLead: (d: AppointmentNotificationInput) => string;
}

const COPY: Record<AppointmentEvent, EventCopy> = {
  created: {
    badge: "Creación exitosa",
    clientSubject: (d) =>
      `Turno confirmado (#${d.bookingCode}) - ${d.serviceName}`,
    businessSubject: (d) => `Nuevo turno (#${d.bookingCode}) - ${d.clientName}`,
    clientHeading: "¡Tu turno quedó confirmado!",
    businessHeading: "¡Nuevo turno registrado!",
    clientLead: (d) =>
      `Hola ${escapeHtml(d.clientName)}, reservamos tu lugar. Detalles del turno:`,
    businessLead: (d) =>
      `Se registró una nueva reserva de ${escapeHtml(d.clientName)}. Detalles del turno:`,
  },
  updated: {
    badge: "Modificación exitosa",
    clientSubject: (d) =>
      `Turno modificado (#${d.bookingCode}) - ${d.serviceName}`,
    businessSubject: (d) =>
      `Turno modificado (#${d.bookingCode}) - ${d.clientName}`,
    clientHeading: "Tu turno fue modificado",
    businessHeading: "Un turno fue modificado",
    clientLead: (d) =>
      `Hola ${escapeHtml(d.clientName)}, actualizamos los datos del turno. Revisa el detalle actual:`,
    businessLead: (d) =>
      `El turno de ${escapeHtml(d.clientName)} fue modificado. Resumen actualizado:`,
  },
  deleted: {
    badge: "Cancelación exitosa",
    clientSubject: (d) =>
      `Turno cancelado (#${d.bookingCode}) - ${d.serviceName}`,
    businessSubject: (d) =>
      `Turno cancelado (#${d.bookingCode}) - ${d.clientName}`,
    clientHeading: "Tu turno fue cancelado",
    businessHeading: "Un turno fue cancelado / eliminado",
    clientLead: (d) =>
      `Hola ${escapeHtml(d.clientName)}, te confirmamos que este turno fue cancelado.`,
    businessLead: (d) =>
      `Se canceló el turno correspondiente a ${escapeHtml(d.clientName)}:`,
  },
};

function renderDetailRow(
  label: string,
  valueHtml: string,
  isLast = false,
): string {
  const borderBottom = isLast ? "none" : `1px solid ${THEME.stone}`;
  return `
    <tr>
      <td class="detail-label" style="padding:11px 16px 11px 0;border-bottom:${borderBottom};font-family:${THEME.fontSans};font-size:14px;line-height:1.45;color:${THEME.ink};vertical-align:top;white-space:nowrap;width:145px;">
        ${escapeHtml(label)}:
      </td>
      <td class="detail-value" style="padding:11px 0 11px 4px;border-bottom:${borderBottom};font-family:${THEME.fontSans};font-size:14px;line-height:1.45;color:${THEME.ink};font-weight:500;text-align:left;vertical-align:top;word-break:break-word;">
        ${valueHtml}
      </td>
    </tr>
  `;
}

function buildDetails(
  input: AppointmentNotificationInput,
  isBusiness: boolean,
) {
  const items: Array<{ label: string; valueHtml: string; text: string }> = [
    {
      label: "Código",
      valueHtml: `<strong>#${escapeHtml(input.bookingCode)}</strong>`,
      text: `Código: #${input.bookingCode}`,
    },
  ];

  if (isBusiness) {
    items.push(
      {
        label: "Cliente",
        valueHtml: `${escapeHtml(input.clientName)}</strong>`,
        text: `Cliente: ${input.clientName}`,
      },
      {
        label: "Correo del cliente",
        valueHtml: `<a href="mailto:${escapeHtml(input.clientEmail)}" style="color:${THEME.ink};text-decoration:none;">${escapeHtml(input.clientEmail)}</a>`,
        text: `Correo del cliente: ${input.clientEmail}`,
      },
    );

    if (input.clientPhone) {
      items.push({
        label: "Teléfono del cliente",
        valueHtml: `<a href="tel:${escapeHtml(input.clientPhone)}" style="color:${THEME.ink};text-decoration:none;">${escapeHtml(input.clientPhone)}</a>`,
        text: `Teléfono del cliente: ${input.clientPhone}`,
      });
    }
  }

  items.push(
    {
      label: "Servicio",
      valueHtml: escapeHtml(input.serviceName),
      text: `Servicio: ${input.serviceName}`,
    },
    {
      label: "Fecha",
      valueHtml: escapeHtml(input.dateLabel),
      text: `Fecha: ${input.dateLabel}`,
    },
    {
      label: "Hora",
      valueHtml: escapeHtml(input.timeLabel),
      text: `Hora: ${input.timeLabel}`,
    },
  );

  if (input.priceLabel) {
    items.push({
      label: "Precio",
      valueHtml: escapeHtml(input.priceLabel),
      text: `Precio: ${input.priceLabel}`,
    });
  }

  if (input.studioAddress) {
    const addressHtml = escapeHtml(input.studioAddress);
    items.push({
      label: "Ubicación",
      valueHtml: input.studioMapsUrl
        ? `<a href="${escapeHtml(input.studioMapsUrl)}" style="color:${THEME.ink};text-decoration:underline;">${addressHtml}</a>`
        : addressHtml,
      text: `Ubicación: ${input.studioAddress}`,
    });
  }

  return items;
}

function renderMessage(
  input: AppointmentNotificationInput,
  target: "client" | "business",
) {
  const copy = COPY[input.event];
  const isBusiness = target === "business";

  const subject = isBusiness
    ? copy.businessSubject(input)
    : copy.clientSubject(input);
  const heading = isBusiness ? copy.businessHeading : copy.clientHeading;
  const lead = isBusiness ? copy.businessLead(input) : copy.clientLead(input);
  const details = buildDetails(input, isBusiness);

  const rowsHtml = details
    .map((item, idx) =>
      renderDetailRow(item.label, item.valueHtml, idx === details.length - 1),
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
  <style>
    @media only screen and (max-width: 480px) {
      .email-outer-padding { padding: 16px 10px !important; }
      .email-card-header { padding: 22px 18px 18px 18px !important; }
      .email-card-body { padding: 14px 16px 20px 16px !important; }
      .email-box-cell { padding: 4px 14px !important; }
      .email-heading { font-size: 26px !important; }
      .detail-label { width: 130px !important; padding-right: 10px !important; font-size: 13px !important; }
      .detail-value { padding-left: 4px !important; font-size: 13.5px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${THEME.cream};color:${THEME.ink};font-family:${THEME.fontSans};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${THEME.cream};">
    <tr>
      <td class="email-outer-padding" align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;width:100%;background-color:${THEME.white};border:1px solid ${THEME.stone};border-radius:20px;border-collapse:separate;overflow:hidden;">
          <tr>
            <td class="email-card-header" style="padding:28px 24px 20px 24px;border-bottom:1px solid ${THEME.stone};">
              <div style="margin-bottom:12px;">
                <span style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:${THEME.cream};border:1px solid ${THEME.stone};font-family:${THEME.fontSans};font-size:12px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:${THEME.brown};">
                  ${escapeHtml(copy.badge)}
                </span>
              </div>
              <h1 class="email-heading" style="margin:0 0 10px 0;font-family:${THEME.fontSerif};font-size:32px;line-height:1.15;font-weight:400;color:${THEME.ink};word-break:break-word;">
                ${escapeHtml(heading)}
              </h1>
              <p style="margin:0;font-family:${THEME.fontSans};font-size:15px;line-height:1.55;color:${THEME.ink};word-break:break-word;">
                ${lead}
              </p>
            </td>
          </tr>
          <tr>
            <td class="email-card-body" style="padding:16px 24px 24px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background-color:${THEME.cream};border:1px solid ${THEME.stone};border-radius:14px;border-collapse:separate;">
                <tr>
                  <td class="email-box-cell" style="padding:4px 18px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-collapse:collapse;">
                      ${rowsHtml}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 24px 26px 24px;">
              <p style="margin:0;font-family:${THEME.fontSans};font-size:12px;line-height:1.5;color:${THEME.ink};">
                ${escapeHtml(
                  isBusiness
                    ? "Esta es una notificación automática."
                    : "Esta es una notificación automática. ¡Gracias por elegirnos! Esperamos verte pronto.",
                )}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  const text = [heading, "", ...details.map((d) => d.text), ""].join("\n");
  return { subject, html, text };
}

export async function notifyAppointmentChange(
  input: AppointmentNotificationInput,
) {
  const from = getEnv("EMAIL_FROM");
  const businessEmail = getEnv("BUSINESS_EMAIL");
  const transporter = createTransporter();

  const recipients: Array<{ to: string; target: "client" | "business" }> = [
    { to: input.clientEmail, target: "client" },
    { to: businessEmail, target: "business" },
  ];

  const results = await Promise.allSettled(
    recipients.map(({ to, target }) => {
      const msg = renderMessage(input, target);
      return transporter.sendMail({
        from,
        to,
        replyTo: target === "business" ? input.clientEmail : businessEmail,
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      });
    }),
  );

  results.forEach((res, i) => {
    if (res.status === "rejected") {
      console.error(
        `[Mailer] Falló envío (${input.event}) a ${recipients[i].target} <${recipients[i].to}>:`,
        res.reason,
      );
    }
  });

  return results;
}
