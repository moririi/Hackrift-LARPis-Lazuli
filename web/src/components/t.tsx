"use client";

import type { TKey, Vars } from "@/lib/i18n";
import { useT } from "@/lib/lang-store";

/**
 * Screen text in the picked language, for server components that can't use the useT() hook
 * (layout, loading messages). Example: <T k="Loading buildings…" />
 */
export function T({ k, vars }: { k: TKey; vars?: Vars }) {
  const { t } = useT();
  return <>{t(k, vars)}</>;
}
