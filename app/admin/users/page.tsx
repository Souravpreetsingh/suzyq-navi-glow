"use client";

import { useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import {
  AdminCard,
  PageIntro,
  Pill,
  SaveButton,
  selectCls,
  inputCls,
  useAdminStore,
} from "@/components/admin/AdminKit";
import Icon from "@/components/ui/Icon";

type Role = "Owner" | "Administrator" | "Content Editor" | "Media Manager";
type User = {
  id: string;
  name: string;
  title: string;
  email: string;
  role: Role;
  active: boolean;
  lastLogin: string;
  created: string;
};

const ROLES: Role[] = ["Owner", "Administrator", "Content Editor", "Media Manager"];

const INITIAL: { users: User[] } = {
  users: [
    { id: "u1", name: "Suzy Q. Vance", title: "Founder & Lead Stylist", email: "suzy@naviglow.com", role: "Owner", active: true, lastLogin: "Today, 9:42 AM", created: "Jan 12, 2024" },
    { id: "u2", name: "Maya Lin", title: "Studio Manager", email: "maya.lin@naviglow.com", role: "Administrator", active: true, lastLogin: "Yesterday, 4:15 PM", created: "Feb 03, 2024" },
    { id: "u3", name: "Elena M.", title: "Content Editor", email: "elena@naviglow.com", role: "Content Editor", active: true, lastLogin: "Today, 11:20 AM", created: "Mar 18, 2024" },
    { id: "u4", name: "Marcus T.", title: "Media Manager", email: "marcus@naviglow.com", role: "Media Manager", active: true, lastLogin: "Yesterday, 2:05 PM", created: "Apr 02, 2024" },
    { id: "u5", name: "Priya S.", title: "Content Editor", email: "priya@naviglow.com", role: "Content Editor", active: false, lastLogin: "Sep 12, 2024", created: "Jun 21, 2024" },
  ],
};

const roleTone = (role: Role) =>
  role === "Owner"
    ? "primary"
    : role === "Administrator"
      ? "secondary"
      : role === "Content Editor"
        ? "tertiary"
        : "neutral";

export default function AdminUsersPage() {
  const { value, update, save, saved } = useAdminStore(
    "sq-admin-users",
    INITIAL,
  );
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"All" | Role>("All");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("Content Editor");

  const users = value.users;
  const filtered = users.filter((user) => {
    const matchesSearch =
      !search ||
      `${user.name} ${user.email} ${user.title}`
        .toLowerCase()
        .includes(search.toLowerCase());
    const matchesRole = roleFilter === "All" || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const activeCount = users.filter((u) => u.active).length;
  const adminCount = users.filter(
    (u) => u.role === "Owner" || u.role === "Administrator",
  ).length;

  const setUser = (id: string, patch: Partial<User>) =>
    update(
      "users",
      users.map((user) => (user.id === id ? { ...user, ...patch } : user)),
    );

  const invite = () => {
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    update("users", [
      ...users,
      {
        id: `u-${Date.now()}`,
        name: inviteName.trim(),
        title: inviteRole,
        email: inviteEmail.trim(),
        role: inviteRole,
        active: true,
        lastLogin: "Never",
        created: new Date().toLocaleDateString("en-CA", {
          year: "numeric",
          month: "short",
          day: "2-digit",
        }),
      },
    ]);
    setInviteName("");
    setInviteEmail("");
    setInviteRole("Content Editor");
    setInviteOpen(false);
  };

  const stats = [
    { label: "Total Admins", value: String(users.length), icon: "group", tone: "bg-primary-fixed text-on-primary-fixed" },
    { label: "Active Now", value: String(activeCount), icon: "bolt", tone: "bg-secondary-fixed text-on-secondary-fixed" },
    { label: "Administrators", value: String(adminCount), icon: "verified_user", tone: "bg-tertiary-fixed text-on-tertiary-fixed" },
    { label: "Public Signup", value: "Disabled", icon: "lock", tone: "bg-surface-container text-on-surface-variant" },
  ];

  return (
    <AdminShell title="Users & Permissions">
      <PageIntro
        icon="group"
        title="Users & Permissions"
        description="Manage team access, assign CMS roles, and monitor account activity for Suzy Q's Navi Glow."
      >
        <Pill tone="secondary">
          <Icon name="lock" className="text-[12px]" />
          Invite-Only
        </Pill>
        <SaveButton onClick={save} saved={saved} />
        <button
          type="button"
          onClick={() => setInviteOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-on-primary shadow-md shadow-primary/25 transition-all hover:scale-[1.02]"
        >
          <Icon name="person_add" className="text-base" />
          Invite User
        </button>
      </PageIntro>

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

      {inviteOpen ? (
        <AdminCard
          icon="person_add"
          title="Invite a team member"
          className="mb-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              className={inputCls}
              placeholder="Full name"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
            />
            <input
              className={inputCls}
              type="email"
              placeholder="Email address"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
            <select
              className={selectCls}
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as Role)}
            >
              {ROLES.filter((role) => role !== "Owner").map((role) => (
                <option key={role}>{role}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={invite}
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-on-primary"
            >
              Send invite
            </button>
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="rounded-full bg-surface-container-low px-5 py-2.5 text-sm font-bold text-on-surface-variant"
            >
              Cancel
            </button>
          </div>
        </AdminCard>
      ) : null}

      <div className="rounded-lg bg-surface-container-lowest p-6 shadow-md shadow-primary/10">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Icon
              name="search"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-on-surface-variant"
            />
            <input
              className={`${inputCls} pl-11`}
              placeholder="Search name, email or title…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="font-medium text-on-surface-variant">Role:</span>
            <select
              className="rounded-full border border-outline-variant/70 bg-surface-container-low px-4 py-2 text-sm focus:border-primary focus:outline-none"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as "All" | Role)}
            >
              <option>All</option>
              {ROLES.map((role) => (
                <option key={role}>{role}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-outline-variant/50 text-xs uppercase tracking-wider text-on-surface-variant">
                <th className="px-3 py-3 font-bold">Name</th>
                <th className="px-3 py-3 font-bold">Role</th>
                <th className="px-3 py-3 font-bold">Account Status</th>
                <th className="px-3 py-3 font-bold">Last Login</th>
                <th className="px-3 py-3 font-bold">Created Date</th>
                <th className="px-3 py-3 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40">
              {filtered.map((user) => (
                <tr key={user.id} className="hover:bg-surface-container-low/60">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-fixed text-xs font-bold text-on-primary-fixed">
                        {user.name
                          .split(" ")
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join("")}
                      </span>
                      <span>
                        <span className="block font-bold text-on-surface">
                          {user.name}
                        </span>
                        <span className="block text-xs text-on-surface-variant">
                          {user.title} · {user.email}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    {user.role === "Owner" ? (
                      <Pill tone="primary">Owner</Pill>
                    ) : (
                      <select
                        aria-label={`Role for ${user.name}`}
                        className="rounded-full border border-outline-variant/70 bg-surface-container-low px-3 py-1.5 text-xs font-bold focus:border-primary focus:outline-none"
                        value={user.role}
                        onChange={(e) =>
                          setUser(user.id, { role: e.target.value as Role })
                        }
                      >
                        {ROLES.filter((role) => role !== "Owner").map((role) => (
                          <option key={role}>{role}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <Pill tone={user.active ? "secondary" : "neutral"}>
                      {user.active ? "Active" : "Inactive"}
                    </Pill>
                  </td>
                  <td className="px-3 py-3 text-on-surface-variant">
                    {user.lastLogin}
                  </td>
                  <td className="px-3 py-3 text-on-surface-variant">
                    {user.created}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setUser(user.id, { active: !user.active })}
                        className="rounded-full px-3 py-1.5 text-xs font-bold text-on-surface-variant transition-colors hover:bg-primary-fixed/60 hover:text-primary"
                      >
                        {user.active ? "Deactivate" : "Reactivate"}
                      </button>
                      {user.role !== "Owner" ? (
                        <button
                          type="button"
                          aria-label={`Revoke access for ${user.name}`}
                          onClick={() =>
                            update(
                              "users",
                              users.filter((u) => u.id !== user.id),
                            )
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-error-container hover:text-on-error-container"
                        >
                          <Icon name="delete" className="text-base" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-on-surface-variant">
              No team members match that filter.
            </p>
          ) : null}
        </div>
      </div>
    </AdminShell>
  );
}
