import {
  APPOINTMENT_WORKING_DAYS,
  CALENDAR_MONTH_INDEX_OFFSET,
  DATE_PART_PAD_LENGTH,
  DAYS_TO_ADVANCE_FOR_NEXT_APPOINTMENT,
} from "@/app/constants";
import { isValidAppointmentDateKey } from "@/app/validations";

const argentinaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const argentinaDateTimeFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function getArgentinaDateKey(date: Date) {
  const parts = argentinaDateFormatter.formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

  return `${values.year}-${values.month}-${values.day}`;
}

export function isAppointmentInPast(
  dateKey: string,
  startTime: string,
  now = new Date(),
) {
  const timeMatch =
    /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/.exec(startTime);
  if (!isValidAppointmentDateKey(dateKey) || !timeMatch) {
    return true;
  }

  const parts = argentinaDateTimeFormatter.formatToParts(now);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  const currentDateTime = `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
  const appointmentDateTime = `${dateKey}T${timeMatch[1]}:${timeMatch[2]}`;

  return appointmentDateTime <= currentDateTime;
}

export function formatAppointmentDate(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("es-AR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  })
    .format(new Date(year, month - 1, day))
    .replace(",", "");
}

export function getNextAppointmentDate(
  today: string,
  workingDays: number[] = APPOINTMENT_WORKING_DAYS,
) {
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(
    Date.UTC(
      year,
      month - CALENDAR_MONTH_INDEX_OFFSET,
      day + DAYS_TO_ADVANCE_FOR_NEXT_APPOINTMENT,
    ),
  );

  while (!workingDays.includes(date.getUTCDay())) {
    date.setUTCDate(date.getUTCDate() + 1);
  }

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + CALENDAR_MONTH_INDEX_OFFSET).padStart(
      DATE_PART_PAD_LENGTH,
      "0",
    ),
    String(date.getUTCDate()).padStart(DATE_PART_PAD_LENGTH, "0"),
  ].join("-");
}
