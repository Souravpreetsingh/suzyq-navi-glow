"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import {
  AdminCard,
  Field,
  PageIntro,
  Pill,
  ResetButton,
  SaveButton,
  textareaCls,
  useAdminStore,
} from "@/components/admin/AdminKit";
import Icon from "@/components/ui/Icon";

type Day = { day: string; short: string; closed: boolean; open: string; close: string };
type Holiday = { id: string; name: string; date: string; closed: boolean; open: string; close: string };

const INITIAL: { days: Day[]; holidays: Holiday[]; banner: string } = {
  days: [
    { day: "Monday", short: "Mon", closed: true, open: "10:00", close: "20:00" },
    { day: "Tuesday", short: "Tue", closed: false, open: "10:00", close: "20:00" },
    { day: "Wednesday", short: "Wed", closed: false, open: "10:00", close: "20:00" },
    { day: "Thursday", short: "Thu", closed: false, open: "10:00", close: "20:00" },
    { day: "Friday", short: "Fri", closed: false, open: "10:00", close: "20:00" },
    { day: "Saturday", short: "Sat", closed: false, open: "10:00", close: "20:00" },
    { day: "Sunday", short: "Sun", closed: false, open: "10:00", close: "18:00" },
  ],
  holidays: [],
  banner: "",
};

const fmt = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
};

