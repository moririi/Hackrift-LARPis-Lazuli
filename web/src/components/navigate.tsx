"use client";

import type { BuildingWithClaims } from "@/lib/types";
import type { CurrentRule } from "@/lib/trust";
import { googleMapsUrl, navTarget, wazeUrl } from "@/lib/geo";
import { useT } from "@/lib/lang-store";
import { IconCompass } from "./icons";

// We don't replace Google Maps. We send it to the right gate.
export function Navigate({ building, rules }: { building: BuildingWithClaims; rules: CurrentRule[] }) {
  const { t } = useT();
  const target = navTarget(building, rules);
  if (!target) return null;

  // Big buttons: riders wear gloves
  const btn =
    "flex h-14 items-center justify-center gap-2 rounded-full bg-bg text-sm font-semibold uppercase tracking-[0.14em] active:bg-line";

  return (
    <section aria-labelledby="nav-h" className="flex flex-col gap-2">
      <div>
        <h2 id="nav-h" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em]">
          <IconCompass className="h-[18px] w-[18px] text-accent" />
          {t("Navigate to {place}", { place: target.precise ? t(target.label) : target.label })}
        </h2>
        <p className="text-sm text-muted">
          {target.precise
            ? t("Opens your map app at the spot riders use, not the middle of the building.")
            : t("Only the building location is known. Add where riders park to make this precise.")}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <a href={googleMapsUrl(target.location)} target="_blank" rel="noopener noreferrer" className={btn}>
          Google Maps
        </a>
        <a href={wazeUrl(target.location)} target="_blank" rel="noopener noreferrer" className={btn}>
          Waze
        </a>
      </div>
    </section>
  );
}
