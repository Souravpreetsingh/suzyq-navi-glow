"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Icon from "@/components/ui/Icon";
import { services } from "@/content/services";
import {
  addAppointment,
  formatDate,
  formatTime,
  getAppointments,
  getClosures,
  getNotifications,
  isClosed,
  markNotificationsRead,
  parseYmd,
  ymd,
  APPOINTMENTS_EVENT,
  type Appointment,
  type AppointmentNotification,
  type Closure,
} from "@/lib/appointments";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Hourly slots inside the studio's hours: closed Mondays, shorter Sundays. */
function slotsFor(date: string): string[] {
  const weekday = parseYmd(date).getDay();
  if (weekday === 1) return [];
  const close = weekday === 0 ? 18 : 20;
  const slots: string[] = [];
  for (let hour = 10; hour < close; hour++)
    slots.push(`${String(hour).padStart(2, "0")}:00`);
  return slots;
}

function StatusPill({ status }: { status: Appointment["status"] }) {
  if (status === "approved")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-primary-fixed px-3 py-1 text-xs font-bold text-on-primary-fixed">
        <Icon name="check_circle" filled className="text-sm" />
        Approved
      </span>
    );
  if (status === "declined")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-error-container px-3 py-1 text-xs font-bold text-on-error-container">
        <Icon name="cancel" filled className="text-sm" />
        Declined
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-fixed px-3 py-1 text-xs font-bold text-on-tertiary-fixed">
      <Icon name="hourglass_top" className="text-sm" />
      Awaiting approval
    </span>
  );
}