export default function AdminHoursPage() {
  const { value, update, save, reset, saved } = useAdminStore(
    "sq-admin-hours",
    INITIAL,
  );
  // Today is read after mount: rendering it on the server would mismatch.
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => {
    setToday((new Date().getDay() + 6) % 7); // Monday first
  }, []);

  const setDay = (index: number, patch: Partial<Day>) =>
    update(
      "days",
      value.days.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)),
    );

  const addHoliday = () =>
    update("holidays", [
      ...value.holidays,
      {
        id: `holiday-${Date.now()}`,
        name: "New holiday",
        date: "",
        closed: true,
        open: "10:00",
        close: "16:00",
      },
    ]);

  const setHoliday = (id: string, patch: Partial<Holiday>) =>
    update(
      "holidays",
      value.holidays.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    );

  const removeHoliday = (id: string) =>
    update(
      "holidays",
      value.holidays.filter((h) => h.id !== id),
    );

  const todayEntry = today === null ? null : value.days[today];

  return (
    <AdminShell title="Opening Hours">
      <PageIntro
        icon="schedule"
        title="Opening Hours"
        description="Manage your weekly salon hours, holiday exceptions and temporary closure notices."
      >
        <ResetButton onClick={reset} />
        <SaveButton onClick={save} saved={saved} />
      </PageIntro>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <AdminCard
            icon="calendar_month"
            title="Weekly Schedule"
            subtitle="Set regular opening & closing times for each day."
            aside={<Pill tone="neutral">EST (UTC-5)</Pill>}
          >
            <div className="divide-y divide-outline-variant/40 overflow-hidden rounded-lg border border-outline-variant/50">
              {value.days.map((entry, index) => (
                <div
                  key={entry.day}
                  className="flex flex-col gap-3 bg-surface-container-lowest px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex w-40 items-center gap-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!entry.closed}
                      aria-label={`${entry.day} open`}
                      onClick={() => setDay(index, { closed: !entry.closed })}
                      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                        entry.closed ? "bg-outline-variant" : "bg-primary"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
                          entry.closed ? "left-0.5" : "left-[18px]"
                        }`}
                      />
                    </button>
                    <span className="text-sm font-bold text-on-surface">
                      {entry.day}
                    </span>
                  </div>
                  {entry.closed ? (
                    <span className="rounded-full bg-surface-container px-3 py-1 text-xs font-bold text-on-surface-variant">
                      Closed
                    </span>
                  ) : (
                    <div className="flex items-center gap-2 text-sm">
                      <input
                        type="time"
                        aria-label={`${entry.day} opening time`}
                        value={entry.open}
                        onChange={(e) => setDay(index, { open: e.target.value })}
                        className="rounded-full border border-outline-variant/70 bg-surface-container-low px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                      />
                      <span className="text-on-surface-variant">to</span>
                      <input
                        type="time"
                        aria-label={`${entry.day} closing time`}
                        value={entry.close}
                        onChange={(e) => setDay(index, { close: e.target.value })}
                        className="rounded-full border border-outline-variant/70 bg-surface-container-low px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </AdminCard>

          <AdminCard
            icon="celebration"
            title="Special Holiday Hours"
            subtitle="Override regular hours for upcoming holidays."
            aside={
              <button
                type="button"
                onClick={addHoliday}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-4 py-2 text-sm font-bold text-on-primary-fixed transition-colors hover:bg-primary hover:text-on-primary"
              >
                <Icon name="add" className="text-base" />
                Add Holiday
              </button>
            }
          >
            {value.holidays.length === 0 ? (
              <p className="rounded-lg bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
                No holiday overrides yet.
              </p>
            ) : (
              <div className="space-y-4">
                {value.holidays.map((holiday) => (
                  <div
                    key={holiday.id}
                    className="rounded-lg border border-outline-variant/50 p-4"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <Field label="Holiday">
                        <input
                          className="w-full rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2 text-sm focus:border-primary focus:outline-none"
                          value={holiday.name}
                          onChange={(e) =>
                            setHoliday(holiday.id, { name: e.target.value })
                          }
                        />
                      </Field>
                      <Field label="Date">
                        <input
                          type="date"
                          className="w-full rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2 text-sm focus:border-primary focus:outline-none"
                          value={holiday.date}
                          onChange={(e) =>
                            setHoliday(holiday.id, { date: e.target.value })
                          }
                        />
                      </Field>
                      <Field label="Hours">
                        {holiday.closed ? (
                          <span className="block rounded-full bg-surface-container px-4 py-2 text-sm font-bold text-on-surface-variant">
                            Closed
                          </span>
                        ) : (
                          <div className="flex items-center gap-1">
                            <input
                              type="time"
                              value={holiday.open}
                              onChange={(e) =>
                                setHoliday(holiday.id, { open: e.target.value })
                              }
                              className="rounded-full border border-outline-variant/70 bg-surface-container-low px-2 py-2 text-xs"
                            />
                            <input
                              type="time"
                              value={holiday.close}
                              onChange={(e) =>
                                setHoliday(holiday.id, { close: e.target.value })
                              }
                              className="rounded-full border border-outline-variant/70 bg-surface-container-low px-2 py-2 text-xs"
                            />
                          </div>
                        )}
                      </Field>
                      <div className="flex items-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setHoliday(holiday.id, { closed: !holiday.closed })
                          }
                          className="flex-1 rounded-full bg-surface-container-low px-3 py-2 text-xs font-bold text-on-surface-variant hover:text-primary"
                        >
                          {holiday.closed ? "Set hours" : "Mark closed"}
                        </button>
                        <button
                          type="button"
                          aria-label="Remove holiday"
                          onClick={() => removeHoliday(holiday.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-error-container text-on-error-container"
                        >
                          <Icon name="delete" className="text-base" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>

          <AdminCard
            icon="campaign"
            title="Temporary Closure Message"
            subtitle="Display an urgent notice banner on your public website."
          >
            <Field
              label="Banner Message"
              htmlFor="hours-banner"
              counter={
                <span className="text-xs text-on-surface-variant">
                  {value.banner.length} / 160
                </span>
              }
            >
              <textarea
                id="hours-banner"
                rows={3}
                maxLength={160}
                placeholder="We're refreshing our studio! Back to glowing on Tuesday at 10:00 AM ✨"
                className={textareaCls}
                value={value.banner}
                onChange={(e) => update("banner", e.target.value)}
              />
            </Field>
            <p className="text-xs text-on-surface-variant">
              Appears at the top of your public Opening Hours card.
            </p>
          </AdminCard>
        </div>

        <aside className="space-y-6 xl:col-span-4">
          <AdminCard
            icon="preview"
            title="Live Website Preview"
            aside={<Pill>Public View</Pill>}
          >
            <div className="rounded-lg bg-gradient-to-br from-primary-fixed/60 via-surface-container-low to-tertiary-fixed/40 p-5 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Visit Us
              </p>
              <p className="text-lg font-extrabold text-on-surface">
                Suzy Q&apos;s Navi Glow
              </p>
              <p className="mt-1 text-sm font-bold">
                {todayEntry
                  ? todayEntry.closed
                    ? "Closed Today"
                    : `Open Today · ${fmt(todayEntry.open)} – ${fmt(todayEntry.close)}`
                  : "Open Today"}
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                48 Avondale Blvd · Brampton
              </p>
            </div>
            <div>
              <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                <Icon name="schedule" className="text-base" />
                Weekly Hours
              </p>
              <ul className="space-y-1.5 text-sm">
                {value.days.map((entry) => (
                  <li
                    key={entry.day}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="font-medium text-on-surface">
                      {entry.day}
                    </span>
                    <span className="text-on-surface-variant">
                      {entry.closed
                        ? "Closed"
                        : `${fmt(entry.open)} – ${fmt(entry.close)}`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {value.banner ? (
              <p className="rounded-full bg-primary-fixed px-3 py-2 text-xs font-medium text-on-primary-fixed">
                {value.banner}
              </p>
            ) : null}
            {value.holidays.length > 0 ? (
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Upcoming Holiday Hours
                </p>
                <ul className="space-y-1.5 text-sm">
                  {value.holidays.map((h) => (
                    <li
                      key={h.id}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="font-medium text-on-surface">
                        {h.name}
                      </span>
                      <span className="text-on-surface-variant">
                        {h.closed ? "Closed" : `${fmt(h.open)} – ${fmt(h.close)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </AdminCard>
        </aside>
      </div>
    </AdminShell>
  );
}
