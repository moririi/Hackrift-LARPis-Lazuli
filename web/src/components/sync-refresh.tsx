"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onSynced } from "@/lib/local-store";
import { useT } from "@/lib/lang-store";

// Mounted once in the root layout (every page).
// After a tip, sign result or vote reaches the database, reload the server data
// so the page shows the shared counts (including other riders' new votes and tips).
// If a save fails, show a short notice: the change is still kept on this phone.
export function SyncRefresh() {
  const router = useRouter();
  const { t } = useT();
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () =>
      onSynced((e) => {
        if (e.ok) {
          setError(null);
          router.refresh(); // re-runs the server reads in lib/data.ts
        } else {
          setError(e.message);
        }
      }),
    [router],
  );

  // Hide the notice by itself after 6 seconds
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 6000);
    return () => clearTimeout(t);
  }, [error]);

  if (!error) return null;
  // Shown near the top so it never covers the bottom action buttons
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-16 z-50 mx-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-bad bg-panel px-4 py-3 text-sm text-bad shadow-lg"
    >
      {t("Couldn't reach the shared database. Saved on this phone only.")}
      <span className="mt-1 block text-xs text-muted">{error}</span>
    </div>
  );
}
