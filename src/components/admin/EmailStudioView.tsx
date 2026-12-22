"use client";

/* eslint-disable react-hooks/set-state-in-effect -- templates hydrate from the local API after mount */

import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";
import EmailStudio from "@/components/email/EmailStudio";
import type { EmailPreview } from "@/lib/email/templates";

export default function EmailStudioView() {
  const [previews, setPreviews] = useState<EmailPreview[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    fetch("/api/emails/templates", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`API returned ${response.status}`);
        return response.json();
      })
      .then((json: { ok?: boolean; templates?: EmailPreview[] }) => {
        if (json.ok && Array.isArray(json.templates)) setPreviews(json.templates);
        else throw new Error("Malformed response");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load email templates"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!previews) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-[26px] border border-line bg-white px-4 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lilac text-brand-deep">
          {error ? <RefreshCw className="h-5 w-5" /> : <LoaderCircle className="h-5 w-5 animate-spin" />}
        </span>
        <p className="mt-3 text-[13px] font-extrabold text-ink">{error ? "Email templates could not connect" : "Loading the email studio…"}</p>
        <p className="mt-1 max-w-sm text-[11px] font-medium text-muted">
          {error ? `${error}. Make sure the production server is running on localhost:3000.` : "Preparing all YokaMart email previews."}
        </p>
        {error ? (
          <button type="button" onClick={load} className="btn-solid mt-4 inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[11.5px] font-extrabold text-white">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        ) : null}
      </div>
    );
  }

  return <EmailStudio previews={previews} mode="admin" />;
}
