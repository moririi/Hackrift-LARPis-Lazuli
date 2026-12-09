import Link from "next/link";

// Shown for any unknown address, and for /b/<id> when the building doesn't exist
// (getBuilding returns nothing and the page calls notFound()).

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
      <span aria-hidden className="text-5xl">
        🧭
      </span>
      <div>
        <h1 className="text-2xl font-bold">Not found</h1>
        <p className="mt-1 text-muted">This building or link doesn&apos;t exist. It may be old, or the building was removed.</p>
      </div>
      <Link
        href="/"
        className="flex h-14 items-center justify-center rounded-2xl bg-gradient-to-r from-accent to-accent-2 px-6 text-lg font-bold text-accent-ink shadow-lg shadow-accent/30"
      >
        Search buildings
      </Link>
    </div>
  );
}
