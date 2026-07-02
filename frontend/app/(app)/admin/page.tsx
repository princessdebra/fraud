"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import { Badge, Button, Card, Field, Input, Spinner } from "@/components/ui";
import { Drawer } from "@/components/Drawer";

interface AdminUser {
  id: number;
  name?: string;
  email: string;
  role: string;
  active?: boolean;
}

const QK = ["admin-users"];

export default function AdminPage() {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);

  const users = useQuery({
    queryKey: QK,
    queryFn: () => api.get<{ users: AdminUser[] }>("/admin/users"),
  });

  const patch = useMutation({
    mutationFn: ({ id, body }: { id: number; body: Partial<AdminUser> }) =>
      api.patch(`/admin/users/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.del(`/admin/users/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK }),
  });

  return (
    <>
      <PageHeader
        title="Admin"
        subtitle="Manage analysts and their access."
        actions={<Button size="sm" onClick={() => setAddOpen(true)}>Add user</Button>}
      />

      <Card className="overflow-hidden">
        {users.isLoading ? (
          <div className="grid place-items-center p-10">
            <Spinner className="h-5 w-5 text-brand-600" />
          </div>
        ) : users.isError ? (
          <p className="p-6 text-sm text-brand-700">Could not load users.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted">
                <th scope="col" className="px-4 py-2.5 font-medium">Name</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Email</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Role</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                <th scope="col" className="px-4 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.data?.users.map((u) => {
                const inactive = u.active === false;
                return (
                  <tr key={u.id} className="border-b border-line/60 last:border-0">
                    <td className="px-4 py-3 font-medium text-ink">{u.name ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-soft">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Role for ${u.email}`}
                        value={u.role}
                        onChange={(e) => patch.mutate({ id: u.id, body: { role: e.target.value } })}
                        className="h-8 rounded-lg bg-white px-2 text-sm capitalize ring-1 ring-line focus:ring-2 focus:ring-brand-600"
                      >
                        <option value="analyst">analyst</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={inactive ? "bg-surface-sunken text-ink-muted ring-line" : "bg-risk-low/10 text-risk-low ring-risk-low/20"}>
                        {inactive ? "Inactive" : "Active"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => patch.mutate({ id: u.id, body: { active: inactive } })}
                        >
                          {inactive ? "Activate" : "Deactivate"}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            if (confirm(`Delete ${u.email}? This cannot be undone.`)) remove.mutate(u.id);
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      <AddUserDrawer
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onDone={() => {
          setAddOpen(false);
          qc.invalidateQueries({ queryKey: QK });
        }}
      />
    </>
  );
}

function AddUserDrawer({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "analyst" });
  const create = useMutation({
    mutationFn: () => api.post("/admin/users", form),
    onSuccess: () => {
      setForm({ name: "", email: "", password: "", role: "analyst" });
      onDone();
    },
  });

  return (
    <Drawer open={open} onClose={onClose} title="Add user" width="max-w-md">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        <Field label="Name" htmlFor="u-name">
          <Input id="u-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </Field>
        <Field label="Email" htmlFor="u-email">
          <Input id="u-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </Field>
        <Field label="Temporary password" htmlFor="u-pass" hint="The analyst can change it after first sign-in.">
          <Input id="u-pass" type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </Field>
        <Field label="Role" htmlFor="u-role">
          <select
            id="u-role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="h-11 w-full rounded-xl bg-white px-3 text-sm capitalize ring-1 ring-line focus:ring-2 focus:ring-brand-600"
          >
            <option value="analyst">analyst</option>
            <option value="admin">admin</option>
          </select>
        </Field>
        {create.isError && (
          <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700" role="alert">
            {create.error instanceof ApiError ? create.error.message : "Could not create user"}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={create.isPending}>Create user</Button>
        </div>
      </form>
    </Drawer>
  );
}
