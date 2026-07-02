"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/ui";
import { prettyKey } from "@/lib/claims";

export default function SettingsPage() {
  const model = useQuery({
    queryKey: ["model"],
    queryFn: () => api.get<Record<string, unknown>>("/settings/model"),
  });

  return (
    <>
      <PageHeader title="Settings" subtitle="Model configuration and workspace preferences." />
      <Card className="p-6">
        <h2 className="text-base font-semibold text-ink">Active model</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {model.data &&
            Object.entries(model.data).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-line/60 pb-2">
                <dt className="text-sm text-ink-muted">{prettyKey(k)}</dt>
                <dd className="text-sm font-medium text-ink">{String(v)}</dd>
              </div>
            ))}
        </dl>
      </Card>
    </>
  );
}