export default function BookingCalendar() {
  const [today, setToday] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [closures, setClosures] = useState<Closure[]>([]);
  const [notifications, setNotifications] = useState<AppointmentNotification[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [service, setService] = useState(services[0].name);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<Appointment | null>(null);
  const [lookup, setLookup] = useState("");
  const [lookupResults, setLookupResults] = useState<Appointment[] | null>(null);
  const [inboxEmail, setInboxEmail] = useState("");
  const [inboxOpen, setInboxOpen] = useState("");

  useEffect(() => {
    const now = new Date();
    setToday(ymd(now));
    setCursor(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
    );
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

  const cells = useMemo(() => {
    if (!cursor) return [];
    const [year, month] = cursor.split("-").map(Number);
    const first = new Date(year, month - 1, 1);
    const days = new Date(year, month, 0).getDate();
    const out: (string | null)[] = Array(first.getDay()).fill(null);
    for (let day = 1; day <= days; day++)
      out.push(ymd(new Date(year, month - 1, day)));
    return out;
  }, [cursor]);

  const currentMonth = today?.slice(0, 7) ?? "";
  const monthLabel = cursor
    ? parseYmd(`${cursor}-01`).toLocaleDateString("en-CA", {
        month: "long",
        year: "numeric",
      })
    : "";

  const shiftMonth = (delta: number) => {
    if (!cursor) return;
    const [year, month] = cursor.split("-").map(Number);
    const next = new Date(year, month - 1 + delta, 1);
    setCursor(
      `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`,
    );
  };

  const dayDisabled = (date: string) => {
    if (!today || date < today) return true;
    if (parseYmd(date).getDay() === 1) return true;
    return isClosed(date, closures);
  };

  const taken = (date: string, time: string) =>
    appointments.some(
      (a) =>
        a.date === date && a.time === time && a.status !== "declined",
    );

  const slots = selectedDate
    ? slotsFor(selectedDate).filter((time) => {
        if (taken(selectedDate, time)) return false;
        if (today === selectedDate) {
          const now = new Date();
          const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
          if (time <= hm) return false;
        }
        return true;
      })
    : [];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!selectedDate || !selectedTime) {
      setError("Pick a date and a time first.");
      return;
    }
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please add your email - approvals and declines are sent there.");
      return;
    }
    const appointment = addAppointment({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      service,
      date: selectedDate,
      time: selectedTime,
      notes: notes.trim(),
    });
    setSubmitted(appointment);
    setName("");
    setPhone("");
    setEmail("");
    setNotes("");
    setSelectedDate(null);
    setSelectedTime(null);
  };

  const find = () => {
    const query = lookup.trim().toLowerCase();
    if (!query) return;
    const matches = appointments
      .filter(
        (a) =>
          a.phone.toLowerCase().includes(query) ||
          a.email.toLowerCase().includes(query) ||
          a.ref.toLowerCase() === query,
      )
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
    setLookupResults(matches);
  };

  const inboxList = inboxOpen
    ? notifications
        .filter((notification) => notification.email === inboxOpen)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];

  return (
    <div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Calendar */}
        <div className="rounded-lg bg-surface-container-lowest p-6 shadow-lg shadow-primary/10 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              disabled={!cursor || cursor <= currentMonth}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant transition-colors hover:text-primary disabled:opacity-40"
            >
              <Icon name="chevron_left" />
            </button>
            <p className="text-base font-bold text-on-surface">{monthLabel}</p>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant transition-colors hover:text-primary"
            >
              <Icon name="chevron_right" />
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-1">
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((date, index) => {
              if (!date) return <span key={`pad-${index}`} />;
              const disabled = dayDisabled(date);
              const selected = selectedDate === date;
              const busy = isClosed(date, closures);
              return (
                <button
                  key={date}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  aria-label={`${formatDate(date)}${busy ? ", studio busy" : ""}`}
                  onClick={() => {
                    setSelectedDate(date);
                    setSelectedTime(null);
                  }}
                  className={`relative flex h-10 items-center justify-center rounded-full text-sm font-medium transition-all duration-150 ${
                    selected
                      ? "bg-primary text-on-primary shadow-md shadow-primary/25"
                      : disabled
                        ? "text-on-surface-variant/40"
                        : "text-on-surface hover:bg-primary-fixed hover:text-on-primary-fixed"
                  } ${date === today ? "ring-2 ring-primary/40" : ""}`}
                >
                  {Number(date.slice(-2))}
                  {busy && !selected ? (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-error" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-on-surface-variant">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-primary" /> Today
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-error" /> Studio busy
            </span>
            <span className="inline-flex items-center gap-1">
              <Icon name="block" className="text-xs" /> Mondays closed
            </span>
          </div>

          <div className="mt-5 border-t border-outline-variant/50 pt-5">
            <p className="mb-3 text-sm font-bold text-on-surface">
              {selectedDate ? `Times on ${formatDate(selectedDate)}` : "Pick a date to see times"}
            </p>
            {selectedDate ? (
              slots.length > 0 ? (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((time) => (
                    <button
                      key={time}
                      type="button"
                      aria-pressed={selectedTime === time}
                      onClick={() => setSelectedTime(time)}
                      className={`rounded-full px-2 py-2 text-xs font-bold transition-all ${
                        selectedTime === time
                          ? "bg-primary text-on-primary shadow-md shadow-primary/25"
                          : "bg-surface-container-low text-on-surface-variant hover:bg-primary-fixed hover:text-on-primary-fixed"
                      }`}
                    >
                      {formatTime(time)}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-surface-container-low px-4 py-4 text-sm text-on-surface-variant">
                  No times left that day. Try another date.
                </p>
              )
            ) : (
              <p className="rounded-lg bg-surface-container-low px-4 py-4 text-sm text-on-surface-variant">
                Open hours: Tue–Sat 10 AM–8 PM · Sun 10 AM–6 PM · Mon closed.
              </p>
            )}
          </div>
        </div>

        {/* Form */}
        <div className="rounded-lg bg-surface-container-lowest p-6 shadow-lg shadow-secondary/10 lg:col-span-5">
          {submitted ? (
            <div className="flex h-full flex-col justify-center text-center">
              <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed text-primary">
                <Icon name="check_circle" filled className="text-3xl" />
              </span>
              <h3 className="text-xl font-extrabold text-on-surface">
                Appointment requested
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant">
                {formatDate(submitted.date)} · {formatTime(submitted.time)}
                <br />
                {submitted.service}
              </p>
              <p className="mx-auto mt-3 rounded-full bg-tertiary-fixed px-4 py-1.5 text-xs font-bold text-on-tertiary-fixed">
                Reference {submitted.ref} · awaiting studio approval
              </p>
              <p className="mt-3 text-xs text-on-surface-variant">
                The studio reviews every request. Your approval or decline is
                sent to the email you gave, and you can read it in the email
                inbox below.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(null)}
                className="mx-auto mt-5 rounded-full bg-surface-container-low px-5 py-2.5 text-sm font-bold text-on-surface-variant hover:text-primary"
              >
                Book another
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div>
                <h3 className="text-lg font-extrabold text-on-surface">
                  Book your appointment
                </h3>
                <p className="text-sm text-on-surface-variant">
                  Request a time; the studio confirms it.
                </p>
              </div>
              <div className="rounded-full bg-surface-container-low px-4 py-2.5 text-sm font-bold text-on-surface">
                {selectedDate && selectedTime ? (
                  <span className="inline-flex items-center gap-2">
                    <Icon name="event" filled className="text-base text-primary" />
                    {formatDate(selectedDate)} · {formatTime(selectedTime)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-on-surface-variant">
                    <Icon name="event" className="text-base" />
                    Choose a date and time
                  </span>
                )}
              </div>
              <div>
                <label htmlFor="bk-service" className="mb-1.5 block pl-1 text-sm font-medium text-on-surface">
                  Service
                </label>
                <select
                  id="bk-service"
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className="w-full rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                >
                  {services.map((entry) => (
                    <option key={entry.slug}>{entry.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="bk-name" className="mb-1.5 block pl-1 text-sm font-medium text-on-surface">
                  Your name
                </label>
                <input
                  id="bk-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div>
                  <label htmlFor="bk-phone" className="mb-1.5 block pl-1 text-sm font-medium text-on-surface">
                    Phone (optional)
                  </label>
                  <input
                    id="bk-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(437) 000-0000"
                    className="w-full rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                </div>
                <div>
                  <label htmlFor="bk-email" className="mb-1.5 block pl-1 text-sm font-medium text-on-surface">
                    Email
                  </label>
                  <input
                    id="bk-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                  <p className="mt-1 pl-1 text-[11px] text-on-surface-variant">
                    Your approval or decline is sent here.
                  </p>
                </div>
              </div>
              <div>
                <label htmlFor="bk-notes" className="mb-1.5 block pl-1 text-sm font-medium text-on-surface">
                  Notes (optional)
                </label>
                <textarea
                  id="bk-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything the studio should know?"
                  className="w-full rounded-lg border border-outline-variant/70 bg-surface-container-low px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
                />
              </div>
              {error ? (
                <p className="flex items-start gap-2 rounded-lg bg-error-container px-4 py-2.5 text-sm text-on-error-container">
                  <Icon name="error" className="mt-0.5 text-base" />
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-base font-bold text-on-primary shadow-lg shadow-primary/25 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                Request appointment
                <Icon name="arrow_forward" className="text-lg" />
              </button>
              <p className="text-center text-[11px] text-on-surface-variant">
                Requests are pending until the studio approves them.
              </p>
            </form>
          )}
        </div>
      </div>

      {/* Status lookup: how the customer hears back in this demo */}
      <div className="mt-6 rounded-lg bg-surface-container-low p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h3 className="inline-flex items-center gap-2 text-lg font-extrabold text-on-surface">
              <Icon name="notifications" filled className="text-primary" />
              Check your appointment
            </h3>
            <p className="text-sm text-on-surface-variant">
              Enter the phone, email or reference you booked with to see if the
              studio approved it.
            </p>
          </div>
          <div className="flex w-full gap-2 md:w-auto">
            <input
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") find();
              }}
              placeholder="Phone, email or SQ-…"
              aria-label="Look up an appointment"
              className="w-full rounded-full border border-outline-variant/70 bg-surface-container-lowest px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 md:w-64"
            />
            <button
              type="button"
              onClick={find}
              className="shrink-0 rounded-full bg-secondary px-5 py-2.5 text-sm font-bold text-on-secondary shadow-md shadow-secondary/25 transition-colors hover:bg-secondary/90"
            >
              Find
            </button>
          </div>
        </div>
        {lookupResults !== null ? (
          lookupResults.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {lookupResults.map((appointment) => (
                <li
                  key={appointment.id}
                  className="flex flex-col justify-between gap-2 rounded-lg bg-surface-container-lowest px-4 py-3 text-sm sm:flex-row sm:items-center"
                >
                  <span>
                    <span className="font-bold text-on-surface">
                      {formatDate(appointment.date)} ·{" "}
                      {formatTime(appointment.time)}
                    </span>
                    <span className="block text-xs text-on-surface-variant">
                      {appointment.service} · Ref {appointment.ref}
                    </span>
                  </span>
                  <StatusPill status={appointment.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg bg-surface-container-lowest px-4 py-3 text-sm text-on-surface-variant">
              No appointment found for that. Try the phone number you booked
              with.
            </p>
          )
        ) : null}
      </div>

      {/* The email updates addressed to the customer */}
      <div className="mt-6 rounded-lg bg-surface-container-lowest p-6 shadow-md shadow-primary/10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h3 className="inline-flex items-center gap-2 text-lg font-extrabold text-on-surface">
              <Icon name="mail" filled className="text-primary" />
              Email updates
            </h3>
            <p className="max-w-xl text-sm text-on-surface-variant">
              Approvals and declines are addressed to the email you booked
              with. Enter it here to read them.
            </p>
          </div>
          <div className="flex w-full gap-2 md:w-auto">
            <input
              type="email"
              value={inboxEmail}
              onChange={(e) => setInboxEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                const key = inboxEmail.trim().toLowerCase();
                setInboxOpen(key);
                markNotificationsRead(key);
              }}
              placeholder="you@example.com"
              aria-label="Email for updates"
              className="w-full rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 md:w-64"
            />
            <button
              type="button"
              onClick={() => {
                const key = inboxEmail.trim().toLowerCase();
                setInboxOpen(key);
                markNotificationsRead(key);
              }}
              className="shrink-0 rounded-full bg-tertiary px-5 py-2.5 text-sm font-bold text-on-tertiary shadow-md shadow-tertiary/25"
            >
              Open inbox
            </button>
          </div>
        </div>
        {inboxOpen ? (
          inboxList.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {inboxList.map((notification) => (
                <li
                  key={notification.id}
                  className="rounded-lg border border-outline-variant/50 p-4"
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <p className="font-bold text-on-surface">
                      {notification.subject}
                    </p>
                    <StatusPill status={notification.status} />
                  </div>
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    {notification.body}
                  </p>
                  <p className="mt-1 text-[11px] text-on-surface-variant/80">
                    To {notification.email} ·{" "}
                    {new Date(notification.createdAt).toLocaleString("en-CA")}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-lg bg-surface-container-low px-4 py-3 text-sm text-on-surface-variant">
              No email updates for {inboxOpen} yet. They appear once the studio
              approves or declines your request.
            </p>
          )
        ) : null}
      </div>
    </div>
  );
}
