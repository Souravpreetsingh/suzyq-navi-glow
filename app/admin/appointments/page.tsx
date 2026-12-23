"use client";

import AdminShell from "@/components/admin/AdminShell";
import AppointmentsManager from "@/components/admin/AppointmentsManager";
import { PageIntro } from "@/components/admin/AdminKit";
import { Pill } from "@/components/admin/AdminKit";
import Icon from "@/components/ui/Icon";

export default function AdminAppointmentsPage() {
  return (
    <AdminShell title="Appointments">
      <PageIntro
        icon="calendar_month"
        title="Appointments"
        description="Approve or decline client requests, and block the dates the studio is busy."
      >
        <Pill tone="secondary">
          <Icon name="notifications" className="text-[12px]" />
          Booking control
        </Pill>
      </PageIntro>
      <AppointmentsManager />
    </AdminShell>
  );
}
