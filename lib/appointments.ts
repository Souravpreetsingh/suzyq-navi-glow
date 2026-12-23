/**
 * Appointment data for the demo CMS.
 *
 * There is no backend yet, so the public booking form and the admin panel
 * share this browser's localStorage. Swapping these helpers for API calls is
 * the only thing needed to go live.
 */

export type AppointmentStatus = "pending" | "approved" | "declined";

export type Appointment = {
  id: string;
  ref: string;
  name: string;
  phone: string;
  email: string;
  service: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h)
  notes: string;
  status: AppointmentStatus;
  createdAt: string;
};

export type Closure = {
  id: string;
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
  reason: string;
};

/** A decision addressed to the customer's email (the "sent" notification). */
export type AppointmentNotification = {
  id: string;
  appointmentId: string;
  email: string;
  ref: string;
  status: Exclude<AppointmentStatus, "pending">;
  subject: string;
  body: string;
  createdAt: string;
  read: boolean;
};

const APPOINTMENTS_KEY = "sq-appointments";
const CLOSURES_KEY = "sq-closures";
const NOTIFICATIONS_KEY = "sq-notifications";

/** Fired on every write so open views (admin badge, tables) refresh. */
export const APPOINTMENTS_EVENT = "sq-appointments-changed";

function read<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? (list as T[]) : [];
  } catch {
    return [];
  }
}

function write(key: string, value: unknown[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // private mode: the session still works in memory
  }
  window.dispatchEvent(new Event(APPOINTMENTS_EVENT));
}

export const getAppointments = () => read<Appointment>(APPOINTMENTS_KEY);
export const getClosures = () => read<Closure>(CLOSURES_KEY);

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`;
}

function makeRef() {
  return `SQ-${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

export function addAppointment(
  input: Omit<Appointment, "id" | "ref" | "status" | "createdAt">,
): Appointment {
  const appointment: Appointment = {
    ...input,
    id: makeId("apt"),
    ref: makeRef(),
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  write(APPOINTMENTS_KEY, [...getAppointments(), appointment]);
  return appointment;
}

export function setAppointmentStatus(id: string, status: AppointmentStatus) {
  const appointment = getAppointments().find((entry) => entry.id === id);
  write(
    APPOINTMENTS_KEY,
    getAppointments().map((entry) =>
      entry.id === id ? { ...entry, status } : entry,
    ),
  );
  if (!appointment || status === "pending" || !appointment.email) return;
  const approved = status === "approved";
  const notification: AppointmentNotification = {
    id: makeId("note"),
    appointmentId: appointment.id,
    email: appointment.email.toLowerCase(),
    ref: appointment.ref,
    status,
    subject: approved
      ? `Your appointment is approved · ${appointment.ref}`
      : `Your appointment request was declined · ${appointment.ref}`,
    body: approved
      ? `Hi ${appointment.name}, your ${appointment.service} appointment on ${formatDate(appointment.date)} at ${formatTime(appointment.time)} is approved. See you at 48 Avondale Blvd, Brampton. Reply to this email or call (437) 991-7595 to reschedule.`
      : `Hi ${appointment.name}, unfortunately we can't take your ${appointment.service} request on ${formatDate(appointment.date)} at ${formatTime(appointment.time)}. Please pick another time on our website or call (437) 991-7595 and we'll find one together.`,
    createdAt: new Date().toISOString(),
    read: false,
  };
  write(NOTIFICATIONS_KEY, [...getNotifications(), notification]);
}

export const getNotifications = () => read<AppointmentNotification>(NOTIFICATIONS_KEY);

export function markNotificationsRead(email: string) {
  const key = email.toLowerCase();
  write(
    NOTIFICATIONS_KEY,
    getNotifications().map((notification) =>
      notification.email === key
        ? { ...notification, read: true }
        : notification,
    ),
  );
}

/** A pre-filled draft so the studio can send the email from its own mail client. */
export function mailtoFor(notification: AppointmentNotification) {
  return `mailto:${notification.email}?subject=${encodeURIComponent(notification.subject)}&body=${encodeURIComponent(notification.body)}`;
}

export function removeAppointment(id: string) {
  write(
    APPOINTMENTS_KEY,
    getAppointments().filter((appointment) => appointment.id !== id),
  );
}

export function addClosure(input: Omit<Closure, "id">): Closure {
  const closure: Closure = { ...input, id: makeId("closure") };
  write(CLOSURES_KEY, [...getClosures(), closure]);
  return closure;
}

export function removeClosure(id: string) {
  write(
    CLOSURES_KEY,
    getClosures().filter((closure) => closure.id !== id),
  );
}

/** Is the date inside any "studio busy" range? */
export function isClosed(date: string, closures: Closure[]) {
  return closures.some((closure) => closure.from <= date && date <= closure.to);
}

/** YYYY-MM-DD in local time. */
export function ymd(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function parseYmd(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatDate(value: string) {
  return parseYmd(value).toLocaleDateString("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTime(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 === 0 ? 12 : hour % 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}
