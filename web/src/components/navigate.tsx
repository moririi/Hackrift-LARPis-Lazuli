import type { BuildingWithClaims } from "@/lib/types";
import type { CurrentRule } from "@/lib/trust";
import { googleMapsUrl, navTarget, wazeUrl } from "@/lib/geo";

// We don't replace Google Maps. We send it to the right gate.
export function Navigate({ building, rules }: { building: BuildingWithClaims; rules: CurrentRule[] }) {
  const target = navTarget(building, rules);
  if (!target) return null;

  // Big buttons: riders wear gloves
  const btn =
    "flex h-14 items-center justify-center gap-2 rounded-2xl border border-line bg-panel-2 text-lg font-semibold active:bg-line";

  return (
    <section aria-labelledby="nav-h" className="flex flex-col gap-2">
      <div>
        <h2 id="nav-h" className="text-lg font-semibold">
          <span aria-hidden>🧭 </span>
          Navigate to {target.label}
        </h2>
        <p className="text-sm text-muted">
          {target.precise
            ? "Opens your map app at the spot riders use, not the middle of the building."
            : "Only the building location is known. Add where riders park to make this precise."}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <a href={googleMapsUrl(target.location)} target="_blank" rel="noopener noreferrer" className={btn}>
          <span aria-hidden>🗺️</span> Google Maps
        </a>
        <a href={wazeUrl(target.location)} target="_blank" rel="noopener noreferrer" className={btn}>
          <span aria-hidden>🚗</span> Waze
        </a>
      </div>
    </section>
  );
}
