import Link from "next/link";
import { IconCompass } from "@/components/icons";

// Shown for any unknown address, and for /b/<id> when the building doesn't exist
// (getBuilding returns nothing and the page calls notFound()).

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
      <span aria-hidden className="grid h-20 w-20 place-items-center rounded-full bg-panel text-accent">
        <IconCompass className="h-10 w-10" strokeWidth={1.8} />
      </span>
      <div>
        <h1 className="font-display text-5xl font-semibold uppercase leading-none">Not found</h1>
        <p className="mt-1 text-muted">This building or link doesn&apos;t exist. It may be old, or the building was removed.</p>
      </div>
      <Link
        href="/"
        className="flex h-14 items-center justify-center rounded-full bg-accent px-8 text-sm font-bold uppercase tracking-[0.18em] text-accent-ink active:opacity-90"
      >
        Search buildings
      </Link>
    </div>
  );
}
