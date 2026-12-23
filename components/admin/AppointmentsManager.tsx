"use client";

import { useEffect, useState } from "react";
import {
  AdminCard,
  Field,
  Pill,
  inputCls,
} from "@/components/admin/AdminKit";
import Icon from "@/components/ui/Icon";
import {
  APPOINTMENTS_EVENT,
  addClosure,
  formatDate,
  formatTime,
  getAppointments,
  getClosures,
  getNotifications,
  mailtoFor,
  removeAppointment,
  removeClosure,
  setAppointmentStatus,
  ymd,
  type Appointment,
  type AppointmentNotification,
  type AppointmentStatus,
  type Closure,
} from "@/lib/appointments";

type Filter = "all" | AppointmentStatus;

function StatusPill({ status }: { status: AppointmentStatus }) {
  if (status === "approved") return <Pill tone="primary">Approved</Pill>;
  if (status === "declined") return <Pill tone="error">Declined</Pill>;
  return <Pill tone="tertiary">Pending</Pill>;
}

export default function AppointmentsManager() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [closures, setClosures] = useState<Closure[]>([]);
  const [notifications, setNotifications] = useState<AppointmentNotification[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(ymd(new Date()));
    const load = () => {
      setAppointments(getAppointments());
      setClosures(getClosures());
      setNotifications(getNotifications());
    };
    load();
    window.addEventListener(APPOINTMENTS_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(APPOINTMENTS_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);

  const sorted = [...appointments].sort((a, b) =>
    `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`),
  );
  const visible = sorted.filter(
    (appointment) => filter === "all" || appointment.status === filter,
  );

  const pending = appointments.filter((a) => a.status === "pending").length;
  const approved = appointments.filter((a) => a.status === "approved").length;
  const declined = appointments.filter((a) => a.status === "declined").length;
  /** The decision email for an appointment, once it has been decided. */
  const noteFor = (appointment: Appointment) =>
    appointment.status === "pending"
      ? undefined
      : notifications.find(
          (notification) =>
            notification.appointmentId === appointment.id &&
            notification.status === appointment.status,
        );

  const stats = [
    { label: "Pending approval", value: pending, icon: "hourglass_top", tone: "bg-tertiary-fixed text-on-tertiary-fixed" },
    { label: "Approved", value: approved, icon: "check_circle", tone: "bg-primary-fixed text-on-primary-fixed" },
    { label: "Declined", value: declined, icon: "cancel", tone: "bg-error-container text-on-error-container" },
    { label: "Busy ranges", value: closures.length, icon: "event_busy", tone: "bg-secondary-fixed text-on-secondary-fixed" },
  ];

  const addBusyRange = () => {
    setError("");
    if (!from || !to) {
      setError("Pick both a start and an end date.");
      return;
    }
    if (to < from) {
      setError("The end date must be on or after the start date.");
      return;
    }
    addClosure({ from, to, reason: reason.trim() || "Studio busy" });
    setFrom("");
    setTo("");
    setReason("");
  };

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: `All (${appointments.length})` },
    { id: "pending", label: `Pending (${pending})` },
    { id: "approved", label: `Approved (${approved})` },
    { id: "declined", label: `Declined (${declined})` },
  ];

  return (
    <div>
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg bg-surface-container-lowest p-5 shadow-md shadow-primary/10"
          >
            <span className={`mb-3 flex h-9 w-9 items-center justify-center rounded-full ${stat.tone}`}>
              <Icon name={stat.icon} filled className="text-lg" />
            </span>
            <p className="text-2xl font-extrabold text-on-surface">{stat.value}</p>
            <p className="text-xs font-medium text-on-surface-variant">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <AdminCard
            icon="calendar_month"
            title="Appointment requests"
            subtitle="Approve or decline what clients requested online."
            aside={
              <div className="flex flex-wrap gap-1 rounded-full bg-surface-container-low p-1">
                {filters.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    aria-pressed={filter === entry.id}
                    onClick={() => setFilter(entry.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                      filter === entry.id
                        ? "bg-surface-container-lowest text-primary shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            }
          >
            {visible.length === 0 ? (
              <p className="rounded-lg bg-surface-container-low px-4 py-10 text-center text-sm text-on-surface-variant">
                Nothing here yet. Requests made on the booking page appear here
                for approval.
              </p>
            ) : (
              <ul className="space-y-3">
                {visible.map((appointment) => (
                  <li
                    key={appointment.id}
                    className="rounded-lg border border-outline-variant/50 p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-on-surface">
                            {appointment.name}
                          </p>
                          <StatusPill status={appointment.status} />
                          {appointment.date >= today &&
                          appointment.status !== "declined" ? (
                            <Pill tone="secondary">Upcoming</Pill>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm font-medium text-on-surface">
                          <Icon name="event" className="mr-1 text-base text-primary" />
                          {formatDate(appointment.date)} ·{" "}
                          {formatTime(appointment.time)}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {appointment.service} · Ref {appointment.ref}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {appointment.phone || "No phone"}
                          {appointment.email ? ` · ${appointment.email}` : ""}
                        </p>
                        {appointment.notes ? (
                          <p className="mt-1 rounded bg-surface-container-low px-3 py-1.5 text-xs italic text-on-surface-variant">
                            “{appointment.notes}”
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setAppointmentStatus(appointment.id, "approved")
                          }
                          disabled={appointment.status === "approved"}
                          className="inline-flex items-center gap-1 rounded-full bg-primary-fixed px-3 py-1.5 text-xs font-bold text-on-primary-fixed transition-colors hover:bg-primary hover:text-on-primary disabled:opacity-50"
                        >
                          <Icon name="check" className="text-sm" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAppointmentStatus(appointment.id, "declined")
                          }
                          disabled={appointment.status === "declined"}
                          className="inline-flex items-center gap-1 rounded-full bg-error-container px-3 py-1.5 text-xs font-bold text-on-error-container transition-opacity hover:opacity-80 disabled:opacity-50"
                        >
                          <Icon name="close" className="text-sm" />
                          Decline
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete appointment for ${appointment.name}`}
                          onClick={() => removeAppointment(appointment.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
                        >
                          <Icon name="delete" className="text-base" />
                        </button>
                        {noteFor(appointment) ? (
                          <a
                            href={mailtoFor(noteFor(appointment)!)}
                            aria-label={`Email the decision to ${appointment.email}`}
                            className="inline-flex items-center gap-1 rounded-full bg-tertiary-fixed px-3 py-1.5 text-xs font-bold text-on-tertiary-fixed transition-opacity hover:opacity-80"
                          >
                            <Icon name="mail" className="text-sm" />
                            Email
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>
        </div>

        <div className="space-y-6 xl:col-span-4">
          <AdminCard
            icon="event_busy"
            title="Studio busy dates"
            subtitle="Block a date range: the booking calendar closes those days."
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="From" htmlFor="busy-from">
                <input
                  id="busy-from"
                  type="date"
                  className={inputCls}
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </Field>
              <Field label="To" htmlFor="busy-to">
                <input
                  id="busy-to"
                  type="date"
                  className={inputCls}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </Field>
            </div>
            <Field label="Reason" htmlFor="busy-reason">
              <input
                id="busy-reason"
                className={inputCls}
                placeholder="Holiday, private event, renovation…"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </Field>
            {error ? (
              <p className="rounded-lg bg-error-container px-4 py-2.5 text-sm text-on-error-container">
                {error}
              </p>
            ) : null}
            <button
              type="button"
              onClick={addBusyRange}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-on-primary shadow-md shadow-primary/25"
            >
              <Icon name="add" className="text-base" />
              Add busy range
            </button>

            {closures.length > 0 ? (
              <ul className="space-y-2">
                {closures.map((closure) => (
                  <li
                    key={closure.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-surface-container-low px-4 py-2.5 text-sm"
                  >
                    <span>
                      <span className="block font-bold text-on-surface">
                        {formatDate(closure.from)}
                        {closure.to !== closure.from
                          ? ` → ${formatDate(closure.to)}`
                          : ""}
                      </span>
                      <span className="block text-xs text-on-surface-variant">
                        {closure.reason}
                      </span>
                    </span>
                    <button
                      type="button"
                      aria-label="Remove busy range"
                      onClick={() => removeClosure(closure.id)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-error-container hover:text-on-error-container"
                    >
                      <Icon name="delete" className="text-base" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-on-surface-variant">
                No blocked dates. The calendar follows the regular hours.
              </p>
            )}
          </AdminCard>

          <div className="rounded-lg bg-surface-container-low p-5 text-xs leading-relaxed text-on-surface-variant">
            <Icon name="notifications" className="mr-1 text-base text-primary" />
            Clients see the approved / declined status on the booking page. Real
            email or SMS notifications need the CMS backend connected.
          </div>
        </div>
      </div>
    </div>
  );
}
