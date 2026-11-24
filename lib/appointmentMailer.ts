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
  priceLabel?: string;
  previousDateLabel?: string;
  previousTimeLabel?: string;
  notes?: string;
}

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

const COPY: Record<
  AppointmentEvent,
  {
    clientSubject: (d: AppointmentNotificationInput) => string;
    businessSubject: (d: AppointmentNotificationInput) => string;
    clientHeading: string;
    businessHeading: string;
  }
> = {
  created: {
    clientSubject: (d) => `Turno confirmado (#${d.bookingCode}) - ${d.serviceName}`,
    businessSubject: (d) => `Nuevo turno (#${d.bookingCode}) - ${d.clientName}`,
    clientHeading: "¡Tu turno quedó confirmado!",
    businessHeading: "Nuevo turno registrado",
  },
  updated: {
    clientSubject: (d) => `Turno modificado (#${d.bookingCode}) - ${d.serviceName}`,
    businessSubject: (d) => `Turno modificado (#${d.bookingCode}) - ${d.clientName}`,
    clientHeading: "Tu turno fue modificado",
    businessHeading: "Un turno fue modificado",
  },
  deleted: {
    clientSubject: (d) => `Turno cancelado (#${d.bookingCode}) - ${d.serviceName}`,
    businessSubject: (d) => `Turno cancelado (#${d.bookingCode}) - ${d.clientName}`,
    clientHeading: "Tu turno fue cancelado",
    businessHeading: "Un turno fue cancelado / eliminado",
  },
};

function renderMessage(
  input: AppointmentNotificationInput,
  target: "client" | "business"
) {
  const copy = COPY[input.event];
  const isBusiness = target === "business";

  const subject = isBusiness
    ? copy.businessSubject(input)
    : copy.clientSubject(input);

  const heading = isBusiness ? copy.businessHeading : copy.clientHeading;

  const rows: string[] = [
    `Código: <strong>${escapeHtml(input.bookingCode)}</strong>`,
    isBusiness
      ? `Cliente: <strong>${escapeHtml(input.clientName)}</strong> (${escapeHtml(input.clientEmail)})${
          input.clientPhone ? ` · Tel: ${escapeHtml(input.clientPhone)}` : ""
        }`
      : `Hola <strong>${escapeHtml(input.clientName)}</strong>,`,
    `Servicio: <strong>${escapeHtml(input.serviceName)}</strong>`,
    `Fecha: <strong>${escapeHtml(input.dateLabel)}</strong>`,
    `Hora: <strong>${escapeHtml(input.timeLabel)}</strong>`,
  ];

  if (
    input.event === "updated" &&
    input.previousDateLabel &&
    input.previousTimeLabel
  ) {
    rows.push(
      `Horario anterior: ${escapeHtml(input.previousDateLabel)} - ${escapeHtml(
        input.previousTimeLabel
      )}`
    );
  }

  if (input.priceLabel) {
    rows.push(`Precio: ${escapeHtml(input.priceLabel)}`);
  }

  if (input.notes) {
    rows.push(`Notas: ${escapeHtml(input.notes)}`);
  }

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #111827;">
      <h3>${escapeHtml(heading)}</h3>
      ${rows.map((r) => `<p style="margin: 4px 0;">${r}</p>`).join("")}
    </div>
  `.trim();

  const text = rows
    .map((r) => r.replace(/<[^>]+>/g, ""))
    .join("\n");

  return { subject, html, text };
}

export async function notifyAppointmentChange(
  input: AppointmentNotificationInput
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
    })
  );

  results.forEach((res, i) => {
    if (res.status === "rejected") {
      console.error(
        `[Mailer] Falló envío (${input.event}) a ${recipients[i].target} <${recipients[i].to}>:`,
        res.reason
      );
    }
  });

  return results;
}