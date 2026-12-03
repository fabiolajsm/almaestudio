import { hasSameOrigin } from "@/lib/adminSession";
import {
  deleteAppointmentReservation,
  getAppointmentForCustomer,
  SupabaseRequestError,
} from "@/lib/supabaseAdmin";
import {
  deleteCalendarAppointment,
  GoogleCalendarIntegrationError,
} from "@/lib/googleCalendar";
import {
  formatAppointmentDate,
  isAppointmentInPast,
} from "@/app/Appoinments/appointmentDates";
import { getAppointmentSettings } from "@/lib/appointmentSettings";
import { notifyAppointmentChange } from "@/lib/appointmentMailer";
import { validateAppointmentLookupCredentials } from "@/app/validations";
import { ERROR_MESSAGES, MAX_LOOKUP_REQUEST_BYTES } from "@/app/constants";

export const runtime = "nodejs";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) {
    return Response.json({ error: "Solicitud no válida." }, { status: 403 });
  }

  let body: unknown;
  try {
    const bodyText = await request.text();
    if (Buffer.byteLength(bodyText) > MAX_LOOKUP_REQUEST_BYTES) {
      return Response.json(
        { error: "La solicitud es demasiado grande." },
        { status: 413 },
      );
    }

    body = JSON.parse(bodyText);
  } catch {
    return Response.json(
      { error: "El pedido no tiene un formato válido." },
      { status: 400 },
    );
  }

  if (!isRecord(body)) {
    return Response.json(
      { error: "El pedido no tiene un formato válido." },
      { status: 400 },
    );
  }

  const credentials = validateAppointmentLookupCredentials(body);
  if (body.action !== "cancel" || !credentials.success) {
    return Response.json(
      { error: "Ingresá un código de reserva y un email válidos." },
      { status: 400 },
    );
  }
  const reservationCode = Number(credentials.data.reservationCode);
  const { email } = credentials.data;

  try {
    const appointment = await getAppointmentForCustomer(reservationCode);
    if (
      !appointment ||
      appointment.customer_email?.trim().toLocaleLowerCase() !== email
    ) {
      return Response.json(
        { error: "No encontramos una reserva activa con esos datos." },
        { status: 404 },
      );
    }

    if (
      isAppointmentInPast(
        appointment.appointment_date,
        appointment.start_time,
      )
    ) {
      return Response.json(
        { error: ERROR_MESSAGES.APPOINTMENT_ALREADY_PASSED },
        { status: 409, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (appointment.calendar_event_id) {
      await deleteCalendarAppointment(appointment.calendar_event_id);
    }

    const deleted = await deleteAppointmentReservation(appointment.id);
    if (!deleted) {
      return Response.json(
        { error: "El turno ya no se puede cancelar o no existe." },
        { status: 409 },
      );
    }

    try {
      const settings = await getAppointmentSettings();
      const serviceName = appointment.service_ids
        .map(
          (serviceId) =>
            settings.services.find((service) => service.id === serviceId)
              ?.name ?? serviceId,
        )
        .join(" + ");

      await notifyAppointmentChange({
        event: "deleted",
        bookingCode: String(appointment.reservation_code),
        clientName: appointment.customer_name ?? "",
        clientEmail: appointment.customer_email ?? email,
        clientPhone: appointment.customer_phone ?? "",
        serviceName,
        dateLabel: formatAppointmentDate(appointment.appointment_date),
        timeLabel: `${appointment.start_time.slice(0, 5)} hs`,
        studioAddress: settings.location?.addressText ?? "",
        studioMapsUrl: settings.location?.mapsUrl,
        priceLabel: `$ ${new Intl.NumberFormat("es-AR").format(appointment.total_price)}`,
      });
    } catch (error) {
      console.error("No se pudo enviar el email de cancelación del turno.", error);
    }

    return Response.json(
      { cancelled: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("No se pudo cancelar el turno con el código de reserva.", error);
    return Response.json(
      {
        error:
          error instanceof GoogleCalendarIntegrationError
            ? "No se pudo eliminar el evento de Google Calendar. El turno sigue guardado."
            : error instanceof SupabaseRequestError
              ? "No se pudo eliminar la reserva. Intentá nuevamente."
              : "No se pudo cancelar el turno. Intentá nuevamente.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
