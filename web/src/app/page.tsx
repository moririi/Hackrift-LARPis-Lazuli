import { Suspense } from "react";
import { getBuildings } from "@/lib/data";
import { Search } from "@/components/search";

export default function Home() {
  return (
    <Suspense fallback={<p className="text-muted">Loading buildings…</p>}>
      <BuildingSearch />
    </Suspense>
  );
}

async function BuildingSearch() {
  const buildings = await getBuildings();
  return <Search buildings={buildings} />;
}
