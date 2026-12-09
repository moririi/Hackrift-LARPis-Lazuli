import { Suspense } from "react";
import { getBuildings } from "@/lib/data";
import { Search } from "@/components/search";
import { T } from "@/components/t";

export default function Home() {
  return (
    <Suspense fallback={<p className="text-muted"><T k="Loading buildings…" /></p>}>
      <BuildingSearch />
    </Suspense>
  );
}

async function BuildingSearch() {
  const buildings = await getBuildings();
  return <Search buildings={buildings} />;
}
